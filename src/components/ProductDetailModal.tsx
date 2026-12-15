import React, { useEffect, useState } from 'react';
import { X, Phone, Copy, Check, Pencil } from 'lucide-react';
import { Product, StoreSettings } from '../types/catalog';
import { ProductThumbnail } from './ProductThumbnail';

interface ProductDetailModalProps {
  product: Product | null;
  settings: StoreSettings;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (product: Product) => void;
  onToggleStock: (productId: string) => Promise<void>;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  settings,
  isAdmin,
  onClose,
  onEdit,
  onToggleStock,
}) => {
  const [copied, setCopied] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');

  useEffect(() => {
    setToggleError('');
    setToggling(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const isAvailable = product.stock === 'available';

  const handleToggle = async () => {
    setToggleError('');
    setToggling(true);
    try {
      await onToggleStock(product.id);
    } catch (err) {
      setToggleError(
        err instanceof Error ? err.message : 'Failed to update stock status.'
      );
    } finally {
      setToggling(false);
    }
  };

  const handleCopy = () => {
    const pricePart =
      typeof product.price === 'number'
        ? ` — ${settings.currencySymbol}${product.price.toLocaleString()}`
        : '';
    const text = `${product.name}${pricePart}\nCategory: ${product.category}${
      product.sku ? ` · SKU: ${product.sku}` : ''
    }\nStatus: ${isAvailable ? 'Available' : 'Stock out'}\nStore: ${settings.storeName} (${settings.phone}${
      settings.email ? `, ${settings.email}` : ''
    })`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px] print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-lg border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
            <span>{product.category}</span>
            {product.sku && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{product.sku}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-5 items-start">
          <ProductThumbnail
            src={product.imageUrl}
            alt={product.name}
            category={product.category}
            size="lg"
          />

          <div className="min-w-0">
            <h3
              id="product-modal-title"
              className="font-display text-lg font-bold text-slate-900 leading-snug"
            >
              {product.name}
            </h3>

            {product.variants && (
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {product.variants}
              </p>
            )}

            {product.notes && (
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {product.notes}
              </p>
            )}

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-slate-500">Stock Status</div>
                <div
                  className={`text-sm font-bold ${
                    isAvailable ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {isAvailable ? 'Available' : 'Stock out'}
                </div>
              </div>

              {typeof product.price === 'number' && (
                <div className="text-right">
                  <div className="text-[11px] text-slate-500">Unit Price</div>
                  <div className="text-base font-bold font-mono text-slate-900 tabular-nums">
                    {settings.currencySymbol}
                    {product.price.toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {toggleError && (
          <div className="mx-5 mb-3 p-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded">
            {toggleError}
          </div>
        )}

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isAdmin && (
              <>
                <button
                  type="button"
                  disabled={toggling}
                  onClick={() => void handleToggle()}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {toggling
                    ? 'Updating...'
                    : isAvailable
                    ? 'Mark Stock Out'
                    : 'Mark Available'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(product);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Item</span>
                </>
              )}
            </button>
            <a
              href={`tel:${settings.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call Store</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
