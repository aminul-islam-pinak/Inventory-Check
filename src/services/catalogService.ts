import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { DEFAULT_PRODUCTS, DEFAULT_STORE_SETTINGS } from '../data/defaultCatalog';
import { Product, StockStatus, StoreSettings } from '../types/catalog';

const PRODUCTS_PATH = 'products';
const SETTINGS_PATH = 'storeSettings';
const PUBLIC_SETTINGS_DOC_ID = 'public';

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `item-${Date.now()}`;
}

export function sanitizeCategory(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9 &\-/]/g, '')
    .slice(0, 60);
  return cleaned || 'GENERAL';
}

function formatFirestoreTimestamp(ts: unknown, fallback: string): string {
  if (ts instanceof Timestamp) {
    const date = ts.toDate();
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    const time = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${dd}-${mm}-${yyyy} ${time}`;
  }
  return fallback;
}

const ADMIN_INVITES_PATH = 'adminInvites';

export interface AdminInviteRecord {
  email: string;
  role: 'admin';
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const email = (
    user.email ||
    user.providerData?.find((p) => p.email)?.email ||
    ''
  ).toLowerCase();
  if (email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) return true;

  const adminPath = `admins/${user.uid}`;
  try {
    const uidSnap = await getDoc(doc(db, 'admins', user.uid));
    if (uidSnap.exists()) return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }

  if (email) {
    const invitePath = `${ADMIN_INVITES_PATH}/${email}`;
    try {
      const inviteSnap = await getDoc(doc(db, ADMIN_INVITES_PATH, email));
      return inviteSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, invitePath);
    }
  }

  return false;
}

export async function listAdminInvites(): Promise<AdminInviteRecord[]> {
  try {
    const q = query(
      collection(db, ADMIN_INVITES_PATH),
      where('role', '==', 'admin'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      email: String(d.data().email || d.id),
      role: 'admin',
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMIN_INVITES_PATH);
  }
}

export async function addAdminInvite(rawEmail: string): Promise<AdminInviteRecord> {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Store owner already has permanent admin access.');
  }
  const path = `${ADMIN_INVITES_PATH}/${email}`;
  try {
    await setDoc(doc(db, ADMIN_INVITES_PATH, email), {
      email,
      role: 'admin',
      createdAt: serverTimestamp(),
    });
    return { email, role: 'admin' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminInvite(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const path = `${ADMIN_INVITES_PATH}/${email}`;
  try {
    await deleteDoc(doc(db, ADMIN_INVITES_PATH, email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(
    collection(db, PRODUCTS_PATH),
    orderBy('updatedAt', 'desc'),
    limit(250)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          category: String(data.category || 'GENERAL'),
          sku: typeof data.sku === 'string' ? data.sku : undefined,
          variants: typeof data.variants === 'string' ? data.variants : undefined,
          price: typeof data.price === 'number' ? data.price : undefined,
          stock: data.stock === 'out_of_stock' ? 'out_of_stock' : 'available',
          tag:
            data.tag === 'offer' || data.tag === 'new' || data.tag === 'hot'
              ? data.tag
              : 'none',
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PRODUCTS_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeStoreSettings(
  onData: (settings: StoreSettings | null) => void,
  onError: (err: Error) => void
): () => void {
  const docRef = doc(db, SETTINGS_PATH, PUBLIC_SETTINGS_DOC_ID);
  const fullPath = `${SETTINGS_PATH}/${PUBLIC_SETTINGS_DOC_ID}`;

  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        storeName: String(data.storeName || DEFAULT_STORE_SETTINGS.storeName),
        tagline:
          typeof data.tagline === 'string'
            ? data.tagline
            : DEFAULT_STORE_SETTINGS.tagline,
        sheetTitle: String(data.sheetTitle || DEFAULT_STORE_SETTINGS.sheetTitle),
        phone:
          typeof data.phone === 'string'
            ? data.phone
            : DEFAULT_STORE_SETTINGS.phone,
        email:
          typeof data.email === 'string'
            ? data.email
            : DEFAULT_STORE_SETTINGS.email,
        hours:
          typeof data.hours === 'string'
            ? data.hours
            : DEFAULT_STORE_SETTINGS.hours,
        website: typeof data.website === 'string' ? data.website : '',
        address:
          typeof data.address === 'string'
            ? data.address
            : DEFAULT_STORE_SETTINGS.address,
        currencySymbol: String(
          data.currencySymbol || DEFAULT_STORE_SETTINGS.currencySymbol
        ),
        showPrices: Boolean(data.showPrices),
        showSku: data.showSku !== undefined ? Boolean(data.showSku) : true,
        updatedAt: formatFirestoreTimestamp(
          data.updatedAt,
          DEFAULT_STORE_SETTINGS.updatedAt
        ),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, fullPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function buildProductFields(product: Product, uid: string) {
  const payload: Record<string, unknown> = {
    name: product.name.trim().slice(0, 200),
    category: sanitizeCategory(product.category),
    stock: product.stock,
    tag: product.tag,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  if (product.sku && product.sku.trim()) {
    payload.sku = product.sku.trim().slice(0, 64);
  }
  if (product.variants && product.variants.trim()) {
    payload.variants = product.variants.trim().slice(0, 240);
  }
  if (typeof product.price === 'number' && Number.isFinite(product.price)) {
    payload.price = Math.min(10000000, Math.max(0, product.price));
  }
  if (product.imageUrl && product.imageUrl.trim()) {
    const img = product.imageUrl.trim();
    if (img.length <= 2000) {
      payload.imageUrl = img;
    }
  }
  if (product.notes && product.notes.trim()) {
    payload.notes = product.notes.trim().slice(0, 500);
  }
  return payload;
}

export async function createProductInCloud(product: Product): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');
  const id = sanitizeId(product.id);
  const path = `${PRODUCTS_PATH}/${id}`;
  const docRef = doc(db, PRODUCTS_PATH, id);
  try {
    await setDoc(docRef, {
      ...buildProductFields(product, uid),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductInCloud(product: Product): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');
  const id = sanitizeId(product.id);
  const path = `${PRODUCTS_PATH}/${id}`;
  const docRef = doc(db, PRODUCTS_PATH, id);
  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ...buildProductFields(product, uid),
        createdAt: serverTimestamp(),
      });
      return;
    }
    const existingData = existingSnap.data();
    await setDoc(docRef, {
      ...buildProductFields(product, uid),
      createdAt: existingData.createdAt || serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleStockInCloud(
  productId: string,
  nextStock: StockStatus
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');
  const id = sanitizeId(productId);
  const path = `${PRODUCTS_PATH}/${id}`;
  try {
    await updateDoc(doc(db, PRODUCTS_PATH, id), {
      stock: nextStock,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductInCloud(productId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');
  const id = sanitizeId(productId);
  const path = `${PRODUCTS_PATH}/${id}`;
  try {
    await deleteDoc(doc(db, PRODUCTS_PATH, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStoreSettingsInCloud(
  settings: StoreSettings
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');
  const path = `${SETTINGS_PATH}/${PUBLIC_SETTINGS_DOC_ID}`;
  const payload: Record<string, unknown> = {
    storeName: (settings.storeName.trim() || 'GadgetFiya').slice(0, 80),
    tagline: settings.tagline.trim().slice(0, 160),
    sheetTitle: (settings.sheetTitle.trim() || 'PRODUCT LIST').slice(0, 60),
    phone: settings.phone.trim().slice(0, 40),
    email: settings.email.trim().slice(0, 120),
    hours: settings.hours.trim().slice(0, 120),
    website: settings.website.trim().slice(0, 200),
    address: settings.address.trim().slice(0, 240),
    currencySymbol: (settings.currencySymbol.trim() || '৳').slice(0, 8),
    showPrices: Boolean(settings.showPrices),
    showSku: Boolean(settings.showSku),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  try {
    await setDoc(doc(db, SETTINGS_PATH, PUBLIC_SETTINGS_DOC_ID), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStarterCatalogInCloud(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');
  const batch = writeBatch(db);

  // Seed store settings sentinel + up to 10 featured starter products
  const settingsRef = doc(db, SETTINGS_PATH, PUBLIC_SETTINGS_DOC_ID);
  batch.set(settingsRef, {
    storeName: DEFAULT_STORE_SETTINGS.storeName,
    tagline: DEFAULT_STORE_SETTINGS.tagline,
    sheetTitle: DEFAULT_STORE_SETTINGS.sheetTitle,
    phone: DEFAULT_STORE_SETTINGS.phone,
    email: DEFAULT_STORE_SETTINGS.email,
    hours: DEFAULT_STORE_SETTINGS.hours,
    website: DEFAULT_STORE_SETTINGS.website,
    address: DEFAULT_STORE_SETTINGS.address,
    currencySymbol: DEFAULT_STORE_SETTINGS.currencySymbol,
    showPrices: DEFAULT_STORE_SETTINGS.showPrices,
    showSku: DEFAULT_STORE_SETTINGS.showSku,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  const starterItems = DEFAULT_PRODUCTS.slice(0, 10);
  starterItems.forEach((item) => {
    const id = sanitizeId(item.id);
    const ref = doc(db, PRODUCTS_PATH, id);
    batch.set(ref, {
      ...buildProductFields(item, uid),
      createdAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PRODUCTS_PATH);
  }
}

export async function importProductsToCloud(items: Product[]): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in required.');

  const chunkSize = 40;
  for (let i = 0; i < items.length; i += chunkSize) {
    const slice = items.slice(i, i + chunkSize);
    const existingSnaps = await Promise.all(
      slice.map((item) => getDoc(doc(db, PRODUCTS_PATH, sanitizeId(item.id))))
    );

    const batch = writeBatch(db);
    slice.forEach((item, idx) => {
      const id = sanitizeId(item.id);
      const ref = doc(db, PRODUCTS_PATH, id);
      const snap = existingSnaps[idx];
      const existingCreatedAt = snap.exists() ? snap.data().createdAt : null;
      batch.set(ref, {
        ...buildProductFields(item, uid),
        createdAt: existingCreatedAt || serverTimestamp(),
      });
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, PRODUCTS_PATH);
    }
  }
}
