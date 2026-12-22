import express from 'express';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/users/:id
// @desc    Get seller/user public profile with listings and reviews
// @access  Public
router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const listings = await Product.find({ seller: user._id }).sort({ createdAt: -1 });
    const reviews = await Review.find({ seller: user._id })
      .populate('reviewer', 'name avatar')
      .populate('product', 'title')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      user,
      listings,
      reviews,
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/users/profile
// @desc    Update current user profile
// @access  Private
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, bio, phone, avatar, address } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (phone !== undefined) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;
    if (address) user.address = address;

    const updatedUser = await user.save();

    res.json({
      success: true,
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/users/profile
// @desc    Permanently delete account and user profile
// @access  Private
router.delete('/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Delete user's product listings
    await Product.deleteMany({ seller: user._id });

    // Delete user account
    await user.deleteOne();

    res.json({ success: true, message: 'Account and profile deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/users/save-product/:productId
// @desc    Bookmark or toggle save a product
// @access  Private
router.post('/save-product/:productId', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const productId = req.params.productId;

    const index = user.savedProducts.indexOf(productId);
    let saved = false;

    if (index > -1) {
      user.savedProducts.splice(index, 1);
      saved = false;
    } else {
      user.savedProducts.push(productId);
      saved = true;
    }

    await user.save();

    res.json({
      success: true,
      saved,
      savedProducts: user.savedProducts,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

