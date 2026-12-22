import React, { useState, useEffect, useRef } from 'react';
import { Send, X, MessageSquare, Image as ImageIcon, Circle, Loader2 } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { toggleChat, addMessage, fetchConversations, fetchMessages } from '../redux/slices/chatSlice';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import Avatar from './Avatar';

const Chat = () => {
  const dispatch = useDispatch();
  const { isChatOpen, activeContact, messages } = useSelector((state) => state.chat);
  const { user, isAuthenticated } = useAuth();
  const { sendMessage, isUserOnline, socket, refreshNotifications, setActiveChatContactId } = useSocket();
  const [inputText, setInputText] = useState('');
  const [chatImage, setChatImage] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [currentContact, setCurrentContact] = useState(activeContact || null);
  const [chatMessages, setChatMessages] = useState([]);
  const messagesEndRef = useRef(null);

  // Load user conversations when opened
  useEffect(() => {
    if (isChatOpen && isAuthenticated) {
      api.get('/messages/conversations')
        .then((res) => setConversations(res.data.conversations || []))
        .catch((err) => console.error(err));
    }
  }, [isChatOpen, isAuthenticated]);

  useEffect(() => {
    if (activeContact) {
      setCurrentContact(activeContact);
    }
  }, [activeContact]);

  // Inform SocketContext which thread is currently open & visible
  useEffect(() => {
    if (isChatOpen && currentContact?._id) {
      setActiveChatContactId(currentContact._id);
    } else {
      setActiveChatContactId(null);
    }
    return () => setActiveChatContactId(null);
  }, [isChatOpen, currentContact?._id, setActiveChatContactId]);

  // Load message thread when contact changes & clear unread count
  useEffect(() => {
    if (currentContact?._id && isAuthenticated) {
      api.get(`/messages/${currentContact._id}`)
        .then((res) => {
          setChatMessages(res.data.messages || []);
          setConversations((prev) =>
            prev.map((conv) =>
              conv.contact?._id === currentContact._id
                ? { ...conv, unreadCount: 0 }
                : conv
            )
          );
          refreshNotifications();
        })
        .catch((err) => console.error(err));
    }
  }, [currentContact?._id, isAuthenticated, refreshNotifications]);

  // Listen to incoming socket messages
  useEffect(() => {
    if (!socket) return;

    const handleReceive = (newMsg) => {
      const senderId = String(newMsg?.sender?._id || newMsg?.sender || '');
      if (currentContact && senderId === String(currentContact._id)) {
        setChatMessages((prev) =>
          newMsg._id && prev.some((m) => m._id === newMsg._id) ? prev : [...prev, newMsg]
        );
        if (isChatOpen) {
          api.get(`/messages/${currentContact._id}`)
            .then(() => refreshNotifications())
            .catch(() => {});
        }
      } else if (isChatOpen) {
        api.get('/messages/conversations')
          .then((res) => setConversations(res.data.conversations || []))
          .catch(() => {});
      }
    };

    const handleSent = (newMsg) => {
      setChatMessages((prev) =>
        newMsg._id && prev.some((m) => m._id === newMsg._id) ? prev : [...prev, newMsg]
      );
    };

    socket.on('receiveMessage', handleReceive);
    socket.on('messageSent', handleSent);

    return () => {
      socket.off('receiveMessage', handleReceive);
      socket.off('messageSent', handleSent);
    };
  }, [socket, currentContact, isChatOpen, refreshNotifications]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleChatImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const data = new FormData();
      data.append('image', file);
      const res = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.url) {
        setChatImage(res.data.url);
      }
    } catch (err) {
      alert('Failed to upload image in chat. Please try another image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if ((!inputText.trim() && !chatImage) || !currentContact?._id) return;

    sendMessage({
      receiverId: currentContact._id,
      text: inputText.trim(),
      image: chatImage || '',
    });

    setInputText('');
    setChatImage('');
  };

  if (!isChatOpen) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-96 max-w-[calc(100vw-2rem)] h-[540px] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4">
      {/* Chat Header */}
      <div className="bg-gradient-to-r from-emerald-700 to-teal-800 p-4 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          {currentContact ? (
            <>
              <button
                onClick={() => setCurrentContact(null)}
                className="text-xs text-white/80 hover:text-white underline mr-1"
              >
                ← Back
              </button>
              <div className="relative">
                <Avatar src={currentContact.avatar} name={currentContact.name} size="sm" />
                {isUserOnline(currentContact._id) && (
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-white" />
                )}
              </div>
              <div>
                <h4 className="font-bold text-sm leading-tight">{currentContact.name}</h4>
                <span className="text-[10px] text-emerald-200">
                  {isUserOnline(currentContact._id) ? 'Online' : 'Offline'}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-300" />
              <h4 className="font-bold text-sm">Thrifty Messages</h4>
            </div>
          )}
        </div>
        <button
          onClick={() => dispatch(toggleChat(false))}
          className="p-1 hover:bg-white/10 rounded-full transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Chat Content Body */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50 custom-scrollbar">
        {!isAuthenticated ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500">
            <MessageSquare className="w-12 h-12 text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-700">Please sign in to message sellers</p>
            <p className="text-xs mt-1 text-gray-400">Negotiate prices, check sizes, and coordinate shipping directly.</p>
          </div>
        ) : !currentContact ? (
          // Contact list
          <div>
            <h5 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-3">Conversations</h5>
            {conversations.length === 0 ? (
              <div className="text-center py-12 text-gray-400 text-xs">
                No active conversations yet. Visit any product and click "Chat with Seller"!
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.map(({ contact, lastMessage, unreadCount }) => (
                  <button
                    key={contact._id}
                    onClick={() => setCurrentContact(contact)}
                    className="w-full p-3 bg-white hover:bg-emerald-50 rounded-2xl border border-gray-100 flex items-center gap-3 transition-colors text-left"
                  >
                    <Avatar src={contact.avatar} name={contact.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-gray-900 truncate">{contact.name}</span>
                        {unreadCount > 0 && (
                          <span className="w-5 h-5 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 truncate mt-0.5">{lastMessage?.text || 'Sent an image'}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          // Message Thread
          <div className="space-y-3">
            {chatMessages.map((msg, index) => {
              const isMe = msg.sender?._id === user?._id || msg.sender === user?._id;
              return (
                <div
                  key={msg._id || index}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] p-2.5 rounded-2xl text-xs font-medium ${
                      isMe
                        ? 'bg-emerald-600 text-white rounded-br-none shadow-sm'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none shadow-xs'
                    }`}
                  >
                    {msg.image && (
                      <div className="mb-1.5 rounded-xl overflow-hidden max-w-[200px] border border-black/10">
                        <img
                          src={msg.image}
                          alt="Shared attachment"
                          className="w-full h-auto object-cover max-h-48 cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => window.open(msg.image, '_blank')}
                        />
                      </div>
                    )}
                    {msg.text && <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                  </div>
                  <span className="text-[9px] text-gray-400 mt-1 px-1">
                    {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Chat Input Field */}
      {currentContact && (
        <div className="border-t border-gray-100 bg-white">
          {/* Attached Image Preview */}
          {chatImage && (
            <div className="p-2 pb-0 flex items-center gap-2">
              <div className="relative border border-emerald-300 rounded-xl overflow-hidden shadow-xs bg-gray-50">
                <img src={chatImage} alt="Attachment" className="w-14 h-14 object-cover" />
                <button
                  type="button"
                  onClick={() => setChatImage('')}
                  className="absolute top-0.5 right-0.5 p-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full transition-colors"
                  title="Remove photo"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <span className="text-[11px] text-gray-500 font-medium">Photo attached</span>
            </div>
          )}

          <form onSubmit={handleSend} className="p-3 flex items-center gap-2">
            <label
              className={`p-2 text-gray-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-full cursor-pointer transition-colors flex-shrink-0 ${
                uploadingImage ? 'opacity-50 pointer-events-none' : ''
              }`}
              title="Attach photo"
            >
              {uploadingImage ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleChatImageUpload}
                className="hidden"
                disabled={uploadingImage}
              />
            </label>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />

            <button
              type="submit"
              disabled={(!inputText.trim() && !chatImage) || uploadingImage}
              className="p-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-full transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default Chat;

