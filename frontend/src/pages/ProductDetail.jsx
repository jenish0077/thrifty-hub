import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProductById } from '../redux/slices/productSlice';
import { setActiveContact } from '../redux/slices/chatSlice';
import { useCart, isOwnListing } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { 
  ShieldCheck, 
  ShoppingBag, 
  MessageCircle, 
  Heart, 
  MapPin, 
  CheckCircle2, 
  Star, 
  Truck, 
  RotateCcw,
  Sparkles
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { formatPrice } from '../utils/formatCurrency';
import Avatar from '../components/Avatar';

const ProductDetail = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { selectedProduct: product, relatedProducts, loading } = useSelector((state) => state.products);
  const { addToCart, isInCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    if (id) {
      dispatch(fetchProductById(id));
      window.scrollTo(0, 0);
    }
  }, [id, dispatch]);

  if (loading || !product) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const handleChatWithSeller = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (product.seller) {
      dispatch(setActiveContact(product.seller));
    }
  };

  const isOwner = isOwnListing(product, user);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-500 flex items-center gap-2">
        <Link to="/" className="hover:text-emerald-700">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-emerald-700">Shop</Link>
        <span>/</span>
        <span className="text-gray-900 font-semibold truncate max-w-xs">{product.title}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-gray-100 border border-gray-100 shadow-sm relative">
            <img
              src={product.images?.[selectedImage] || product.images?.[0]}
              alt={product.title}
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Thumbnails */}
          {product.images?.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${
                    selectedImage === idx ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Purchase & Details */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold">
                {product.condition}
              </span>
              <span className="text-xs text-gray-400 font-medium">Brand: {product.brand || 'Vintage'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{product.title}</h1>
          </div>

          {/* Price */}
          <div className="p-4 bg-gray-50 rounded-2xl flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-gray-950">{formatPrice(product.price)}</span>
              {product.originalPrice > product.price && (
                <span className="text-sm text-gray-400 line-through">{formatPrice(product.originalPrice)}</span>
              )}
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
              Thrift Savings
            </span>
          </div>

          {/* Action CTA Buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={() => addToCart(product)}
              disabled={isOwner || isInCart(product._id)}
              className={`w-full py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
                isOwner
                  ? 'bg-amber-50 text-amber-800 border border-amber-200 cursor-not-allowed shadow-none'
                  : isInCart(product._id)
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-700/20'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              {isOwner
                ? 'Your Own Listing'
                : isInCart(product._id)
                ? 'Item In Cart'
                : 'Add to Shopping Bag'}
            </button>

            <button
              onClick={handleChatWithSeller}
              className="w-full py-3.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <MessageCircle className="w-5 h-5 text-emerald-600" />
              Chat / Make Offer to Seller
            </button>
          </div>

          {/* Seller Card */}
          {product.seller && (
            <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-xs flex items-center gap-4">
              <Avatar src={product.seller.avatar} name={product.seller.name} size="lg" />
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-gray-900">{product.seller.name}</h4>
                <div className="flex items-center gap-1 text-xs text-amber-500 mt-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-semibold">{product.seller.rating || 5.0}</span>
                  <span className="text-gray-400">({product.seller.reviewCount || 12} reviews)</span>
                </div>
              </div>
              <button
                onClick={handleChatWithSeller}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 px-3 py-1.5 bg-emerald-50 rounded-xl"
              >
                Contact
              </button>
            </div>
          )}

          {/* Description */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <h3 className="font-bold text-sm text-gray-900">Item Story & Condition Details</h3>
            <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          {/* Guarantee Highlights */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-100 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>Tracked 2-4 Day Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Authenticity Backed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts?.length > 0 && (
        <section className="pt-10 border-t border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Similar Vintage Finds</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetail;

