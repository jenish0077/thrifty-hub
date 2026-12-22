import express from 'express';
import Review from '../models/Review.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/reviews/seller/:sellerId
// @desc    Get all reviews for a seller
// @access  Public
router.get('/seller/:sellerId', async (req, res, next) => {
  try {
    const reviews = await Review.find({ seller: req.params.sellerId })
      .populate('reviewer', 'name avatar')
      .populate('product', 'title images')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/reviews
// @desc    Submit a review for a seller / transaction
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { sellerId, productId, rating, comment } = req.body;

    if (!sellerId || !rating || !comment) {
      return res.status(400).json({ success: false, message: 'Seller ID, rating, and comment are required' });
    }

    if (sellerId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot review yourself' });
    }

    const review = await Review.create({
      reviewer: req.user._id,
      seller: sellerId,
      product: productId || undefined,
      rating: Number(rating),
      comment,
    });

    // Update seller's average rating & review count
    const allSellerReviews = await Review.find({ seller: sellerId });
    const avgRating =
      allSellerReviews.reduce((acc, item) => item.rating + acc, 0) /
      allSellerReviews.length;

    await User.findByIdAndUpdate(sellerId, {
      rating: Number(avgRating.toFixed(1)),
      reviewCount: allSellerReviews.length,
    });

    const populated = await review.populate('reviewer', 'name avatar');

    res.status(201).json({ success: true, review: populated });
  } catch (error) {
    next(error);
  }
});

export default router;

