import React from 'react';
import { Search, X } from 'lucide-react';
import { getCategoryColor } from '../data/defaultCatalog';

interface FilterToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onlyAvailable: boolean;
  onToggleAvailable: () => void;
  showPrices: boolean;
  onTogglePrices: () => void;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onSelectCategory,
  onlyAvailable,
  onToggleAvailable,
  showPrices,
  onTogglePrices,
}) => {
  return (
    <section
      aria-label="Catalog Filters"
      className="w-full max-w-[210mm] mx-auto px-2.5 sm:px-0 pt-4 pb-2 print:hidden"
    >
      <div className="flex flex-col gap-3">
        {/* Top Control Row: Search + Quick Options */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search product, SKU, or variant..."
              aria-label="Search product"
              className="w-full bg-white border border-slate-300 rounded-md pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleAvailable}
              aria-pressed={onlyAvailable}
              className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyAvailable
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {onlyAvailable ? 'In Stock Only' : 'All Stock'}
            </button>

            <button
              type="button"
              onClick={onTogglePrices}
              aria-pressed={showPrices}
              className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showPrices
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {showPrices ? 'Prices Shown' : 'Show Prices'}
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div
          id="category-tabs"
          role="tablist"
          aria-label="Category"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === ''}
            onClick={() => onSelectCategory('')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === ''
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
            }`}
          >
            All
          </button>

          {categories.map((category) => {
            const color = getCategoryColor(category);
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectCategory(category)}
                style={
                  isActive
                    ? { backgroundColor: color, borderColor: color, color: '#ffffff' }
                    : {
                        backgroundColor: `color-mix(in srgb, ${color} 9%, #ffffff)`,
                        borderColor: color,
                        color: color,
                      }
                }
                className="px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-blue-600"
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
