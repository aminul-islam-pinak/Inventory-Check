export type ProductTag = 'none' | 'offer' | 'new' | 'hot';

export type StockStatus = 'available' | 'out_of_stock';

export interface Product {
  id: string;
  name: string;
  category: string;
  sku?: string;
  variants?: string;
  price?: number;
  stock: StockStatus;
  tag: ProductTag;
  imageUrl?: string;
  notes?: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  sheetTitle: string;
  phone: string;
  email: string;
  hours: string;
  website: string;
  address: string;
  currencySymbol: string;
  showPrices: boolean;
  showSku: boolean;
  updatedAt: string;
}

export type QuickNavFilter = 'all' | 'offer' | 'new' | 'hot';
