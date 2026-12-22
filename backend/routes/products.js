import express from 'express';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/products
// @desc    Get all products with filtering, search, pagination & sorting
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const {
      keyword,
      category,
      condition,
      minPrice,
      maxPrice,
      sort,
      status = 'all',
      page = 1,
      limit = 12,
    } = req.query;

    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    // Text search in title and description
    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
        { brand: { $regex: keyword, $options: 'i' } },
        { tags: { $in: [new RegExp(keyword, 'i')] } },
      ];
    }

    // Category filter
    if (category) {
      const catDoc = await Category.findOne({
        $or: [{ _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null }, { slug: category }, { name: category }],
      });
      if (catDoc) {
        query.category = catDoc._id;
      }
    }

    // Condition filter
    if (condition) {
      query.condition = condition;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Sorting
    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    else if (sort === 'price_desc') sortOption = { price: -1 };
    else if (sort === 'popular') sortOption = { views: -1 };
    else if (sort === 'oldest') sortOption = { createdAt: 1 };

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('seller', 'name avatar rating reviewCount')
      .populate('category', 'name slug icon')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      products,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/categories
// @desc    Get all product categories
// @access  Public
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/products/:id
// @desc    Get single product details
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('seller', 'name avatar bio rating reviewCount phone address')
      .populate('category', 'name slug');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Increment view count
    product.views += 1;
    await product.save({ validateBeforeSave: false });

    // Fetch related products in same category
    const related = await Product.find({
      category: product.category._id,
      _id: { $ne: product._id },
    })
      .limit(4)
      .populate('seller', 'name avatar');

    res.json({ success: true, product, related });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/products
// @desc    Create a new product listing
// @access  Private (Seller/Buyer)
router.post('/', protect, async (req, res, next) => {
  try {
    const {
      title,
      description,
      price,
      originalPrice,
      category,
      condition,
      images,
      size,
      brand,
      tags,
      location,
    } = req.body;

    const product = await Product.create({
      title,
      description,
      price,
      originalPrice: originalPrice || price,
      category,
      condition,
      images: Array.isArray(images) && images.length ? images : ['https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80'],
      size: size || 'Free Size',
      brand: brand || 'Thrift Find',
      tags: tags || [],
      location: location || { city: 'Local', state: '' },
      seller: req.user._id,
    });

    const populated = await product.populate('category seller', 'name email avatar');

    res.status(201).json({ success: true, product: populated });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/products/:id
// @desc    Update product listing
// @access  Private (Owner or Admin)
router.put('/:id', protect, async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this listing' });
    }

    if (product.status === 'sold' && req.user.role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Sold items cannot be edited. You may delete the listing if you want to remove it.',
      });
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('category seller', 'name email avatar');

    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete product listing
// @access  Private (Owner or Admin)
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this listing' });
    }

    await product.deleteOne();

    res.json({ success: true, message: 'Product listing removed successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;

