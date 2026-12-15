import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  Plus,
  Trash2,
  Pencil,
  Download,
  Upload,
  Check,
  LogIn,
  LogOut,
  ShieldCheck,
  Database,
} from 'lucide-react';
import { Product, ProductTag, StockStatus, StoreSettings } from '../types/catalog';
import { STUDIO_IMAGES } from '../data/defaultCatalog';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import {
  addAdminInvite,
  AdminInviteRecord,
  listAdminInvites,
  removeAdminInvite,
  sanitizeCategory,
} from '../services/catalogService';
import { ProductThumbnail } from './ProductThumbnail';

interface CatalogManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  adminChecking: boolean;
  onSignIn: () => Promise<void>;
  onSignInRedirect: () => Promise<void>;
  onSignOut: () => Promise<void>;
  hasCloudCatalog: boolean;
  onSeedStarterCatalog: () => Promise<void>;
  products: Product[];
  categories: string[];
  settings: StoreSettings;
  editingProduct: Product | null;
  onClearEditing: () => void;
  onSaveProduct: (product: Product, isNew: boolean) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onToggleStock: (id: string) => Promise<void>;
  onUpdateSettings: (next: StoreSettings) => Promise<void>;
  onImportProducts: (items: Product[]) => Promise<void>;
}

type ManagerTab = 'products' | 'store' | 'import' | 'admins';

const STUDIO_PRESET_OPTIONS = [
  { label: 'No photo (Icon)', value: '' },
  { label: 'TWS Earbuds', value: STUDIO_IMAGES.earbuds },
  { label: 'Smart Watch', value: STUDIO_IMAGES.watch },
  { label: 'Wireless Speaker', value: STUDIO_IMAGES.speaker },
  { label: 'Power Bank', value: STUDIO_IMAGES.powerBank },
  { label: 'Lavalier Mic', value: STUDIO_IMAGES.microphone },
  { label: 'Studio Headset', value: STUDIO_IMAGES.headset },
];

