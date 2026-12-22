import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { setActiveContact } from '../redux/slices/chatSlice';

const NotificationToasts = () => {
  const { notifications, dismissNotification } = useSocket();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  if (!notifications || notifications.length === 0) return null;

  const handleOpen = (notif) => {
    dismissNotification(notif.id);
    if (notif.type === 'order') {
      navigate('/dashboard?tab=sales');
    } else if (notif.sender?._id) {
      dispatch(setActiveContact(notif.sender));
    }
  };

  return (
    <div className="fixed top-24 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] space-y-2.5 pointer-events-none">
      {notifications.map((notif) => {
        const isOrder = notif.type === 'order';
        return (
          <div
            key={notif.id}
            onClick={() => handleOpen(notif)}
            className={`pointer-events-auto cursor-pointer bg-white rounded-2xl shadow-xl border p-3.5 flex items-start gap-3 transition-all hover:shadow-2xl ${
              isOrder ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-emerald-200 ring-1 ring-emerald-100'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                isOrder ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isOrder ? <ShoppingBag className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-900 truncate">{notif.title}</p>
              <p className="text-[11px] text-gray-600 line-clamp-2 mt-0.5 leading-snug">{notif.body}</p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissNotification(notif.id);
              }}
              className="p-1 text-gray-400 hover:text-gray-700 rounded-full hover:bg-gray-100 flex-shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default NotificationToasts;
