import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProducts, fetchCategories, setFilters, resetFilters } from '../redux/slices/productSlice';
import ProductCard from '../components/ProductCard';
import Filters from '../components/Filters';
import { SlidersHorizontal, Loader2, PackageOpen } from 'lucide-react';

const Shop = () => {
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const { items, total, loading, categories, filters } = useSelector((state) => state.products);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync URL search parameters (keyword, category, condition) into Redux filter state
  useEffect(() => {
    const keyword = searchParams.get('keyword') || '';
    const category = searchParams.get('category') || '';
    const condition = searchParams.get('condition') || '';

    if (keyword || category || condition) {
      dispatch(setFilters({ keyword, category, condition }));
    }
  }, [searchParams, dispatch]);

  // Fetch products whenever filters update
  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchProducts(filters));
  }, [filters, dispatch]);

  const handleFilterChange = (newFilters) => {
    dispatch(setFilters(newFilters));
  };

  const handleReset = () => {
    dispatch(resetFilters());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[85vh]">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-6 border-b border-gray-200 gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Explore Catalog</h1>
          <p className="text-xs text-gray-500 mt-1">
            Showing <span className="font-bold text-gray-900">{items?.length || 0}</span> of{' '}
            <span className="font-bold text-gray-900">{total || items?.length || 0}</span> pre-loved treasures
          </p>
        </div>

        {/* Mobile filter toggle */}
        <button
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className="lg:hidden flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 shadow-xs"
        >
          <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
          Filter & Sort ({total || items?.length || 0})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Filters */}
        <aside className={`lg:block ${mobileFilterOpen ? 'block' : 'hidden'} lg:col-span-1`}>
          <div className="sticky top-28">
            <Filters
              filters={filters}
              categories={categories}
              onFilterChange={handleFilterChange}
              onReset={handleReset}
            />
          </div>
        </aside>

        {/* Product Grid Area */}
        <main className="lg:col-span-3">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center text-gray-400 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
              <p className="text-sm font-medium">Finding the best pre-loved drops...</p>
            </div>
          ) : items && items.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="py-20 bg-white rounded-3xl border border-gray-100 text-center p-8 flex flex-col items-center">
              <PackageOpen className="w-16 h-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-900">No thrifted items match your filters</h3>
              <p className="text-xs text-gray-500 max-w-sm mt-1 mb-6">
                Try widening your price range, clearing specific conditions, or searching for other vintage brands.
              </p>
              <button
                onClick={handleReset}
                className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow hover:bg-emerald-700 transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Shop;

