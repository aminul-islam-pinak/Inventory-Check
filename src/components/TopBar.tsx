import React from 'react';
import { Printer } from 'lucide-react';
import { QuickNavFilter } from '../types/catalog';

interface TopBarProps {
  storeName: string;
  activeNav: QuickNavFilter;
  onSelectNav: (nav: QuickNavFilter) => void;
  onOpenManager: () => void;
  onPrint: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  storeName,
  activeNav,
  onSelectNav,
  onOpenManager,
  onPrint,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 print:hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectNav('all')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-blue-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          {storeName}
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onSelectNav('all')}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeNav === 'all'
                ? 'border-slate-900 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            All Products
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('offer')}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeNav === 'offer'
                ? 'border-amber-600 text-amber-700 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Offers
          </button>
          <button
            type="button"
            onClick={() => onSelectNav('new')}
            className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeNav === 'new'
                ? 'border-blue-600 text-blue-700 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            New Arrivals
          </button>
          <button
            type="button"
            onClick={onOpenManager}
            className="py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 border-transparent hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Manage Catalog
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenManager}
            className="md:hidden px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Manage
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>Print List</span>
          </button>
        </div>
      </div>
    </header>
  );
};