export const CatalogManagerDrawer: React.FC<CatalogManagerDrawerProps> = ({
  isOpen,
  onClose,
  user,
  authReady,
  isAdmin,
  isOwner,
  adminChecking,
  onSignIn,
  onSignInRedirect,
  onSignOut,
  hasCloudCatalog,
  onSeedStarterCatalog,
  products,
  categories,
  settings,
  editingProduct,
  onClearEditing,
  onSaveProduct,
  onDeleteProduct,
  onToggleStock,
  onUpdateSettings,
  onImportProducts,
}) => {
  const [activeTab, setActiveTab] = useState<ManagerTab>('products');
  const [filterText, setFilterText] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('TWS EARBUDS');
  const [formSku, setFormSku] = useState('');
  const [formVariants, setFormVariants] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState<StockStatus>('available');
  const [formTag, setFormTag] = useState<ProductTag>('none');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const [storeDraft, setStoreDraft] = useState<StoreSettings>(settings);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [actionError, setActionError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [csvCopied, setCsvCopied] = useState(false);
  const [adminInvites, setAdminInvites] = useState<AdminInviteRecord[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [adminsLoading, setAdminsLoading] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setStoreDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (!isOpen || !isOwner || activeTab !== 'admins') return;
    setAdminsLoading(true);
    void listAdminInvites()
      .then((list) => setAdminInvites(list))
      .catch((err) => {
        setActionError(
          err instanceof Error ? err.message : 'Failed to load admin list.'
        );
      })
      .finally(() => setAdminsLoading(false));
  }, [isOpen, isOwner, activeTab]);

  useEffect(() => {
    if (editingProduct) {
      setActiveTab('products');
      setShowForm(true);
      setFormId(editingProduct.id);
      setFormName(editingProduct.name);
      setFormCategory(editingProduct.category);
      setFormSku(editingProduct.sku || '');
      setFormVariants(editingProduct.variants || '');
      setFormPrice(
        typeof editingProduct.price === 'number' ? String(editingProduct.price) : ''
      );
      setFormStock(editingProduct.stock);
      setFormTag(editingProduct.tag);
      setFormImageUrl(editingProduct.imageUrl || '');
      setFormNotes(editingProduct.notes || '');
    }
  }, [editingProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const startNewProduct = () => {
    onClearEditing();
    setActionError('');
    setFormId('');
    setFormName('');
    setFormCategory(categories[0] || 'TWS EARBUDS');
    setFormSku('');
    setFormVariants('');
    setFormPrice('');
    setFormStock('available');
    setFormTag('new');
    setFormImageUrl('');
    setFormNotes('');
    setShowForm(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCategory.trim()) return;
    setActionError('');
    setBusyAction(true);

    try {
      const parsedPrice = formPrice.trim() ? Number(formPrice.trim()) : undefined;
      const isNew = !formId;
      const product: Product = {
        id: formId || `gf-${Date.now()}`,
        name: formName.trim().slice(0, 200),
        category: sanitizeCategory(formCategory),
        sku: formSku.trim() ? formSku.trim().slice(0, 64) : undefined,
        variants: formVariants.trim() ? formVariants.trim().slice(0, 240) : undefined,
        price:
          typeof parsedPrice === 'number' && Number.isFinite(parsedPrice)
            ? parsedPrice
            : undefined,
        stock: formStock,
        tag: formTag,
        imageUrl: formImageUrl.trim() ? formImageUrl.trim().slice(0, 2000) : undefined,
        notes: formNotes.trim() ? formNotes.trim().slice(0, 500) : undefined,
      };

      await onSaveProduct(product, isNew);
      setShowForm(false);
      onClearEditing();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save product to cloud.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setBusyAction(true);
    try {
      await onUpdateSettings(storeDraft);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save store settings.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleSeedStarter = async () => {
    setActionError('');
    setBusyAction(true);
    try {
      await onSeedStarterCatalog();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to initialize cloud catalog.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setShowRedirectFallback(false);
    setAuthBusy(true);
    try {
      await onSignIn();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const message = err instanceof Error ? err.message : String(err);

      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        setAuthError(
          'Browser blocked the Google sign-in popup. Allow popups for this site or use Redirect Sign-In below.'
        );
        setShowRedirectFallback(true);
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before completing. Please try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${window.location.hostname}" is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Google Sign-In is not enabled in Firebase Console → Authentication → Sign-in method.'
        );
      } else {
        setAuthError(message || 'Google sign-in failed. Please try again.');
        setShowRedirectFallback(true);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await onSignInRedirect();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Redirect sign-in failed.'
      );
      setAuthBusy(false);
    }
  };

  const handleDeleteClick = async (id: string) => {
    setActionError('');
    setBusyAction(true);
    try {
      await onDeleteProduct(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete product.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleStockClick = async (id: string) => {
    setActionError('');
    setBusyAction(true);
    try {
      await onToggleStock(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update stock status.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const buildCsvString = () => {
    const headers = [
      'id',
      'name',
      'category',
      'sku',
      'variants',
      'price',
      'stock',
      'tag',
      'imageUrl',
      'notes',
    ];
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = products.map((p) =>
      [
        p.id,
        p.name,
        p.category,
        p.sku || '',
        p.variants || '',
        typeof p.price === 'number' ? String(p.price) : '',
        p.stock,
        p.tag,
        p.imageUrl || '',
        p.notes || '',
      ]
        .map(escape)
        .join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  };

  const handleExportCsv = () => {
    const csv = '\uFEFF' + buildCsvString();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${settings.storeName.toLowerCase().replace(/\s+/g, '-')}-catalog.csv`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyCsv = () => {
    navigator.clipboard?.writeText(buildCsvString()).then(() => {
      setCsvCopied(true);
      setTimeout(() => setCsvCopied(false), 2000);
    });
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    setImportSuccess('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = String(reader.result || '').replace(/^\uFEFF/, '');
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        if (lines.length < 2) {
          setImportError('CSV file must include a header row and at least one product.');
          return;
        }
        const parseLine = (line: string) => {
          const out: string[] = [];
          let cur = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i += 1) {
            const ch = line[i];
            if (ch === '"' && line[i + 1] === '"') {
              cur += '"';
              i += 1;
            } else if (ch === '"') {
              inQuotes = !inQuotes;
            } else if (ch === ',' && !inQuotes) {
              out.push(cur);
              cur = '';
            } else {
              cur += ch;
            }
          }
          out.push(cur);
          return out.map((c) => c.trim());
        };

        const header = parseLine(lines[0]).map((h) => h.toLowerCase().trim());
        const findCol = (aliases: string[]) =>
          header.findIndex((h) => aliases.includes(h));

        const idIdx = findCol(['id']);
        const nameIdx = findCol(['name', 'product name', 'title', 'product']);
        const catIdx = findCol(['category', 'cat']);
        if (nameIdx === -1) {
          setImportError('CSV header must include a "name" (or "Product Name") column.');
          return;
        }
        const skuIdx = findCol(['sku', 'code']);
        const varIdx = findCol(['variants', 'variant', 'specs']);
        const priceIdx = findCol(['price', 'unit price']);
        const stockIdx = findCol(['stock', 'status', 'availability']);
        const tagIdx = findCol(['tag', 'badge', 'label']);
        const imgIdx = findCol(['imageurl', 'image', 'photo']);
        const notesIdx = findCol(['notes', 'description']);

        const parsed: Product[] = lines.slice(1).map((line, i) => {
          const cols = parseLine(line);
          const rawStock = (stockIdx >= 0 ? cols[stockIdx] || '' : '').toLowerCase();
          const rawTag = (tagIdx >= 0 ? cols[tagIdx] || '' : '').toLowerCase();
          const cleanPriceStr =
            priceIdx >= 0 ? (cols[priceIdx] || '').replace(/[^0-9.]/g, '') : '';
          const rawPrice = cleanPriceStr ? Number(cleanPriceStr) : NaN;
          const rawId = idIdx >= 0 && cols[idIdx] ? cols[idIdx] : '';

          return {
            id: rawId || `imp-${Date.now()}-${i}`,
            name: (cols[nameIdx] || `Product ${i + 1}`).slice(0, 200),
            category: sanitizeCategory(
              catIdx >= 0 && cols[catIdx] ? cols[catIdx] : 'GENERAL'
            ),
            sku: skuIdx >= 0 && cols[skuIdx] ? cols[skuIdx].slice(0, 64) : undefined,
            variants:
              varIdx >= 0 && cols[varIdx] ? cols[varIdx].slice(0, 240) : undefined,
            price:
              Number.isFinite(rawPrice) && rawPrice >= 0
                ? Math.min(10000000, rawPrice)
                : undefined,
            stock:
              rawStock.includes('out') || rawStock === '0' || rawStock === 'no'
                ? 'out_of_stock'
                : 'available',
            tag:
              rawTag.includes('offer')
                ? 'offer'
                : rawTag.includes('new')
                ? 'new'
                : rawTag.includes('hot')
                ? 'hot'
                : 'none',
            imageUrl:
              imgIdx >= 0 && cols[imgIdx] && cols[imgIdx].length <= 2000
                ? cols[imgIdx]
                : undefined,
            notes:
              notesIdx >= 0 && cols[notesIdx]
                ? cols[notesIdx].slice(0, 500)
                : undefined,
          };
        });

        setBusyAction(true);
        await onImportProducts(parsed);
        setImportSuccess(`Imported ${parsed.length} products to cloud.`);
        setActiveTab('products');
      } catch (err) {
        setImportError(
          err instanceof Error
            ? err.message
            : 'Could not import CSV file to cloud.'
        );
      } finally {
        setBusyAction(false);
      }
    };
    reader.readAsText(file);
  };

  const filteredList = products.filter((p) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q))
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px] print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Manage Catalog"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Admin Backend Panel
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {hasCloudCatalog
                ? `${products.length} products synced with cloud database`
                : 'Preview catalog · Sign in to publish live backend updates'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close catalog manager"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate */}
        {!authReady || adminChecking ? (
          <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
            Verifying admin session...
          </div>
        ) : !user ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-sm w-full border border-slate-200 rounded-lg p-6 text-center space-y-4">
              <div className="w-11 h-11 rounded-lg bg-slate-900 text-white flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Admin Sign-In Required
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Sign in with your Google account ({BOOTSTRAPPED_ADMIN_EMAIL}) to add, update, delete products, and manage live stock in the cloud database.
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>

              {authError && (
                <div className="p-2.5 text-xs text-left font-medium text-red-700 bg-red-50 border border-red-200 rounded-md leading-relaxed">
                  {authError}
                </div>
              )}

              {showRedirectFallback && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleRedirectSignIn()}
                  className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 disabled:opacity-60 cursor-pointer"
                >
                  Continue with Page Redirect Sign-In
                </button>
              )}
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-sm w-full border border-red-200 bg-red-50/50 rounded-lg p-6 text-center space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Admin Access Required
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Signed in as <span className="font-semibold text-slate-900">{user.email}</span>, which does not have store admin permission. Ask the store owner ({BOOTSTRAPPED_ADMIN_EMAIL}) to add your email in Manage Catalog → Admins, or switch account.
              </p>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Account</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Segmented Tabs */}
            <div className="px-5 pt-3 pb-2 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(
                  [
                    { id: 'products', label: 'Products' },
                    { id: 'store', label: 'Store Info' },
                    { id: 'import', label: 'Import / Export' },
                    ...(isOwner ? [{ id: 'admins' as const, label: 'Admins' }] : []),
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTab === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span
                title={user.email || ''}
                className="hidden sm:inline-block text-[11px] text-slate-500 truncate max-w-[130px] shrink-0"
              >
                {user.email}
              </span>
            </div>

            {actionError && (
              <div className="mx-5 mt-3 p-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md">
                {actionError}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {!hasCloudCatalog && (
                <div className="mb-4 p-4 border border-blue-200 bg-blue-50/70 rounded-lg space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Database className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>Initialize Your Cloud Catalog</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Your cloud database is currently empty (the page is showing sample items). Publish 10 starter products and your GadgetFiya store settings to Firestore now, or add products manually below.
                  </p>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleSeedStarter()}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                  >
                    {busyAction
                      ? 'Publishing...'
                      : 'Publish Starter Catalog to Cloud (10 Items)'}
                  </button>
                </div>
              )}

              {activeTab === 'products' && (
                <div className="space-y-4">
                  {showForm ? (
                    <form
                      onSubmit={(e) => void handleProductSubmit(e)}
                      className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {formId ? 'Edit Product' : 'Add New Product'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setShowForm(false);
                            onClearEditing();
                          }}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={200}
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder="e.g. ACEFAST W1 ANC True Wireless Earbuds"
                          className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Category *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={60}
                            list="category-suggestions"
                            value={formCategory}
                            onChange={(e) => setFormCategory(e.target.value)}
                            placeholder="e.g. TWS EARBUDS"
                            className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm uppercase focus:outline-none focus:border-blue-600"
                          />
                          <datalist id="category-suggestions">
                            {categories.map((c) => (
                              <option key={c} value={c} />
                            ))}
                          </datalist>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            SKU / Code
                          </label>
                          <input
                            type="text"
                            maxLength={64}
                            value={formSku}
                            onChange={(e) => setFormSku(e.target.value)}
                            placeholder="e.g. AF-W1-TWS"
                            className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Variants / Specs
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={formVariants}
                          onChange={(e) => setFormVariants(e.target.value)}
                          placeholder="e.g. Black / White · Type-C Fast Charge"
                          className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Price ({settings.currencySymbol})
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="10000000"
                            step="any"
                            value={formPrice}
                            onChange={(e) => setFormPrice(e.target.value)}
                            placeholder="2950"
                            className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-600"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Stock
                          </label>
                          <select
                            value={formStock}
                            onChange={(e) => setFormStock(e.target.value as StockStatus)}
                            className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                          >
                            <option value="available">Available</option>
                            <option value="out_of_stock">Stock out</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Highlight Tag
                          </label>
                          <select
                            value={formTag}
                            onChange={(e) => setFormTag(e.target.value as ProductTag)}
                            className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                          >
                            <option value="none">Standard</option>
                            <option value="offer">OFFER</option>
                            <option value="new">NEW ARRIVAL</option>
                            <option value="hot">HOT SALE</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Preset Studio Photo
                          </label>
                          <select
                            value={
                              STUDIO_PRESET_OPTIONS.some((o) => o.value === formImageUrl)
                                ? formImageUrl
                                : ''
                            }
                            onChange={(e) => setFormImageUrl(e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-2 text-sm focus:outline-none focus:border-blue-600"
                          >
                            {STUDIO_PRESET_OPTIONS.map((opt) => (
                              <option key={opt.label} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Or Image URL / Path
                          </label>
                          <input
                            type="text"
                            maxLength={2000}
                            value={formImageUrl}
                            onChange={(e) => setFormImageUrl(e.target.value)}
                            placeholder="https://... or /src/assets/..."
                            className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Product Notes
                        </label>
                        <input
                          type="text"
                          maxLength={500}
                          value={formNotes}
                          onChange={(e) => setFormNotes(e.target.value)}
                          placeholder="Short spec summary shown in product preview"
                          className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={busyAction}
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                        >
                          {busyAction
                            ? 'Saving...'
                            : formId
                            ? 'Save Changes'
                            : 'Add to Cloud Catalog'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="search"
                        value={filterText}
                        onChange={(e) => setFilterText(e.target.value)}
                        placeholder="Filter catalog items..."
                        className="flex-1 bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={startNewProduct}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Product</span>
                      </button>
                    </div>
                  )}

                  {/* Product List in Manager */}
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                    {filteredList.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        No matching items.
                      </div>
                    ) : (
                      filteredList.map((item) => {
                        const avail = item.stock === 'available';
                        return (
                          <div
                            key={item.id}
                            className="p-3 bg-white flex items-center justify-between gap-3 hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <ProductThumbnail
                                src={item.imageUrl}
                                alt={item.name}
                                category={item.category}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                                  <span>{item.category}</span>
                                  {item.tag !== 'none' && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="uppercase font-semibold text-slate-700">
                                        {item.tag}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!hasCloudCatalog || busyAction}
                                title={
                                  hasCloudCatalog
                                    ? 'Toggle stock'
                                    : 'Publish starter catalog first to toggle stock'
                                }
                                onClick={() => void handleToggleStockClick(item.id)}
                                className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer disabled:opacity-50 ${
                                  avail
                                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                                    : 'text-red-700 bg-red-50 border-red-200 hover:bg-red-100'
                                }`}
                              >
                                {avail ? 'Available' : 'Stock out'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionError('');
                                  setFormId(item.id);
                                  setFormName(item.name);
                                  setFormCategory(item.category);
                                  setFormSku(item.sku || '');
                                  setFormVariants(item.variants || '');
                                  setFormPrice(
                                    typeof item.price === 'number'
                                      ? String(item.price)
                                      : ''
                                  );
                                  setFormStock(item.stock);
                                  setFormTag(item.tag);
                                  setFormImageUrl(item.imageUrl || '');
                                  setFormNotes(item.notes || '');
                                  setShowForm(true);
                                }}
                                aria-label={`Edit ${item.name}`}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!hasCloudCatalog || busyAction}
                                onClick={() => void handleDeleteClick(item.id)}
                                aria-label={`Delete ${item.name}`}
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer disabled:opacity-40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'store' && (
                <form onSubmit={(e) => void handleSaveStore(e)} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Store Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={storeDraft.storeName}
                      onChange={(e) =>
                        setStoreDraft({ ...storeDraft, storeName: e.target.value })
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Store Tagline
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={storeDraft.tagline}
                      onChange={(e) =>
                        setStoreDraft({ ...storeDraft, tagline: e.target.value })
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Sheet Heading
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={storeDraft.sheetTitle}
                        onChange={(e) =>
                          setStoreDraft({ ...storeDraft, sheetTitle: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm uppercase focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Currency Symbol
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={8}
                        value={storeDraft.currencySymbol}
                        onChange={(e) =>
                          setStoreDraft({
                            ...storeDraft,
                            currencySymbol: e.target.value,
                          })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={storeDraft.phone}
                        onChange={(e) =>
                          setStoreDraft({ ...storeDraft, phone: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        maxLength={120}
                        value={storeDraft.email}
                        onChange={(e) =>
                          setStoreDraft({ ...storeDraft, email: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Opening Hours
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={storeDraft.hours}
                        onChange={(e) =>
                          setStoreDraft({ ...storeDraft, hours: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Website URL (optional)
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={storeDraft.website}
                        onChange={(e) =>
                          setStoreDraft({ ...storeDraft, website: e.target.value })
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Store Address
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={storeDraft.address}
                      onChange={(e) =>
                        setStoreDraft({ ...storeDraft, address: e.target.value })
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storeDraft.showPrices}
                        onChange={(e) =>
                          setStoreDraft({
                            ...storeDraft,
                            showPrices: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>Show unit price column by default</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={storeDraft.showSku}
                        onChange={(e) =>
                          setStoreDraft({
                            ...storeDraft,
                            showSku: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>Show SKU codes beneath product titles</span>
                    </label>
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    {savedNotice && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                        Saved to Cloud
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={busyAction}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                    >
                      {busyAction ? 'Saving...' : 'Save Store Settings'}
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'import' && (
                <div className="space-y-5">
                  <div className="p-4 border border-slate-200 rounded-lg space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Export Catalog CSV
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Download your live catalog as a spreadsheet-ready CSV file for backup or bulk editing in Excel or Google Sheets.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download CSV ({products.length} items)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        {csvCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span>CSV Copied</span>
                          </>
                        ) : (
                          <span>Copy CSV Text</span>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 border border-slate-200 rounded-lg space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Import Products to Cloud (CSV)
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Upload a CSV with columns:{' '}
                      <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">
                        name, category, sku, variants, price, stock, tag, imageUrl, notes
                      </code>
                      . Imported items will be written directly to Firestore.
                    </p>
                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleImportCsv}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => csvInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{busyAction ? 'Importing...' : 'Upload CSV File'}</span>
                    </button>
                    {importError && (
                      <p className="text-xs font-medium text-red-700">{importError}</p>
                    )}
                    {importSuccess && (
                      <p className="text-xs font-medium text-emerald-700">{importSuccess}</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'admins' && isOwner && (
                <div className="space-y-5">
                  <div className="p-4 border border-slate-200 rounded-lg space-y-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Grant Admin Access
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        Add another Google email address so they can sign in and add, update, delete products, or manage stock.
                      </p>
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setActionError('');
                        setBusyAction(true);
                        try {
                          const created = await addAdminInvite(inviteEmail);
                          setAdminInvites((prev) =>
                            prev.some((a) => a.email === created.email)
                              ? prev
                              : [...prev, created]
                          );
                          setInviteEmail('');
                        } catch (err) {
                          setActionError(
                            err instanceof Error
                              ? err.message
                              : 'Failed to add admin email.'
                          );
                        } finally {
                          setBusyAction(false);
                        }
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="staff@gmail.com"
                        className="flex-1 bg-white border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {busyAction ? 'Adding...' : 'Add Admin'}
                      </button>
                    </form>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-200">
                    <div className="p-3 bg-slate-50 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {BOOTSTRAPPED_ADMIN_EMAIL}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Store Owner · Permanent
                        </div>
                      </div>
                    </div>

                    {adminsLoading ? (
                      <div className="p-4 text-xs text-slate-500">
                        Loading invited admins...
                      </div>
                    ) : adminInvites.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500">
                        No additional staff admins added yet.
                      </div>
                    ) : (
                      adminInvites.map((adm) => (
                        <div
                          key={adm.email}
                          className="p-3 bg-white flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {adm.email}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Store Admin
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={async () => {
                              setActionError('');
                              setBusyAction(true);
                              try {
                                await removeAdminInvite(adm.email);
                                setAdminInvites((prev) =>
                                  prev.filter((a) => a.email !== adm.email)
                                );
                              } catch (err) {
                                setActionError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to remove admin.'
                                );
                              } finally {
                                setBusyAction(false);
                              }
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
