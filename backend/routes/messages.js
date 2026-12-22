import express from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/messages/conversations
// @desc    Get list of unique conversation contacts with latest message
// @access  Private
router.get('/conversations', protect, async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Find all messages involving current user
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'name avatar')
      .populate('receiver', 'name avatar')
      .populate('product', 'title price images');

    // Group by contact user ID
    const contactMap = new Map();

    messages.forEach((msg) => {
      const isSender = msg.sender._id.toString() === userId.toString();
      const contact = isSender ? msg.receiver : msg.sender;
      const contactId = contact._id.toString();

      if (!contactMap.has(contactId)) {
        contactMap.set(contactId, {
          contact,
          lastMessage: msg,
          unreadCount: !isSender && !msg.read ? 1 : 0,
        });
      } else if (!isSender && !msg.read) {
        contactMap.get(contactId).unreadCount += 1;
      }
    });

    const conversations = Array.from(contactMap.values());
    res.json({ success: true, conversations });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/messages/:userId
// @desc    Get chat message thread with a specific user
// @access  Private
router.get('/:userId', protect, async (req, res, next) => {
  try {
    const currentUserId = req.user._id;
    const otherUserId = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: otherUserId },
        { sender: otherUserId, receiver: currentUserId },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'name avatar')
      .populate('receiver', 'name avatar')
      .populate('product', 'title price images');

    // Mark received unread messages as read
    await Message.updateMany(
      { sender: otherUserId, receiver: currentUserId, read: false },
      { $set: { read: true } }
    );

    res.json({ success: true, messages });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/messages
// @desc    Send a new message
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { receiverId, text, productId, image } = req.body;

    if (!receiverId || (!text && !image)) {
      return res.status(400).json({ success: false, message: 'Receiver and message content are required' });
    }

    const message = await Message.create({
      sender: req.user._id,
      receiver: receiverId,
      product: productId || undefined,
      text: text || '',
      image: image || '',
    });

    const populated = await message.populate('sender receiver product', 'name avatar title price images');

    res.status(201).json({ success: true, message: populated });
  } catch (error) {
    next(error);
  }
});

export default router;

