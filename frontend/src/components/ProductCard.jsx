import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Eye, MapPin, Tag } from 'lucide-react';
import { useCart, isOwnListing } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatPrice } from '../utils/formatCurrency';

const conditionColors = {
  'Brand New': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Like New': 'bg-blue-100 text-blue-800 border-blue-200',
  'Gently Used': 'bg-amber-100 text-amber-800 border-amber-200',
  'Vintage': 'bg-purple-100 text-purple-800 border-purple-200',
  'Fair': 'bg-gray-100 text-gray-800 border-gray-200',
};

const ProductCard = ({ product }) => {
  const { addToCart, isInCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const [saved, setSaved] = React.useState(
    user?.savedProducts?.some((id) => id === product._id || id?._id === product._id) || false
  );

  const toggleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) return;
    try {
      const { data } = await api.post(`/users/save-product/${product._id}`);
      setSaved(data.saved);
    } catch (err) {
      console.error(err);
    }
  };

  const isOwner = isOwnListing(product, user);
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  return (
    <div className="group relative bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full">
      {/* Product Image */}
      <Link to={`/products/${product._id}`} className="relative block aspect-square overflow-hidden bg-gray-100">
        <img
          src={product.images?.[0] || 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80'}
          alt={product.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Condition Badge */}
        <span
          className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-0.5 rounded-full border shadow-sm backdrop-blur-md ${
            conditionColors[product.condition] || 'bg-gray-100 text-gray-800'
          }`}
        >
          {product.condition}
        </span>

        {/* Discount Badge */}
        {discountPercent && discountPercent > 0 && (
          <span className="absolute top-3 right-3 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white shadow-sm">
            -{discountPercent}%
          </span>
        )}

        {/* Quick Save Bookmark */}
        {isAuthenticated && (
          <button
            onClick={toggleSave}
            className="absolute bottom-3 right-3 p-2 bg-white/90 hover:bg-white rounded-full shadow-md text-gray-600 hover:text-rose-500 transition-colors"
            title="Save to wishlist"
          >
            <Heart className={`w-4 h-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
        )}
      </Link>

      {/* Card Content */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span className="font-medium text-emerald-700 truncate max-w-[150px]">
              {product.brand || 'Vintage'}
            </span>
            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] font-semibold">
              {product.size || 'M'}
            </span>
          </div>

          <Link to={`/products/${product._id}`}>
            <h3 className="font-semibold text-gray-900 text-sm line-clamp-1 hover:text-emerald-600 transition-colors">
              {product.title}
            </h3>
          </Link>
        </div>

        {/* Price & Action */}
        <div className="pt-2 border-t border-gray-50 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-gray-900">{formatPrice(product.price)}</span>
              {product.originalPrice > product.price && (
                <span className="text-xs text-gray-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>
            {product.location?.city && (
              <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                <MapPin className="w-2.5 h-2.5" />
                {product.location.city}
              </span>
            )}
          </div>

          {isOwner ? (
            <span className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              Your Listing
            </span>
          ) : (
            <button
              onClick={() => addToCart(product)}
              disabled={isInCart(product._id)}
              className={`p-2.5 rounded-xl font-semibold text-xs flex items-center gap-1 transition-all ${
                isInCart(product._id)
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-gray-900 hover:bg-emerald-600 text-white shadow-sm'
              }`}
              title={isInCart(product._id) ? 'Added to Cart' : 'Add to Cart'}
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;

