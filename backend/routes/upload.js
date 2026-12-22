import express from 'express';
import upload from '../middleware/upload.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/upload
// @desc    Upload single file
// @access  Private
router.post('/', protect, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please select an image file to upload' });
  }

  // If using Cloudinary, req.file.path is the remote URL
  // If using local disk fallback, construct URL
  const fileUrl = req.file.path.startsWith('http')
    ? req.file.path
    : `/uploads/${req.file.filename}`;

  res.json({
    success: true,
    url: fileUrl,
    filename: req.file.filename || req.file.originalname,
  });
});

// @route   POST /api/upload/multiple
// @desc    Upload up to 5 images
// @access  Private
router.post('/multiple', protect, upload.array('images', 5), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'Please select image files to upload' });
  }

  const urls = req.files.map((file) =>
    file.path.startsWith('http') ? file.path : `/uploads/${file.filename}`
  );

  res.json({
    success: true,
    urls,
  });
});

export default router;

