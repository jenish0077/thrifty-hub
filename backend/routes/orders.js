import express from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Message from '../models/Message.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { items, shippingAddress, paymentMethod } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items in order' });
    }

    let subtotal = 0;
    const orderItems = [];

    const productsToPurchase = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product ${item.productId} not found` });
      }
      if (product.seller.toString() === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          message: `You cannot buy your own listing "${product.title}"`,
        });
      }

      productsToPurchase.push(product);
    }

    for (const product of productsToPurchase) {
      subtotal += product.price;
      orderItems.push({
        product: product._id,
        title: product.title,
        price: product.price,
        image: product.images[0],
        seller: product.seller,
      });
    }

    const shippingFee = 150.0; // Standard shipping fee in NPR
    const totalAmount = subtotal + shippingFee;

    const order = await Order.create({
      buyer: req.user._id,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingFee,
      totalAmount,
      paymentMethod: paymentMethod || 'card',
      paymentStatus: 'completed',
      orderStatus: 'placed',
    });

    // Populate buyer details for real-time seller notifications
    const populatedOrder = await order.populate('buyer', 'name email avatar phone address');

    // Notify each seller in the order
    const io = req.app.get('io');
    const uniqueSellerIds = [...new Set(orderItems.map((item) => item.seller.toString()))];

    for (const sellerId of uniqueSellerIds) {
      const sellerItemTitles = orderItems
        .filter((item) => item.seller.toString() === sellerId)
        .map((item) => item.title)
        .join(', ');

      const buyerName = populatedOrder.buyer?.name || 'A buyer';
      const notificationText = `🛍️ New Order (#${order._id.toString().slice(-6)})! ${buyerName} ordered "${sellerItemTitles}". Delivery address: ${shippingAddress.city}, ${shippingAddress.street} (Phone: ${shippingAddress.phone}).`;

      // Save system message in chat
      try {
        const msg = await Message.create({
          sender: req.user._id,
          receiver: sellerId,
          text: notificationText,
        });
        const populatedMsg = await msg.populate('sender receiver', 'name avatar');

        if (io) {
          io.to(sellerId).emit('newOrderReceived', {
            order: populatedOrder,
            message: populatedMsg,
          });
          io.to(sellerId).emit('receiveMessage', populatedMsg);
        }
      } catch (msgErr) {
        console.error('Failed to create order notification message:', msgErr.message);
      }
    }

    res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders/my-orders
// @desc    Get logged in user's orders (as buyer)
// @access  Private
router.get('/my-orders', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ buyer: req.user._id })
      .populate('items.product')
      .populate('items.seller', 'name email avatar')
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders/seller-sales
// @desc    Get orders where user is the seller
// @access  Private
router.get('/seller-sales', protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ 'items.seller': req.user._id })
      .populate('buyer', 'name email avatar phone address')
      .populate('items.product')
      .sort({ createdAt: -1 });

    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/orders/:id
// @desc    Get order by ID
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('buyer', 'name email avatar')
      .populate('items.product')
      .populate('items.seller', 'name email avatar');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Must be buyer, one of the sellers, or admin
    const isSeller = order.items.some(
      (item) => item.seller._id.toString() === req.user._id.toString()
    );
    if (order.buyer._id.toString() !== req.user._id.toString() && !isSeller && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to view this order' });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status (by seller or admin) and notify buyer
// @access  Private
router.put('/:id/status', protect, async (req, res, next) => {
  try {
    const { orderStatus, trackingNumber } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isSeller = order.items.some(
      (item) => item.seller.toString() === req.user._id.toString()
    );
    if (!isSeller && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this order' });
    }

    if (orderStatus) {
      order.orderStatus = orderStatus;
      // If seller or admin cancels the order, restore products to 'available'
      if (orderStatus === 'cancelled') {
        const productIds = order.items.map((it) => it.product);
        await Product.updateMany(
          { _id: { $in: productIds } },
          { $set: { status: 'available' } }
        );
      }
    }
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;

    await order.save();

    const statusMap = {
      placed: 'Pending / Placed',
      processing: 'Processing / Being Prepared',
      shipped: 'Sending / On The Way',
      delivered: 'Completed / Delivered',
      cancelled: 'Cancelled',
    };

    const friendlyStatus = statusMap[orderStatus] || orderStatus;
    const notificationText = `📦 Order Update (#${order._id.toString().slice(-6)}): Your order status has been updated to "${friendlyStatus}". ${trackingNumber ? `Note: ${trackingNumber}` : ''}`;

    try {
      const msg = await Message.create({
        sender: req.user._id,
        receiver: order.buyer,
        text: notificationText,
      });

      const io = req.app.get('io');
      if (io) {
        io.to(order.buyer.toString()).emit('orderStatusUpdated', {
          orderId: order._id,
          orderStatus: order.orderStatus,
          trackingNumber: order.trackingNumber,
          message: msg,
        });
        io.to(order.buyer.toString()).emit('receiveMessage', msg);
      }
    } catch (msgErr) {
      console.error('Failed to notify buyer of status update:', msgErr.message);
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/orders/:id/cancel
// @desc    Cancel order (by buyer or admin) and restore items back to available
// @access  Private
router.put('/:id/cancel', protect, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Must be buyer or admin
    if (order.buyer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this order' });
    }

    if (order.orderStatus === 'shipped' || order.orderStatus === 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel an order that has already been dispatched or delivered.',
      });
    }

    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Order is already cancelled' });
    }

    order.orderStatus = 'cancelled';
    await order.save();

    // Restore products to 'available'
    const productIds = order.items.map((it) => it.product);
    await Product.updateMany(
      { _id: { $in: productIds } },
      { $set: { status: 'available' } }
    );

    // Notify sellers
    const io = req.app.get('io');
    const uniqueSellerIds = [...new Set(order.items.map((item) => item.seller.toString()))];

    for (const sellerId of uniqueSellerIds) {
      const sellerItemTitles = order.items
        .filter((item) => item.seller.toString() === sellerId)
        .map((item) => item.title)
        .join(', ');

      const notificationText = `⚠️ Order Cancelled (#${order._id.toString().slice(-6)}): The buyer cancelled order for "${sellerItemTitles}". The item(s) are now returned to 'available' in your wardrobe.`;

      try {
        const msg = await Message.create({
          sender: req.user._id,
          receiver: sellerId,
          text: notificationText,
        });

        if (io) {
          io.to(sellerId).emit('orderCancelled', {
            orderId: order._id,
            order,
            message: msg,
          });
          io.to(sellerId).emit('receiveMessage', msg);
        }
      } catch (msgErr) {
        console.error('Failed to notify seller of order cancellation:', msgErr.message);
      }
    }

    if (io) {
      io.to(order.buyer.toString()).emit('orderCancelled', {
        orderId: order._id,
        order,
      });
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully. Items have been restored to inventory.',
      order,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

