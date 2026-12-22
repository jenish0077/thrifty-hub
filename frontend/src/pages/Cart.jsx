import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ArrowRight, ShoppingBag, ShieldCheck, Truck, MapPin, Edit2 } from 'lucide-react';
import { useCart, isOwnListing } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatPrice } from '../utils/formatCurrency';

const Cart = () => {
  const { cartItems, removeFromCart, clearCart, subtotal, shippingFee, totalAmount } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  const [shippingAddress, setShippingAddress] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || 'Kathmandu',
    state: user?.address?.state || 'Bagmati',
    postalCode: user?.address?.postalCode || '44600',
    country: user?.address?.country || 'Nepal',
  });

  useEffect(() => {
    if (user) {
      setShippingAddress({
        name: user.name || '',
        phone: user.phone || '',
        street: user.address?.street || '',
        city: user.address?.city || 'Kathmandu',
        state: user.address?.state || 'Bagmati',
        postalCode: user.address?.postalCode || '44600',
        country: user.address?.country || 'Nepal',
      });
    }
  }, [user]);

  const hasOwnListing = cartItems.some((item) => isOwnListing(item, user));

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/cart' } } });
      return;
    }

    if (hasOwnListing) {
      alert('Please remove your own listing(s) from the shopping bag before checking out.');
      return;
    }

    setLoading(true);
    try {
      const orderPayload = {
        items: cartItems.map((item) => ({ productId: item._id })),
        shippingAddress: {
          name: shippingAddress.name || user?.name || 'Customer',
          street: shippingAddress.street || 'Thamel Marg',
          city: shippingAddress.city || 'Kathmandu',
          state: shippingAddress.state || 'Bagmati',
          postalCode: shippingAddress.postalCode || '44600',
          country: shippingAddress.country || 'Nepal',
          phone: shippingAddress.phone || user?.phone || '9800000000',
        },
        paymentMethod: 'card',
      };

      await api.post('/orders', orderPayload);
      clearCart();
      setOrderComplete(true);
    } catch (err) {
      alert(err.response?.data?.message || 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  if (orderComplete) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-black text-gray-900">Order Placed Successfully!</h2>
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          Thank you for supporting sustainable fashion. The seller has been notified to pack and ship your thrifted pieces.
        </p>
        <div className="pt-4 flex justify-center gap-4">
          <Link
            to="/dashboard?tab=orders"
            className="px-6 py-3 bg-emerald-700 text-white rounded-xl text-xs font-bold shadow"
          >
            Track in Dashboard
          </Link>
          <Link
            to="/shop"
            className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold"
          >
            Continue Thrifting
          </Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-gray-900">Your Shopping Bag is Empty</h2>
        <p className="text-xs text-gray-500">Discover rare vintage finds, designer pieces and thrifted steals.</p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow transition-all"
        >
          Explore Catalog <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <h1 className="text-3xl font-black text-gray-900">Your Shopping Bag ({cartItems.length})</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Item List */}
        <div className="lg:col-span-8 space-y-4">
          {cartItems.map((item) => {
            const isOwner = isOwnListing(item, user);
            return (
              <div
                key={item._id}
                className={`p-4 bg-white rounded-2xl border shadow-xs flex items-center gap-4 ${
                  isOwner ? 'border-amber-300 bg-amber-50/40' : 'border-gray-100'
                }`}
              >
                <img
                  src={item.images?.[0] || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=200&q=80'}
                  alt={item.title}
                  className="w-24 h-24 rounded-xl object-cover bg-gray-50"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                      {item.condition}
                    </span>
                    {isOwner && (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                        Your listing — remove to checkout
                      </span>
                    )}
                  </div>
                  <Link to={`/products/${item._id}`}>
                    <h3 className="font-bold text-sm text-gray-900 hover:text-emerald-700 truncate mt-1">
                      {item.title}
                    </h3>
                  </Link>
                  <p className="text-xs text-gray-400 mt-0.5">Size: {item.size || 'M'}</p>
                  <p className="text-sm font-black text-gray-900 mt-2">{formatPrice(item.price)}</p>
                </div>

                <button
                  onClick={() => removeFromCart(item._id)}
                  className="p-2.5 text-gray-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                  title="Remove"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4 sticky top-28">
            <h3 className="font-bold text-base text-gray-900 pb-3 border-b border-gray-100">
              Order Summary
            </h3>

            <div className="space-y-2 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-gray-900">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Standard Delivery (Nepal)</span>
                <span className="font-bold text-gray-900">{formatPrice(shippingFee)}</span>
              </div>
              <div className="pt-3 border-t border-gray-100 flex justify-between text-sm font-black text-gray-900">
                <span>Total</span>
                <span className="text-emerald-700">{formatPrice(totalAmount)}</span>
              </div>
            </div>

            {/* Delivery Destination */}
            <div className="p-3 bg-gray-50 border border-gray-100 rounded-2xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  Delivery Destination
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddressForm(!showAddressForm)}
                  className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  {showAddressForm ? 'Done' : 'Change'}
                </button>
              </div>

              {!showAddressForm ? (
                <div className="text-[11px] text-gray-500 leading-tight">
                  <p className="font-semibold text-gray-800">
                    {shippingAddress.city || 'Kathmandu'}, {shippingAddress.country || 'Nepal'}
                  </p>
                  <p className="truncate text-gray-500">{shippingAddress.street || 'Standard Address'}</p>
                </div>
              ) : (
                <div className="space-y-2 pt-2 border-t border-gray-200 animate-in fade-in">
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 block mb-0.5">Street</label>
                    <input
                      type="text"
                      value={shippingAddress.street}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                      placeholder="e.g. Thamel Marg"
                      className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 block mb-0.5">City</label>
                      <input
                        type="text"
                        value={shippingAddress.city}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                        placeholder="Kathmandu"
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 block mb-0.5">Country</label>
                      <input
                        type="text"
                        value={shippingAddress.country}
                        onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                        placeholder="Nepal"
                        className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 block mb-0.5">Phone</label>
                    <input
                      type="tel"
                      value={shippingAddress.phone}
                      onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
                      placeholder="98xxxxxxxx"
                      className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {hasOwnListing && (
              <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                You can&apos;t buy your own listing. Remove it from your bag to proceed with checkout.
              </p>
            )}

            <button
              onClick={handleCheckout}
              disabled={loading || hasOwnListing}
              className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              {loading ? 'Processing...' : 'Secure Checkout'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-4 border-t border-gray-100 space-y-2 text-[11px] text-gray-400">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Carbon-neutral shipping option included</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Protected by Thrifty Hub Buyer Protection</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;

