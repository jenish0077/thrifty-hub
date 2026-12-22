import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, TrendingUp, ShieldCheck, Tag, Heart } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProducts, fetchCategories } from '../redux/slices/productSlice';
import ProductCard from '../components/ProductCard';

// Fallback curated mock products so Home looks rich immediately even before DB seeding
const curatedHighlights = [
  {
    _id: 'mock-1',
    title: 'Vintage 90s Carhartt Detroit Duck Canvas Jacket',
    price: 2500,
    originalPrice: 6500,
    condition: 'Vintage',
    brand: 'Carhartt',
    size: 'L',
    location: { city: 'Kathmandu' },
    images: ['https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80'],
    status: 'available',
  },
  {
    _id: 'mock-2',
    title: 'Retro Oversized Wool Knit Cable Cardigan',
    price: 1200,
    originalPrice: 2800,
    condition: 'Like New',
    brand: 'Handmade Vintage',
    size: 'M',
    location: { city: 'Pokhara' },
    images: ['https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=600&q=80'],
    status: 'available',
  },
  {
    _id: 'mock-3',
    title: 'Original 1985 Leather Bomber Aviator Jacket',
    price: 3800,
    originalPrice: 9500,
    condition: 'Vintage',
    brand: 'Schott N.Y.C.',
    size: 'XL',
    location: { city: 'Lalitpur' },
    images: ['https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=600&q=80'],
    status: 'available',
  },
  {
    _id: 'mock-4',
    title: 'Distressed Levi’s 501 Straight Leg Denim',
    price: 1400,
    originalPrice: 3200,
    condition: 'Gently Used',
    brand: "Levi's",
    size: '32/30',
    location: { city: 'Bhaktapur' },
    images: ['https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=600&q=80'],
    status: 'available',
  },
];

const categoriesData = [
  { name: 'Vintage Jackets', slug: 'jackets', count: '1.2k items', image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=400&q=80' },
  { name: 'Classic Denim', slug: 'denim', count: '3.4k items', image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=400&q=80' },
  { name: 'Rare Sneakers', slug: 'sneakers', count: '890 items', image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=400&q=80' },
  { name: 'Graphic Tees', slug: 'tees', count: '4.1k items', image: '/graphic-tees.jpg' },
];

const Home = () => {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.products);

  useEffect(() => {
    dispatch(fetchProducts({ limit: 8 }));
    dispatch(fetchCategories());
  }, [dispatch]);

  const displayProducts = items && items.length > 0 ? items : curatedHighlights;

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:py-20 bg-gradient-to-b from-emerald-50/60 via-white to-[#fbfaf8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                The Next Gen Thrift & Vintage Exchange
              </div>

              <h1 className="text-4xl sm:text-6xl font-black text-gray-950 tracking-tight leading-[1.08]">
                Find rare pieces. <br />
                <span className="text-emerald-700">
                  Pass on your style.
                </span>
              </h1>

              <p className="text-lg text-gray-600 max-w-xl leading-relaxed">
                Shop verified pre-loved streetwear, one-of-a-kind vintage grails, and secondhand essentials. Save up to 75% off retail and keep textiles in circulation.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/shop"
                  className="px-8 py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold shadow-lg shadow-emerald-700/25 hover:shadow-xl transition-all flex items-center gap-2 group"
                >
                  Explore Drops
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/dashboard?tab=sell"
                  className="px-8 py-3.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 rounded-2xl font-bold transition-all shadow-xs"
                >
                  Start Selling Free
                </Link>
              </div>

              {/* Quick Trust Stats */}
              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-gray-200/80 max-w-lg">
                <div>
                  <p className="text-2xl font-black text-gray-900">45k+</p>
                  <p className="text-xs text-gray-500 font-medium">Curated Finds</p>
                </div>
                <div>
                  <p className="text-2xl font-black text-emerald-700">100%</p>
                  <p className="text-xs text-gray-500 font-medium">Buyer Guarantee</p>
                </div>
                <div>
                  <p className="text-2xl font-black text-gray-900">30k lbs</p>
                  <p className="text-xs text-gray-500 font-medium">Carbon Saved</p>
                </div>
              </div>
            </div>

            {/* Right Hero Image Mosaic */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl border-4 border-white transform rotate-1 hover:rotate-0 transition-transform duration-500">
                  <img
                    src="https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80"
                    alt="Vintage Thrift Apparel"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Floating pill 2 */}
                <div className="absolute -top-4 -right-4 bg-emerald-700 text-white p-3 rounded-2xl shadow-lg text-xs font-bold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Authenticity
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold tracking-wider uppercase text-emerald-700">Browse Collections</span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">Popular Thrift Categories</h2>
          </div>
          <Link to="/shop" className="text-sm font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1">
            See all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {categoriesData.map((cat) => (
            <Link
              key={cat.slug}
              to={`/shop?category=${cat.slug}`}
              className="group relative rounded-2xl overflow-hidden aspect-[4/5] shadow-sm hover:shadow-md transition-all"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 text-white">
                <h3 className="font-bold text-base group-hover:text-amber-300 transition-colors">{cat.name}</h3>
                <p className="text-xs text-gray-300">{cat.count}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Fresh Drops Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold tracking-wider uppercase text-emerald-700">Just Arrived</span>
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">Fresh Pre-Loved Drops</h2>
          </div>
          <Link to="/shop" className="text-sm font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1">
            View Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayProducts.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>

      {/* Sustainable Impact Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-emerald-800 rounded-3xl p-8 sm:p-14 text-white relative overflow-hidden shadow-xl">
          <div className="max-w-2xl relative z-10 space-y-4">
            <span className="px-3 py-1 rounded-full bg-emerald-700/80 text-emerald-200 text-xs font-bold tracking-wider uppercase">
              Circular Fashion Movement
            </span>
            <h2 className="text-3xl sm:text-4xl font-black leading-tight">
              Every thrifted item saves ~700 gallons of water and 15kg of CO2.
            </h2>
            <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
              Fast fashion produces 92 million tons of textile waste each year. By shopping and selling on Thrifty Hub, you reduce landfill burden and discover unique gems with history.
            </p>
            <div className="pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold rounded-xl text-sm transition-all"
              >
                Join the Revolution
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

