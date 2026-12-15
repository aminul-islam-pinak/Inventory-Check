import React from 'react';
import { Phone, Globe } from 'lucide-react';
import { Product, StoreSettings } from '../types/catalog';
import { ProductThumbnail } from './ProductThumbnail';

interface CatalogSheetProps {
  products: Product[];
  totalCount: number;
  settings: StoreSettings;
  selectedCategory: string;
  onSelectProduct: (product: Product) => void;
  onResetFilters: () => void;
}

const ROWS_FIRST_PAGE = 11;
const ROWS_NEXT_PAGE = 14;

function paginateProducts(items: Product[]): Product[][] {
  if (items.length === 0) return [[]];
  const pages: Product[][] = [];
  pages.push(items.slice(0, ROWS_FIRST_PAGE));
  let idx = ROWS_FIRST_PAGE;
  while (idx < items.length) {
    pages.push(items.slice(idx, idx + ROWS_NEXT_PAGE));
    idx += ROWS_NEXT_PAGE;
  }
  return pages;
}

export const CatalogSheet: React.FC<CatalogSheetProps> = ({
  products,
  totalCount,
  settings,
  selectedCategory,
  onSelectProduct,
  onResetFilters,
}) => {
  const pages = paginateProducts(products);
  const totalPages = pages.length;

  return (
    <div className="w-full max-w-[210mm] mx-auto px-2.5 sm:px-0 pb-6 print:p-0 print:max-w-none">
      {pages.map((pageRows, pageIndex) => {
        const isFirst = pageIndex === 0;
        const isLast = pageIndex === totalPages - 1;

        return (
          <article
            key={`sheet-${pageIndex}`}
            className={`a4-sheet relative bg-white shadow-[0_2px_14px_rgba(15,23,42,0.08)] md:min-h-[297mm] mb-5 last:mb-0 px-4 py-5 sm:px-[14mm] sm:pt-[15mm] sm:pb-[16mm] box-border flex flex-col ${
              isLast ? 'a4-sheet-last' : ''
            }`}
          >
            {/* Header only on Page 1 */}
            {isFirst && (
              <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-900 pb-4 mb-3.5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-md bg-slate-900 text-white flex items-center justify-center font-display font-extrabold text-xl tracking-tight shrink-0 print-exact">
                    {settings.storeName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h1 className="font-display text-xl sm:text-[22px] font-bold text-slate-900 leading-tight tracking-tight">
                      {settings.storeName}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      {settings.tagline}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-600 mt-1 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 shrink-0" />
                        {settings.phone}
                      </span>
                      {settings.email && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{settings.email}</span>
                        </>
                      )}
                      {settings.website && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Globe className="w-3 h-3 shrink-0" />
                            {settings.website.replace(/^https?:\/\//, '')}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {settings.address}
                      {settings.hours ? ` · ${settings.hours}` : ''}
                    </div>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight uppercase leading-none">
                    {settings.sheetTitle}
                  </h2>
                  {selectedCategory && (
                    <div className="text-xs font-semibold text-blue-700 mt-1">
                      Category: {selectedCategory}
                    </div>
                  )}
                  <div className="text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                    Updated: {settings.updatedAt}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {products.length === totalCount
                      ? `${totalCount} products`
                      : `${products.length} of ${totalCount} products`}
                  </div>
                </div>
              </header>
            )}

            {/* Product Table */}
            <div className="flex-1">
              <table className="w-full border-collapse">
                <colgroup>
                  <col className="w-[60px]" />
                  <col />
                  {settings.showPrices && <col className="w-[96px]" />}
                  <col className="w-[96px] sm:w-[112px]" />
                </colgroup>
                <thead>
                  <tr>
                    <th className="bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wider px-2 py-2 text-left print-exact">
                      Photo
                    </th>
                    <th className="bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wider px-2 py-2 text-left print-exact">
                      Product Name
                    </th>
                    {settings.showPrices && (
                      <th className="bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wider px-2 py-2 text-right print-exact">
                        Price
                      </th>
                    )}
                    <th className="bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wider px-2 py-2 text-right print-exact">
                      Stock
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={settings.showPrices ? 4 : 3}
                        className="py-12 px-4 text-center text-slate-500"
                      >
                        <p className="text-sm font-medium text-slate-700">
                          No products match your current filter.
                        </p>
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-3 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer print:hidden"
                        >
                          Show All Products
                        </button>
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((product) => {
                      const isOffer = product.tag === 'offer';
                      const isAvailable = product.stock === 'available';

                      return (
                        <tr
                          key={product.id}
                          onClick={() => onSelectProduct(product)}
                          className={`border-b border-slate-200 cursor-pointer transition-colors ${
                            isOffer
                              ? 'bg-[#ffedd5] hover:bg-[#fed7aa]/70 print-exact'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2 px-1.5 align-middle">
                            <ProductThumbnail
                              src={product.imageUrl}
                              alt={product.name}
                              category={product.category}
                              size="sm"
                            />
                          </td>

                          <td className="py-2 px-2 align-middle">
                            <div className="text-[13px] font-medium text-slate-900 leading-snug">
                              <span>{product.name}</span>
                              {product.tag === 'offer' && (
                                <span className="inline-block ml-1.5 px-1.5 py-[1px] rounded-[3px] text-[9.5px] font-bold tracking-wider uppercase bg-amber-600 text-white align-[1px] print-exact">
                                  OFFER
                                </span>
                              )}
                              {product.tag === 'new' && (
                                <span className="inline-block ml-1.5 px-1.5 py-[1px] rounded-[3px] text-[9.5px] font-bold tracking-wider uppercase bg-blue-600 text-white align-[1px] print-exact">
                                  NEW ARRIVAL
                                </span>
                              )}
                              {product.tag === 'hot' && (
                                <span className="inline-block ml-1.5 px-1.5 py-[1px] rounded-[3px] text-[9.5px] font-bold tracking-wider uppercase bg-red-600 text-white align-[1px] print-exact">
                                  HOT SALE
                                </span>
                              )}
                            </div>

                            {(product.variants || (settings.showSku && product.sku)) && (
                              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug flex flex-wrap items-center gap-x-2">
                                {settings.showSku && product.sku && (
                                  <span className="font-mono text-[10.5px] text-slate-500">
                                    {product.sku}
                                  </span>
                                )}
                                {settings.showSku && product.sku && product.variants && (
                                  <span aria-hidden="true">·</span>
                                )}
                                {product.variants && <span>{product.variants}</span>}
                              </div>
                            )}
                          </td>

                          {settings.showPrices && (
                            <td className="py-2 px-2 align-middle text-right whitespace-nowrap font-mono text-xs font-semibold text-slate-900 tabular-nums">
                              {typeof product.price === 'number'
                                ? `${settings.currencySymbol}${product.price.toLocaleString()}`
                                : '—'}
                            </td>
                          )}

                          <td className="py-2 px-2 align-middle text-right whitespace-nowrap text-xs">
                            <span
                              className={
                                isAvailable
                                  ? 'text-emerald-700 font-bold'
                                  : 'text-red-700 font-bold'
                              }
                            >
                              {isAvailable ? 'Available' : 'Stock out'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <footer className="mt-4 pt-2 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-100">
              <span>
                {isLast ? `${settings.storeName} · ${settings.address}` : settings.storeName}
              </span>
              <span className="font-mono tabular-nums">
                Page {pageIndex + 1} of {totalPages}
              </span>
            </footer>
          </article>
        );
      })}
    </div>
  );
};
