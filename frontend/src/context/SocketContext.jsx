import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import api from '../services/api';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [activeChatPeer, setActiveChatPeer] = useState(null);
  const activeChatContactIdRef = useRef(null);
  const seenOrderMsgIdsRef = useRef(new Set());
  const toastTimersRef = useRef(new Map());

  const setActiveChatContactId = useCallback((contactId) => {
    activeChatContactIdRef.current = contactId ? String(contactId) : null;
  }, []);

  const dismissNotification = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const pushNotification = useCallback((notif) => {
    const id = notif.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const entry = { ...notif, id, createdAt: Date.now() };
    setNotifications((prev) => [entry, ...prev].slice(0, 4));

    const timer = setTimeout(() => {
      toastTimersRef.current.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 6000);
    toastTimersRef.current.set(id, timer);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated || !user?._id) {
      setUnreadCount(0);
      setPendingOrdersCount(0);
      return;
    }

    try {
      const [convRes, salesRes] = await Promise.all([
        api.get('/messages/conversations'),
        api.get('/orders/seller-sales'),
      ]);

      const conversations = convRes.data?.conversations || [];
      const totalUnread = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
      setUnreadCount(totalUnread);

      const sales = salesRes.data?.orders || [];
      const pending = sales.filter((o) => o.orderStatus === 'placed').length;
      setPendingOrdersCount(pending);
    } catch (err) {
      console.error('Failed to refresh notifications:', err.message);
    }
  }, [isAuthenticated, user?._id]);

  // Initial load of unread messages and pending orders
  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  // Clear pending toast timers on unmount
  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((timer) => clearTimeout(timer));
      toastTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!user?._id) {
      setSocket(null);
      setOnlineUsers([]);
      setNotifications([]);
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('join', String(user._id));
    });

    newSocket.on('getOnlineUsers', (users) => {
      setOnlineUsers(users);
    });

    newSocket.on('newOrderReceived', (data) => {
      const order = data?.order;
      const msg = data?.message;
      const msgId = msg?._id ? String(msg._id) : null;

      if (msgId) {
        seenOrderMsgIdsRef.current.add(msgId);
      }

      setPendingOrdersCount((prev) => prev + 1);

      const buyerName = order?.buyer?.name || msg?.sender?.name || 'A buyer';
      const itemTitles = order?.items?.map((it) => it.title).join(', ');
      const body = itemTitles
        ? `${buyerName} ordered "${itemTitles}"`
        : msg?.text || `${buyerName} placed a new order.`;

      const senderId = String(order?.buyer?._id || msg?.sender?._id || msg?.sender || '');
      if (!activeChatContactIdRef.current || activeChatContactIdRef.current !== senderId) {
        setUnreadCount((prev) => prev + 1);
      }

      pushNotification({
        id: order?._id ? `order-${order._id}` : undefined,
        type: 'order',
        title: 'New Order Received!',
        body,
        orderId: order?._id,
        sender: order?.buyer || msg?.sender,
      });
    });

    newSocket.on('orderCancelled', () => {
      refreshNotifications();
    });

    newSocket.on('receiveMessage', (message) => {
      const senderId = String(message?.sender?._id || message?.sender || '');
      if (!senderId || senderId === String(user._id)) return;

      const msgId = message?._id ? String(message._id) : null;
      const isOrderMsg = msgId && seenOrderMsgIdsRef.current.has(msgId);
      const isViewingThread = activeChatContactIdRef.current === senderId;

      if (isOrderMsg) {
        seenOrderMsgIdsRef.current.delete(msgId);
        return;
      }

      if (!isViewingThread) {
        setUnreadCount((prev) => prev + 1);
        const senderName = message?.sender?.name || 'Someone';
        pushNotification({
          id: msgId ? `msg-${msgId}` : undefined,
          type: 'message',
          title: `New message from ${senderName}`,
          body: message?.text || 'Sent an image',
          sender: message?.sender?._id ? message.sender : { _id: senderId, name: senderName },
        });
      }
    });

    return () => {
      newSocket.disconnect();
    };
  }, [user?._id, pushNotification, refreshNotifications]);

  const sendMessage = ({ receiverId, text, productId, image }) => {
    if (socket && user?._id) {
      socket.emit('sendMessage', {
        senderId: user._id,
        receiverId,
        text,
        productId,
        image,
      });
    }
  };

  const emitTyping = (receiverId) => {
    if (socket && user?._id) {
      socket.emit('typing', { senderId: user._id, receiverId });
    }
  };

  const emitStopTyping = (receiverId) => {
    if (socket && user?._id) {
      socket.emit('stopTyping', { senderId: user._id, receiverId });
    }
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(String(userId));
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        onlineUsers,
        unreadCount,
        pendingOrdersCount,
        notifications,
        dismissNotification,
        refreshNotifications,
        setActiveChatContactId,
        activeChatPeer,
        setActiveChatPeer,
        sendMessage,
        emitTyping,
        emitStopTyping,
        isUserOnline,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
