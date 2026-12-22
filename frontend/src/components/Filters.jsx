import React from 'react';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';

const conditions = ['All', 'Brand New', 'Like New', 'Gently Used', 'Vintage', 'Fair'];

const Filters = ({ filters, categories, onFilterChange, onReset }) => {
  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
          Filter Catalog
        </h3>
        <button
          onClick={onReset}
          className="text-xs text-gray-400 hover:text-rose-600 flex items-center gap-1 font-medium transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Category selector */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 block">
          Category
        </label>
        <div className="space-y-1.5">
          <button
            onClick={() => onFilterChange({ category: '' })}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              !filters.category ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            All Categories
          </button>
          {categories?.map((cat) => (
            <button
              key={cat._id}
              onClick={() => onFilterChange({ category: cat.slug || cat._id })}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${
                filters.category === cat.slug || filters.category === cat._id
                  ? 'bg-emerald-50 text-emerald-800 font-bold'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Condition filter */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 block">
          Condition
        </label>
        <div className="flex flex-wrap gap-1.5">
          {conditions.map((c) => {
            const isSelected = (!filters.condition && c === 'All') || filters.condition === c;
            return (
              <button
                key={c}
                onClick={() => onFilterChange({ condition: c === 'All' ? '' : c })}
                className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price range */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 block">
          Price Range (Rs.)
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min Rs."
            value={filters.minPrice || ''}
            onChange={(e) => onFilterChange({ minPrice: e.target.value })}
            className="w-1/2 px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <span className="text-gray-400 text-xs">-</span>
          <input
            type="number"
            min="0"
            placeholder="Max Rs."
            value={filters.maxPrice || ''}
            onChange={(e) => onFilterChange({ maxPrice: e.target.value })}
            className="w-1/2 px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Sort selection */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 block">
          Sort By
        </label>
        <select
          value={filters.sort || 'newest'}
          onChange={(e) => onFilterChange({ sort: e.target.value })}
          className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="newest">Recently Listed</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="popular">Most Popular</option>
        </select>
      </div>
    </div>
  );
};

export default Filters;

