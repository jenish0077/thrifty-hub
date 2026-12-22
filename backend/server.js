import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

// Route imports
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import userRoutes from './routes/users.js';
import orderRoutes from './routes/orders.js';
import messageRoutes from './routes/messages.js';
import reviewRoutes from './routes/reviews.js';
import uploadRoutes from './routes/upload.js';

// Message model for Socket.io persistence
import Message from './models/Message.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize database
connectDB();

const app = express();
const server = http.createServer(app);

// Socket.io initialization with CORS
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static upload files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    message: 'Thrifty Hub API is operational',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/upload', uploadRoutes);

// Socket.io Real-Time Messaging and Presence
const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // User comes online
  socket.on('join', (userId) => {
    if (userId) {
      const uid = String(userId);
      onlineUsers.set(uid, socket.id);
      socket.join(uid);
      io.emit('getOnlineUsers', Array.from(onlineUsers.keys()));
      console.log(`User ${uid} joined room`);
    }
  });

  // Sending real-time direct chat message
  socket.on('sendMessage', async ({ senderId, receiverId, text, productId, image }) => {
    try {
      if (!senderId || !receiverId) return;

      // Save message in database
      const newMsg = await Message.create({
        sender: senderId,
        receiver: receiverId,
        product: productId || undefined,
        text: text || '',
        image: image || '',
      });

      const populatedMsg = await newMsg.populate('sender receiver product', 'name avatar title price images');

      // Send to all active tabs/devices for recipient
      io.to(String(receiverId)).emit('receiveMessage', populatedMsg);

      // Confirm back to sender
      socket.emit('messageSent', populatedMsg);
    } catch (err) {
      console.error('Socket message error:', err.message);
      socket.emit('messageError', { error: 'Failed to send message' });
    }
  });

  // User typing indicator
  socket.on('typing', ({ senderId, receiverId }) => {
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('userTyping', { senderId });
    }
  });

  socket.on('stopTyping', ({ senderId, receiverId }) => {
    const receiverSocketId = onlineUsers.get(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('userStoppedTyping', { senderId });
    }
  });

  // Disconnect
  socket.on('disconnect', () => {
    for (const [userId, sockId] of onlineUsers.entries()) {
      if (sockId === socket.id) {
        onlineUsers.delete(userId);
        break;
      }
    }
    io.emit('getOnlineUsers', Array.from(onlineUsers.keys()));
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5001;

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Error: Port ${PORT} is already in use.`);
    console.error(`👉 Change PORT in backend/.env (e.g. PORT=5002) and restart.\n`);
  } else {
    console.error('Server error:', err);
  }
});

server.listen(PORT, () => {
  console.log(`Thrifty Hub Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

export { app, io };

