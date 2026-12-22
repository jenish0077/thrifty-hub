import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Package, 
  PlusCircle, 
  ShoppingBag, 
  Settings, 
  Upload, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  DollarSign, 
  AlertCircle,
  Image as ImageIcon,
  Loader2,
  X,
  Camera,
  Pencil,
  Truck,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Check,
  Send,
  XCircle,
  User as UserIcon
} from 'lucide-react';
import { useDispatch } from 'react-redux';
import { setActiveContact } from '../redux/slices/chatSlice';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { formatPrice } from '../utils/formatCurrency';
import Avatar from '../components/Avatar';

const Dashboard = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'listings';
  const [activeTab, setActiveTab] = useState(initialTab);
  const { user, updateProfile, deleteAccount } = useAuth();
  const dispatch = useDispatch();
  const { socket, refreshNotifications } = useSocket();

  // State for user listings and orders
  const [myListings, setMyListings] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [sellerOrders, setSellerOrders] = useState([]);
  const [orderStatusNotes, setOrderStatusNotes] = useState({});
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  // State for Add Listing form
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    originalPrice: '',
    category: '',
    condition: 'Gently Used',
    brand: '',
    size: 'M',
    imageUrl: '',
  });
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [categories, setCategories] = useState([]);

  // State for Edit Listing
  const [editingProduct, setEditingProduct] = useState(null);
  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    price: '',
    originalPrice: '',
    category: '',
    condition: 'Gently Used',
    brand: '',
    size: 'M',
    status: 'available',
    images: [],
  });
  const [editUploading, setEditUploading] = useState(false);

  // State for Profile Settings
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || 'Nepal',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  // Sync tab with URL search parameter
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  // Sync profile form when user context updates
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phone: user.phone || '',
        street: user.address?.street || '',
        city: user.address?.city || '',
        state: user.address?.state || '',
        postalCode: user.address?.postalCode || '',
        country: user.address?.country || 'Nepal',
      });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setMsg('');

    try {
      const payload = {
        name: profileData.name,
        phone: profileData.phone,
        address: {
          street: profileData.street,
          city: profileData.city,
          state: profileData.state,
          postalCode: profileData.postalCode,
          country: profileData.country,
        },
      };

      const res = await updateProfile(payload);
      if (res.success) {
        setMsg('Profile and delivery address updated successfully!');
      } else {
        alert(res.message || 'Failed to update profile');
      }
    } catch (err) {
      alert('Error updating profile');
    } finally {
      setProfileSaving(false);
    }
  };

  // Fetch data
  useEffect(() => {
    if (!user?._id) return;

    // Load categories
    api.get('/products/categories').then((res) => setCategories(res.data.categories || []));

    // Load user listings
    api.get(`/users/${user._id}`).then((res) => setMyListings(res.data.listings || []));

    // Load user purchases
    api.get('/orders/my-orders').then((res) => setMyOrders(res.data.orders || []));

    // Load sales (orders where current user is the seller)
    api.get('/orders/seller-sales').then((res) => {
      setSellerOrders(res.data.orders || []);
      // Initialize notes
      const initialNotes = {};
      (res.data.orders || []).forEach((o) => {
        initialNotes[o._id] = o.trackingNumber || '';
      });
      setOrderStatusNotes(initialNotes);
    });
  }, [user?._id]);

  // Real-time socket listeners for order notifications
  useEffect(() => {
    if (!socket) return;

    const handleNewOrder = (data) => {
      if (data?.order) {
        setSellerOrders((prev) => [data.order, ...prev]);
        setMsg(`🔔 Ding! New order received (#${data.order._id.slice(-6)})! Check your Customer Orders tab.`);
      }
    };

    const handleStatusUpdate = (data) => {
      if (data?.orderId) {
        setMyOrders((prev) =>
          prev.map((ord) =>
            ord._id === data.orderId
              ? { ...ord, orderStatus: data.orderStatus, trackingNumber: data.trackingNumber }
              : ord
          )
        );
        setMsg(`📦 Order #${data.orderId.slice(-6)} status updated to "${data.orderStatus}"!`);
      }
    };

    socket.on('newOrderReceived', handleNewOrder);
    socket.on('orderStatusUpdated', handleStatusUpdate);

    const handleOrderCancelled = (data) => {
      if (data?.orderId) {
        setMyOrders((prev) =>
          prev.map((ord) => (ord._id === data.orderId ? { ...ord, orderStatus: 'cancelled' } : ord))
        );
        setSellerOrders((prev) =>
          prev.map((ord) => (ord._id === data.orderId ? { ...ord, orderStatus: 'cancelled' } : ord))
        );
        if (user?._id) {
          api.get(`/users/${user._id}`).then((res) => setMyListings(res.data.listings || []));
        }
        setMsg(`ℹ️ Order #${data.orderId.slice(-6)} has been cancelled.`);
      }
    };

    socket.on('orderCancelled', handleOrderCancelled);

    return () => {
      socket.off('newOrderReceived', handleNewOrder);
      socket.off('orderStatusUpdated', handleStatusUpdate);
      socket.off('orderCancelled', handleOrderCancelled);
    };
  }, [socket]);

  // Seller updates order status and notifies buyer
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setStatusUpdatingId(orderId);
    try {
      const trackingNotes = orderStatusNotes[orderId] || '';
      const { data } = await api.put(`/orders/${orderId}/status`, {
        orderStatus: newStatus,
        trackingNumber: trackingNotes,
      });

      setSellerOrders((prev) =>
        prev.map((ord) =>
          ord._id === orderId ? { ...ord, orderStatus: newStatus, trackingNumber: trackingNotes } : ord
        )
      );

      const statusFriendly = {
        placed: 'Pending',
        processing: 'Processing / Preparing',
        shipped: 'Sending / On The Way',
        delivered: 'Completed / Delivered',
        cancelled: 'Cancelled',
      }[newStatus] || newStatus;

      setMsg(`✅ Order status updated to "${statusFriendly}" and buyer has been notified in chat!`);
      refreshNotifications();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // Buyer cancels order (when placed or processing)
  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order? It will be marked cancelled and items restored to the seller.')) {
      return;
    }

    setCancellingOrderId(orderId);
    try {
      const { data } = await api.put(`/orders/${orderId}/cancel`);
      setMyOrders((prev) =>
        prev.map((ord) => (ord._id === orderId ? { ...ord, orderStatus: 'cancelled' } : ord))
      );
      setMsg(data.message || 'Order cancelled successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel order.');
    } finally {
      setCancellingOrderId(null);
    }
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (images.length + files.length > 5) {
      setUploadError('You can upload a maximum of 5 photos per listing.');
      return;
    }

    setUploading(true);
    setUploadError('');

    try {
      const uploadData = new FormData();
      files.forEach((file) => {
        uploadData.append('images', file);
      });

      const { data } = await api.post('/upload/multiple', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.success && data.urls) {
        setImages((prev) => [...prev, ...data.urls]);
      }
    } catch (err) {
      // If multiple fails, try single upload fallback
      try {
        const singleData = new FormData();
        singleData.append('image', files[0]);
        const { data } = await api.post('/upload', singleData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (data.success && data.url) {
          setImages((prev) => [...prev, data.url]);
        }
      } catch (singleErr) {
        setUploadError(
          singleErr.response?.data?.message || 'Failed to upload photo. Please ensure it is a valid image (JPEG, PNG, WebP) under 10MB.'
        );
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (indexToRemove) => {
    setImages(images.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = new FormData();
      data.append('image', file);
      const res = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.url) {
        await updateProfile({ avatar: res.data.url });
        setMsg('Profile photo updated successfully!');
      }
    } catch (err) {
      alert('Failed to upload avatar image');
    }
  };

  const handleDeleteAvatar = async () => {
    if (!window.confirm('Are you sure you want to remove your profile photo?')) return;
    try {
      const res = await updateProfile({ avatar: '' });
      if (res.success) {
        setMsg('Profile photo removed successfully.');
      } else {
        alert(res.message || 'Failed to remove profile photo');
      }
    } catch (err) {
      alert('Failed to remove profile photo');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('⚠️ WARNING: Are you sure you want to permanently delete your profile and account? All your listings will also be removed.')) return;
    const res = await deleteAccount();
    if (!res.success) {
      alert(res.message || 'Failed to delete account');
    }
  };

  const handleStartEdit = (product) => {
    setEditingProduct(product);
    setEditFormData({
      title: product.title || '',
      description: product.description || '',
      price: product.price || '',
      originalPrice: product.originalPrice || '',
      category: product.category?._id || product.category || (categories[0]?._id || ''),
      condition: product.condition || 'Gently Used',
      brand: product.brand || 'Vintage',
      size: product.size || 'M',
      status: product.status || 'available',
      images: Array.isArray(product.images) && product.images.length > 0 ? [...product.images] : [],
    });
  };

  const handleEditFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (editFormData.images.length + files.length > 5) {
      alert('You can upload a maximum of 5 photos per listing.');
      return;
    }

    setEditUploading(true);
    try {
      const uploadData = new FormData();
      files.forEach((file) => {
        uploadData.append('images', file);
      });

      const { data } = await api.post('/upload/multiple', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.success && data.urls) {
        setEditFormData((prev) => ({
          ...prev,
          images: [...prev.images, ...data.urls],
        }));
      }
    } catch (err) {
      // Fallback single upload
      try {
        const singleData = new FormData();
        singleData.append('image', files[0]);
        const { data } = await api.post('/upload', singleData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (data.success && data.url) {
          setEditFormData((prev) => ({
            ...prev,
            images: [...prev.images, data.url],
          }));
        }
      } catch (singleErr) {
        alert('Failed to upload photo(s).');
      }
    } finally {
      setEditUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveEditImage = (idxToRemove) => {
    setEditFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== idxToRemove),
    }));
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        title: editFormData.title,
        description: editFormData.description,
        price: Number(editFormData.price),
        originalPrice: Number(editFormData.originalPrice) || Number(editFormData.price),
        category: editFormData.category || categories[0]?._id,
        condition: editFormData.condition,
        brand: editFormData.brand,
        size: editFormData.size,
        status: editFormData.status,
        images: editFormData.images.length > 0 
          ? editFormData.images 
          : ['https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80'],
      };

      const { data } = await api.put(`/products/${editingProduct._id}`, payload);
      setMyListings(myListings.map((item) => (item._id === editingProduct._id ? data.product : item)));
      setEditingProduct(null);
      setMsg('Product listing updated successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update listing');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');

    try {
      const finalImages = images.length > 0 
        ? images 
        : formData.imageUrl 
        ? [formData.imageUrl] 
        : ['https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80'];

      const payload = {
        title: formData.title,
        description: formData.description,
        price: Number(formData.price),
        originalPrice: Number(formData.originalPrice) || Number(formData.price),
        category: formData.category || categories[0]?._id,
        condition: formData.condition,
        brand: formData.brand || 'Vintage',
        size: formData.size,
        images: finalImages,
      };

      const { data } = await api.post('/products', payload);
      setMyListings([data.product, ...myListings]);
      setMsg('Listing published successfully with uploaded photos!');
      setImages([]);
      setFormData({
        title: '',
        description: '',
        price: '',
        originalPrice: '',
        category: '',
        condition: 'Gently Used',
        brand: '',
        size: 'M',
        imageUrl: '',
      });
      setActiveTab('listings');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Error publishing listing');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteListing = async (id) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      await api.delete(`/products/${id}`);
      setMyListings(myListings.filter((item) => item._id !== id));
    } catch (err) {
      alert('Failed to delete item');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Profile summary */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group flex-shrink-0 text-center">
          <Avatar src={user?.avatar} name={user?.name} size="xl" />
          <div className="absolute -bottom-1 -right-1 flex items-center gap-1">
            <label
              className="p-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full cursor-pointer shadow-md transition-transform group-hover:scale-110"
              title="Upload profile photo"
            >
              <Camera className="w-3.5 h-3.5" />
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            {user?.avatar && (
              <button
                type="button"
                onClick={handleDeleteAvatar}
                className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full shadow-md transition-transform hover:scale-110"
                title="Delete profile photo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {user?.avatar && (
            <button
              type="button"
              onClick={handleDeleteAvatar}
              className="text-[10px] text-rose-600 hover:underline font-semibold mt-1.5 block mx-auto"
            >
              Remove Photo
            </button>
          )}
        </div>
        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <h1 className="text-2xl font-black text-gray-900">{user?.name}</h1>
            <span className="inline-block px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider self-center sm:self-auto">
              {user?.role || 'Seller'}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">{user?.email}</p>
          <div className="mt-3">
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="text-[11px] text-gray-400 hover:text-rose-600 underline font-medium transition-colors"
            >
              Delete My Account
            </button>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="text-center p-3 bg-gray-50 rounded-2xl min-w-[90px]">
            <p className="text-xl font-black text-gray-900">{myListings.length}</p>
            <p className="text-[10px] text-gray-500 uppercase font-semibold">Listings</p>
          </div>
          <div className="text-center p-3 bg-emerald-50 rounded-2xl min-w-[90px]">
            <p className="text-xl font-black text-emerald-800">{sellerOrders.length}</p>
            <p className="text-[10px] text-emerald-700 uppercase font-semibold">Sales</p>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-2xl min-w-[90px]">
            <p className="text-xl font-black text-gray-700">{myOrders.length}</p>
            <p className="text-[10px] text-gray-500 uppercase font-semibold">Purchases</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('listings')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'listings' ? 'bg-emerald-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Package className="w-4 h-4" />
          My Wardrobe ({myListings.length})
        </button>

        <button
          onClick={() => setActiveTab('sell')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'sell' ? 'bg-emerald-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          List New Item
        </button>

        <button
          onClick={() => setActiveTab('sales')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap relative ${
            activeTab === 'sales' ? 'bg-emerald-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Truck className="w-4 h-4" />
          Customer Orders ({sellerOrders.length})
          {sellerOrders.some((o) => o.orderStatus === 'placed') && (
            <span className="w-2 h-2 rounded-full bg-amber-400 absolute top-2 right-2 animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'orders' ? 'bg-emerald-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          My Purchases ({myOrders.length})
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'profile' ? 'bg-emerald-700 text-white shadow-xs' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          My Profile
        </button>
      </div>

      {/* TAB CONTENT: LISTINGS */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900 text-lg">Active & Sold Listings</h3>
            <button
              onClick={() => setActiveTab('sell')}
              className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>

          {myListings.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-gray-100">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-gray-700">No active listings yet</p>
              <p className="text-xs text-gray-400 mt-1">Declutter your closet and turn vintage gems into cash!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myListings.map((item) => {
                const isSold = item.status === 'sold';

                return (
                  <div key={item._id} className="bg-white rounded-2xl border border-gray-100 p-4 flex gap-4 shadow-xs">
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-gray-50 border border-gray-100">
                      <img
                        src={item.images?.[0] || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80'}
                        alt={item.title}
                        className={`w-full h-full object-cover ${isSold ? 'grayscale opacity-75' : ''}`}
                      />
                      {isSold && (
                        <span className="absolute inset-0 bg-black/45 backdrop-blur-[1px] flex items-center justify-center text-white text-[11px] font-black tracking-widest uppercase">
                          SOLD
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        {isSold ? (
                          <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-100 border border-rose-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                            SOLD
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            {item.status}
                          </span>
                        )}
                        <h4 className="font-bold text-sm text-gray-900 truncate mt-1">{item.title}</h4>
                        <p className="text-xs font-black text-gray-900">{formatPrice(item.price)}</p>
                      </div>
                      <div className="flex items-center gap-3 pt-2 border-t border-gray-50">
                        {!isSold && (
                          <button
                            onClick={() => handleStartEdit(item)}
                            className="text-xs text-emerald-700 hover:text-emerald-800 flex items-center gap-1 font-semibold"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteListing(item._id)}
                          className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: SELL / ADD ITEM */}
      {activeTab === 'sell' && (
        <div className="max-w-2xl bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8">
          <h3 className="font-black text-gray-900 text-xl mb-1">List an Item for Sale</h3>
          <p className="text-xs text-gray-500 mb-6">Describe condition honestly to gain 5-star seller ratings.</p>

          {msg && (
            <div className="p-3 mb-6 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold">
              {msg}
            </div>
          )}

          <form onSubmit={handleCreateListing} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">Listing Title</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Vintage 90s Ralph Lauren Denim Jacket"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Selling Price (Rs.)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="1500"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Original Price (Rs.)</label>
                <input
                  type="number"
                  min="1"
                  value={formData.originalPrice}
                  onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                  placeholder="3500"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Condition</label>
                <select
                  value={formData.condition}
                  onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="Brand New">Brand New</option>
                  <option value="Like New">Like New</option>
                  <option value="Gently Used">Gently Used</option>
                  <option value="Vintage">Vintage</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Photo Upload Area */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-emerald-600" />
                  Product Photos ({images.length}/5)
                </label>
                <span className="text-[11px] text-gray-400">JPG, PNG, WEBP (Max 10MB)</span>
              </div>

              {/* Upload Drop Area */}
              <label className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${
                uploading
                  ? 'bg-gray-50 border-gray-300 pointer-events-none'
                  : 'border-emerald-300 hover:border-emerald-500 bg-emerald-50/30 hover:bg-emerald-50/60'
              }`}>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading || images.length >= 5}
                />
                {uploading ? (
                  <div className="flex flex-col items-center gap-2 py-2 text-emerald-700">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <span className="text-xs font-bold">Uploading photo via Multer / Cloudinary...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-2 text-center">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-900 block">
                        Click to upload photos from your device
                      </span>
                      <span className="text-[11px] text-gray-500">
                        Select single or multiple photos (up to 5)
                      </span>
                    </div>
                  </div>
                )}
              </label>

              {uploadError && (
                <div className="p-2.5 mt-2 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Uploaded Photos Thumbnails Preview */}
              {images.length > 0 && (
                <div className="grid grid-cols-5 gap-3 mt-3">
                  {images.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 group shadow-xs bg-gray-50"
                    >
                      <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                          Main
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-rose-600 text-white rounded-full transition-colors"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional URL input fallback */}
              <div className="mt-3 pt-3 border-t border-gray-100">
                <details className="text-xs text-gray-500">
                  <summary className="cursor-pointer font-semibold text-emerald-700 hover:underline">
                    Or enter an image web URL
                  </summary>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="url"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (formData.imageUrl.trim() && images.length < 5) {
                          setImages([...images, formData.imageUrl.trim()]);
                          setFormData({ ...formData, imageUrl: '' });
                        }
                      }}
                      className="px-3 py-2 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-gray-800"
                    >
                      Add
                    </button>
                  </div>
                </details>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">Item Description</label>
              <textarea
                rows={4}
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Mention fit, flaws, wash condition, exact measurements..."
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-md transition-all"
            >
              {loading ? 'Publishing...' : 'List Item on Thrifty Hub'}
            </button>
          </form>
        </div>
      )}

      {/* TAB CONTENT: SELLER CUSTOMER ORDERS */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-gray-100">
            <div>
              <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-600" />
                Customer Orders Received ({sellerOrders.length})
              </h3>
              <p className="text-xs text-gray-500">
                Manage dispatch and update status to notify buyers in real time.
              </p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full self-start sm:self-auto">
              {sellerOrders.filter((o) => o.orderStatus === 'placed').length} Pending Fulfillment
            </span>
          </div>

          {sellerOrders.length === 0 ? (
            <div className="p-14 text-center bg-white rounded-3xl border border-gray-100">
              <Truck className="w-14 h-14 text-gray-300 mx-auto mb-3" />
              <p className="text-base font-bold text-gray-800">No customer orders yet</p>
              <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                When buyers purchase your pre-loved pieces, their delivery details and orders will appear right here.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {sellerOrders.map((ord) => {
                const isPending = ord.orderStatus === 'placed';
                const isProcessing = ord.orderStatus === 'processing';
                const isShipped = ord.orderStatus === 'shipped';
                const isDelivered = ord.orderStatus === 'delivered';
                const isCancelled = ord.orderStatus === 'cancelled';

                return (
                  <div
                    key={ord._id}
                    className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-5"
                  >
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h4 className="font-black text-gray-900 text-base">
                            Order #{ord._id.slice(-6).toUpperCase()}
                          </h4>
                          <span
                            className={`text-[11px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider ${
                              isPending
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : isProcessing
                                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                : isShipped
                                ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                : isDelivered
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {isPending && 'Pending / Placed'}
                            {isProcessing && 'Processing / Packing'}
                            {isShipped && 'Sending / On The Way'}
                            {isDelivered && 'Completed / Delivered'}
                            {isCancelled && 'Cancelled'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Placed on {new Date(ord.createdAt).toLocaleDateString()} at{' '}
                          {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {ord.buyer && (
                          <button
                            onClick={() => dispatch(setActiveContact(ord.buyer))}
                            className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Chat with Buyer
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Left: Ordered Items */}
                      <div className="lg:col-span-7 space-y-3">
                        <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                          Items to Fulfill ({ord.items?.length || 1})
                        </h5>
                        <div className="space-y-2.5">
                          {ord.items?.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-3 bg-gray-50 rounded-2xl flex items-center gap-3.5 border border-gray-100"
                            >
                              <img
                                src={item.image || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80'}
                                alt={item.title}
                                className="w-14 h-14 rounded-xl object-cover bg-white"
                              />
                              <div className="flex-1 min-w-0">
                                <h6 className="font-bold text-xs text-gray-900 truncate">{item.title}</h6>
                                <p className="text-xs font-black text-gray-900 mt-1">{formatPrice(item.price)}</p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 text-xs flex justify-between text-gray-600 font-medium">
                          <span>Total Order Value:</span>
                          <span className="font-black text-gray-900 text-sm">{formatPrice(ord.totalAmount)}</span>
                        </div>
                      </div>

                      {/* Right: Buyer Delivery Address */}
                      <div className="lg:col-span-5 bg-gray-50 rounded-2xl p-4 space-y-3 border border-gray-100">
                        <h5 className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-emerald-600" />
                          Delivery & Buyer Details
                        </h5>

                        <div className="space-y-1.5 text-xs text-gray-600">
                          <p className="font-bold text-gray-900">{ord.shippingAddress?.name || ord.buyer?.name || 'Customer'}</p>
                          <p className="flex items-center gap-1.5 text-gray-500">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {ord.shippingAddress?.phone || ord.buyer?.phone || 'No phone provided'}
                          </p>
                          <p className="flex items-center gap-1.5 text-gray-500">
                            <Mail className="w-3.5 h-3.5 text-gray-400" />
                            {ord.buyer?.email || 'N/A'}
                          </p>
                          <div className="pt-2 border-t border-gray-200/60 text-gray-700">
                            <p className="font-medium">{ord.shippingAddress?.street}</p>
                            <p>{ord.shippingAddress?.city}, {ord.shippingAddress?.state} {ord.shippingAddress?.postalCode}</p>
                            <p className="text-[11px] text-gray-400 font-semibold">{ord.shippingAddress?.country || 'Nepal'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Status Update Control Section */}
                    <div className="pt-4 border-t border-gray-100 bg-emerald-50/40 -mx-6 -mb-6 p-5 rounded-b-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1 space-y-1">
                        <label className="text-xs font-bold text-gray-800 block">
                          Update Order Progress & Courier Note
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Sent via Pathao Courier / Dispatched with delivery guy..."
                          value={orderStatusNotes[ord._id] || ''}
                          onChange={(e) =>
                            setOrderStatusNotes({
                              ...orderStatusNotes,
                              [ord._id]: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        />
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          disabled={statusUpdatingId === ord._id}
                          onClick={() => handleUpdateOrderStatus(ord._id, 'processing')}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                            isProcessing
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-white hover:bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          Mark Processing
                        </button>

                        <button
                          type="button"
                          disabled={statusUpdatingId === ord._id}
                          onClick={() => handleUpdateOrderStatus(ord._id, 'shipped')}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                            isShipped
                              ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                              : 'bg-white hover:bg-purple-50 text-purple-700 border-purple-200'
                          }`}
                        >
                          Mark Sending / Shipped
                        </button>

                        <button
                          type="button"
                          disabled={statusUpdatingId === ord._id}
                          onClick={() => handleUpdateOrderStatus(ord._id, 'delivered')}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${
                            isDelivered
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          Mark Delivered / Completed
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: BUYER PURCHASES */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">My Purchases</h3>
              <p className="text-xs text-gray-500">Live order status and dispatch updates from sellers.</p>
            </div>
            <span className="text-xs font-semibold text-gray-500">{myOrders.length} Orders Total</span>
          </div>

          {myOrders.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-gray-100">
              <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-gray-700">No purchases made yet</p>
              <p className="text-xs text-gray-400 mt-1">Explore our catalog to find your first vintage piece.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myOrders.map((ord) => {
                const isPending = ord.orderStatus === 'placed';
                const isProcessing = ord.orderStatus === 'processing';
                const isShipped = ord.orderStatus === 'shipped';
                const isDelivered = ord.orderStatus === 'delivered';
                const isCancelled = ord.orderStatus === 'cancelled';

                return (
                  <div key={ord._id} className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-gray-900">Order #{ord._id.slice(-6).toUpperCase()}</h4>
                          <span
                            className={`text-[11px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider ${
                              isPending
                                ? 'bg-amber-100 text-amber-800'
                                : isProcessing
                                ? 'bg-blue-100 text-blue-800'
                                : isShipped
                                ? 'bg-purple-100 text-purple-800'
                                : isDelivered
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isPending && 'Pending Seller Confirmation'}
                            {isProcessing && 'Processing / Packing'}
                            {isShipped && 'Sending / On The Way'}
                            {isDelivered && 'Completed / Delivered'}
                            {isCancelled && 'Cancelled'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {new Date(ord.createdAt).toLocaleDateString()} • Total {formatPrice(ord.totalAmount)}
                        </p>
                      </div>

                      {ord.items?.[0]?.seller && (
                        <button
                          onClick={() => dispatch(setActiveContact(ord.items[0].seller))}
                          className="px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors self-start sm:self-auto"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Chat with Seller
                        </button>
                      )}
                    </div>

                    {/* Ordered Items Preview */}
                    <div className="space-y-2">
                      {ord.items?.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <img
                            src={item.image || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=150&q=80'}
                            alt={item.title}
                            className="w-12 h-12 rounded-xl object-cover bg-gray-50 border border-gray-100"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-gray-900 truncate">{item.title}</p>
                            <p className="text-xs font-bold text-emerald-700">{formatPrice(item.price)}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Seller Courier / Tracking Note */}
                    {ord.trackingNumber && (
                      <div className="p-3 bg-purple-50 border border-purple-100 rounded-2xl flex items-center gap-2 text-xs text-purple-900">
                        <Truck className="w-4 h-4 text-purple-600 flex-shrink-0" />
                        <span><strong>Delivery Note:</strong> {ord.trackingNumber}</span>
                      </div>
                    )}

                    {/* Buyer Order Actions: Cancellation if order is pending or processing */}
                    {(isPending || isProcessing) && (
                      <div className="flex justify-end pt-3 border-t border-gray-100">
                        <button
                          type="button"
                          disabled={cancellingOrderId === ord._id}
                          onClick={() => handleCancelOrder(ord._id)}
                          className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {cancellingOrderId === ord._id ? 'Cancelling Order...' : 'Cancel Order'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: PROFILE SETTINGS */}
      {activeTab === 'profile' && (
        <div className="max-w-3xl bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-10 space-y-8 animate-in fade-in">
          <div className="pb-4 border-b border-gray-100">
            <h3 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-emerald-600" />
              My Profile
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Personalize your seller profile and configure your default delivery address.
            </p>
          </div>

          {msg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 flex-shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-6">
            {/* Profile Avatar Card */}
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-5">
              <Avatar src={user?.avatar} name={profileData.name || user?.name} size="lg" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-gray-900">Profile Picture</h4>
                <div className="flex items-center gap-3 pt-1">
                  <label className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-xs">
                    Upload New Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                  {user?.avatar && (
                    <button
                      type="button"
                      onClick={handleDeleteAvatar}
                      className="text-xs text-rose-600 hover:text-rose-700 font-semibold"
                    >
                      Delete Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Basic Info */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Public Information</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Email Address (Read-only)</label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-xs text-gray-500 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address & Contact */}
            <div className="space-y-4 pt-4 border-t border-gray-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Shipping & Contact Details</h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">City</label>
                  <input
                    type="text"
                    value={profileData.city}
                    onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                    placeholder="e.g. Kathmandu / Pokhara / Lalitpur"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Street Address</label>
                <input
                  type="text"
                  value={profileData.street}
                  onChange={(e) => setProfileData({ ...profileData, street: e.target.value })}
                  placeholder="e.g. House #14, Thamel Marg"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Province / State</label>
                  <input
                    type="text"
                    value={profileData.state}
                    onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                    placeholder="Bagmati"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={profileData.postalCode}
                    onChange={(e) => setProfileData({ ...profileData, postalCode: e.target.value })}
                    placeholder="44600"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="text-xs font-bold text-gray-700 block mb-1">Country</label>
                  <input
                    type="text"
                    value={profileData.country || 'Nepal'}
                    onChange={(e) => setProfileData({ ...profileData, country: e.target.value })}
                    placeholder="Nepal"
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="text-xs text-rose-600 hover:underline font-semibold"
              >
                Delete My Account
              </button>

              <button
                type="submit"
                disabled={profileSaving}
                className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2"
              >
                {profileSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Save Profile
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT LISTING MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-gray-100 my-8 max-h-[90vh] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <div>
                <h3 className="text-xl font-black text-gray-900 flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-emerald-600" />
                  Edit Product Listing
                </h3>
                <p className="text-xs text-gray-500">Update price, photos, condition, or mark as sold.</p>
              </div>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Listing Title</label>
                <input
                  type="text"
                  required
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Selling Price (Rs.)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editFormData.price}
                    onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Original Price (Rs.)</label>
                  <input
                    type="number"
                    min="1"
                    value={editFormData.originalPrice}
                    onChange={(e) => setEditFormData({ ...editFormData, originalPrice: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Status</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 font-semibold text-emerald-800"
                  >
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="sold">Sold Out</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Condition</label>
                  <select
                    value={editFormData.condition}
                    onChange={(e) => setEditFormData({ ...editFormData, condition: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  >
                    <option value="Brand New">Brand New</option>
                    <option value="Like New">Like New</option>
                    <option value="Gently Used">Gently Used</option>
                    <option value="Vintage">Vintage</option>
                    <option value="Fair">Fair</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Category</label>
                  <select
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Brand</label>
                  <input
                    type="text"
                    value={editFormData.brand}
                    onChange={(e) => setEditFormData({ ...editFormData, brand: e.target.value })}
                    placeholder="e.g. Carhartt / Vintage"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Size</label>
                  <input
                    type="text"
                    value={editFormData.size}
                    onChange={(e) => setEditFormData({ ...editFormData, size: e.target.value })}
                    placeholder="e.g. M / L / 32"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Photo Management in Edit */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-700">
                    Product Photos ({editFormData.images.length}/5)
                  </label>
                  <label className={`text-xs font-bold text-emerald-700 cursor-pointer hover:underline flex items-center gap-1 ${
                    editUploading ? 'opacity-50 pointer-events-none' : ''
                  }`}>
                    <Upload className="w-3.5 h-3.5" />
                    {editUploading ? 'Uploading...' : 'Add More Photos'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleEditFileUpload}
                      className="hidden"
                      disabled={editUploading || editFormData.images.length >= 5}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-5 gap-3">
                  {editFormData.images.map((url, idx) => (
                    <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 shadow-xs bg-gray-50">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          Main
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveEditImage(idx)}
                        className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-rose-600 text-white rounded-full transition-colors"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1">Description</label>
                <textarea
                  rows={4}
                  required
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
                >
                  {loading ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

