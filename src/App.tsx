import { useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './firebase';
import { DEFAULT_PRODUCTS, DEFAULT_STORE_SETTINGS } from './data/defaultCatalog';
import { Product, QuickNavFilter, StoreSettings } from './types/catalog';
import {
  checkIsAdmin,
  createProductInCloud,
  deleteProductInCloud,
  importProductsToCloud,
  saveStoreSettingsInCloud,
  seedStarterCatalogInCloud,
  subscribeProducts,
  subscribeStoreSettings,
  toggleStockInCloud,
  updateProductInCloud,
} from './services/catalogService';
import { TopBar } from './components/TopBar';
import { FilterToolbar } from './components/FilterToolbar';
import { CatalogSheet } from './components/CatalogSheet';
import { StoreContactCard } from './components/StoreContactCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CatalogManagerDrawer } from './components/CatalogManagerDrawer';

const TAG_PRIORITY: Record<Product['tag'], number> = {
  offer: 0,
  new: 1,
  hot: 2,
  none: 3,
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecking, setAdminChecking] = useState(false);

  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [cloudSettings, setCloudSettings] = useState<StoreSettings | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeNav, setActiveNav] = useState<QuickNavFilter>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [localPriceOverride, setLocalPriceOverride] = useState<boolean | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Auth listener + redirect result completion
  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      console.error('Redirect sign-in error:', err);
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdmin(false);
        setAdminChecking(false);
        return;
      }
      setAdminChecking(true);
      void checkIsAdmin(nextUser)
        .then((allowed) => setIsAdmin(allowed))
        .catch(() => setIsAdmin(false))
        .finally(() => setAdminChecking(false));
    });
    return unsub;
  }, []);

  // Firestore real-time catalog & public store settings listeners
  useEffect(() => {
    const unsubProducts = subscribeProducts(
      (items) => {
        setCloudProducts(items);
        setProductsLoaded(true);
      },
      (err) => {
        console.error('Products stream failed:', err);
        setProductsLoaded(true);
      }
    );

    const unsubSettings = subscribeStoreSettings(
      (next) => {
        setCloudSettings(next);
        setSettingsLoaded(true);
      },
      (err) => {
        console.error('Store settings stream failed:', err);
        setSettingsLoaded(true);
      }
    );

    return () => {
      unsubProducts();
      unsubSettings();
    };
  }, []);

  const hasCloudCatalog = cloudProducts.length > 0 || cloudSettings !== null;
  const products = hasCloudCatalog ? cloudProducts : DEFAULT_PRODUCTS;
  const baseSettings = cloudSettings || DEFAULT_STORE_SETTINGS;

  const settings: StoreSettings = useMemo(
    () => ({
      ...baseSettings,
      showPrices:
        localPriceOverride !== null ? localPriceOverride : baseSettings.showPrices,
    }),
    [baseSettings, localPriceOverride]
  );

  useEffect(() => {
    document.title = `${settings.sheetTitle} — ${settings.storeName}`;
  }, [settings.sheetTitle, settings.storeName]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category.trim()) set.add(p.category.trim().toUpperCase());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return [...products]
      .sort((a, b) => {
        const pDiff = TAG_PRIORITY[a.tag] - TAG_PRIORITY[b.tag];
        if (pDiff !== 0) return pDiff;
        return a.name.localeCompare(b.name);
      })
      .filter((p) => {
        if (selectedCategory && p.category.toUpperCase() !== selectedCategory) {
          return false;
        }
        if (activeNav === 'offer' && p.tag !== 'offer') return false;
        if (activeNav === 'new' && p.tag !== 'new') return false;
        if (activeNav === 'hot' && p.tag !== 'hot') return false;
        if (onlyAvailable && p.stock !== 'available') return false;

        if (!q) return true;
        const haystack = [
          p.name,
          p.category,
          p.sku || '',
          p.variants || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
  }, [products, searchQuery, selectedCategory, activeNav, onlyAvailable]);

  const availableCount = useMemo(
    () => products.filter((p) => p.stock === 'available').length,
    [products]
  );

  const handleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignInRedirect = async () => {
    await signInWithRedirect(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleToggleStock = async (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target || !isAdmin || !hasCloudCatalog) return;
    const nextStock = target.stock === 'available' ? 'out_of_stock' : 'available';
    await toggleStockInCloud(id, nextStock);
    setSelectedProduct((prev) =>
      prev && prev.id === id ? { ...prev, stock: nextStock } : prev
    );
  };

  const handleSaveProduct = async (product: Product, isNew: boolean) => {
    if (isNew) {
      await createProductInCloud(product);
    } else {
      await updateProductInCloud(product);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!isAdmin || !hasCloudCatalog) return;
    await deleteProductInCloud(id);
  };

  const handleUpdateSettings = async (next: StoreSettings) => {
    await saveStoreSettingsInCloud(next);
    setLocalPriceOverride(null);
  };

  const handleImportProducts = async (items: Product[]) => {
    await importProductsToCloud(items);
    setSelectedCategory('');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setActiveNav('all');
    setOnlyAvailable(false);
  };

  const isBooting = !productsLoaded || !settingsLoaded;

  return (
    <div className="min-h-screen bg-[#eef1f5] text-slate-900 print:bg-white">
      <TopBar
        storeName={settings.storeName}
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          if (nav === 'all') {
            setSelectedCategory('');
          }
        }}
        onOpenManager={() => {
          setEditingProduct(null);
          setManagerOpen(true);
        }}
        onPrint={() => window.print()}
      />

      <main>
        <FilterToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onlyAvailable={onlyAvailable}
          onToggleAvailable={() => setOnlyAvailable((v) => !v)}
          showPrices={settings.showPrices}
          onTogglePrices={() =>
            setLocalPriceOverride((prev) =>
              prev !== null ? !prev : !baseSettings.showPrices
            )
          }
        />

        {isBooting ? (
          <div className="w-full max-w-[210mm] mx-auto px-2.5 sm:px-0 pb-6">
            <div className="bg-white shadow-[0_2px_14px_rgba(15,23,42,0.08)] min-h-[420px] flex items-center justify-center text-sm text-slate-500">
              Loading product catalog...
            </div>
          </div>
        ) : (
          <CatalogSheet
            products={filteredProducts}
            totalCount={products.length}
            settings={settings}
            selectedCategory={selectedCategory}
            onSelectProduct={(product) => setSelectedProduct(product)}
            onResetFilters={handleResetFilters}
          />
        )}
      </main>

      <StoreContactCard
        settings={settings}
        availableCount={availableCount}
        totalCount={products.length}
      />

      <ProductDetailModal
        product={selectedProduct}
        settings={settings}
        isAdmin={isAdmin && hasCloudCatalog}
        onClose={() => setSelectedProduct(null)}
        onEdit={(product) => {
          setEditingProduct(product);
          setManagerOpen(true);
        }}
        onToggleStock={handleToggleStock}
      />

      <CatalogManagerDrawer
        isOpen={managerOpen}
        onClose={() => {
          setManagerOpen(false);
          setEditingProduct(null);
        }}
        user={user}
        authReady={authReady}
        isAdmin={isAdmin}
        isOwner={
          Boolean(user?.emailVerified) &&
          (
            user?.email ||
            user?.providerData?.find((p) => p.email)?.email ||
            ''
          ).toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
        }
        adminChecking={adminChecking}
        onSignIn={handleSignIn}
        onSignInRedirect={handleSignInRedirect}
        onSignOut={handleSignOut}
        hasCloudCatalog={hasCloudCatalog}
        onSeedStarterCatalog={seedStarterCatalogInCloud}
        products={products}
        categories={categories}
        settings={settings}
        editingProduct={editingProduct}
        onClearEditing={() => setEditingProduct(null)}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
        onToggleStock={handleToggleStock}
        onUpdateSettings={handleUpdateSettings}
        onImportProducts={handleImportProducts}
      />
    </div>
  );
}
