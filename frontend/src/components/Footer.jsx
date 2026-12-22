import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, ShieldCheck, RefreshCw, Sparkles, Mail } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-24 border-t border-gray-800">
      {/* Value props banner */}
      <div className="border-b border-gray-800 bg-gray-950/50">
        <div className="max-w-7xl mx-auto px-4 py-10 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-6 text-center md:text-left">
          <div className="flex items-center gap-3.5 justify-center md:justify-start">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Curated & Authentic</h4>
              <p className="text-xs text-gray-400">Hand-verified vintage and designer pieces</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 justify-center md:justify-start">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Buyer Protection</h4>
              <p className="text-xs text-gray-400">Guaranteed refund if item not as described</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 justify-center md:justify-start">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <RefreshCw className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Circular Economy</h4>
              <p className="text-xs text-gray-400">Over 50,000 lbs of textile waste avoided</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 justify-center md:justify-start">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Heart className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Community Driven</h4>
              <p className="text-xs text-gray-400">Direct peer-to-peer thrift marketplace</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer links */}
      <div className="max-w-7xl mx-auto px-4 py-14 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-5 gap-10">
        <div className="md:col-span-2">
          <Link to="/" className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <span className="text-2xl font-black text-white">Thrifty<span className="text-emerald-400">Hub</span></span>
          </Link>
          <p className="text-sm text-gray-400 max-w-sm leading-relaxed">
            The modern marketplace for pre-loved fashion, rare vintage gems, streetwear, and collectibles. Style sustainably, spend smartly.
          </p>
        </div>

        <div>
          <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Shop</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/shop?category=clothing" className="hover:text-emerald-400 transition-colors">Vintage Clothing</Link></li>
            <li><Link to="/shop?category=shoes" className="hover:text-emerald-400 transition-colors">Sneakers & Footwear</Link></li>
            <li><Link to="/shop?category=accessories" className="hover:text-emerald-400 transition-colors">Bags & Accessories</Link></li>
            <li><Link to="/shop?condition=Brand+New" className="hover:text-emerald-400 transition-colors">New with Tags</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Sell</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/dashboard?tab=sell" className="hover:text-emerald-400 transition-colors">Start Selling</Link></li>
            <li><Link to="/dashboard" className="hover:text-emerald-400 transition-colors">Seller Protection</Link></li>
            <li><Link to="/dashboard" className="hover:text-emerald-400 transition-colors">Shipping Guide</Link></li>
            <li><Link to="/dashboard" className="hover:text-emerald-400 transition-colors">Listing Tips</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">About Thrifty</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/" className="hover:text-emerald-400 transition-colors">Our Mission</Link></li>
            <li><Link to="/" className="hover:text-emerald-400 transition-colors">Sustainability Impact</Link></li>
            <li><Link to="/" className="hover:text-emerald-400 transition-colors">Terms of Service</Link></li>
            <li><Link to="/" className="hover:text-emerald-400 transition-colors">Privacy Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-gray-800 py-6 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Thrifty Hub Marketplace. All rights reserved. Made for conscious consumers.
      </div>
    </footer>
  );
};

export default Footer;

