export type Locale = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type AppTab = 'owner-dashboard' | 'quick-count' | 'comparison';

export type UserRole = 'owner' | 'counter';

export interface AppUser {
  id: string;
  name: string;
  role: UserRole;
  pin: string; // Password or PIN code
  isActive: boolean;
  createdAt: number;
}

export interface CategoryOption {
  id: string;
  nameAr: string;
  nameEn: string;
  isBuiltin?: boolean;
}

export interface CatalogEntry {
  barcode: string;
  gtin14?: string;
  nameAr: string;
  nameEn: string;
  category?: string;
  shelf?: string;
  source?: 'builtin' | 'imported' | 'learned';
}

export type ItemCatalog = Record<string, CatalogEntry>;

export interface CountedItem {
  id: string; // Unique row key (e.g., barcode or barcode::expiryDate)
  barcode: string;
  name: string;
  category: string; // Category ID (core or custom)
  shelf?: string; // Shelf number or name (e.g., "1", "الرف 1", "رف الألبان")
  expiryDate: string; // YYYY-MM-DD or '' when not applicable
  batchNumber?: string; // Extracted GS1 AI (10) batch/lot when present
  quantity: number;
  updatedAt: number;
  countedById: string;
  countedByName: string;
  userBreakdown: Record<string, number>;
}

export interface SystemItem {
  barcode: string;
  name: string;
  systemQty: number;
  shelf?: string;
}

export type UnknownItemMode = 'skip-name' | 'prompt-name';

export interface StocktakeSession {
  id: string;
  clientName: string;
  requireExpiryDate: boolean;
  unknownItemMode: UnknownItemMode;
  defaultCategory: string;
  createdAt: number;
  updatedAt: number;
  status: 'active' | 'archived';
  finishedAt: number | null;
  expiresAt: number | null;
  createdByName: string;
  items: CountedItem[];
  systemItems: SystemItem[];
  systemFileName: string;
}

export type VarianceStatus = 'matched' | 'surplus' | 'shortage' | 'unregistered';

export interface ComparisonRow {
  barcode: string;
  name: string;
  systemQty: number;
  actualQty: number;
  diff: number;
  status: VarianceStatus;
  countedByLabel: string;
  shelf?: string;
  category?: string;
  updatedAt?: number;
}

export type DuplicatePromptState =
  | {
      type: 'barcode';
      itemId: string;
      barcode: string;
      expiryDate: string;
      batchNumber?: string;
      existingItem: CountedItem;
      pendingQty: number;
      pendingName: string;
      pendingCategory?: string;
      pendingShelf?: string;
    }
  | {
      type: 'name';
      barcode: string;
      name: string;
      category: string;
      shelf?: string;
      expiryDate: string;
      batchNumber?: string;
      qty: number;
      existingItem: CountedItem;
    };
