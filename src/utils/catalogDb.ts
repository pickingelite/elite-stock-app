import {
  CORE_CATEGORIES,
  formatCategoryLabel,
  normalizeImportedCategory,
} from '../data/categories';
import { PRELOADED_PHARMA_CATALOG } from '../data/preloadedCatalog';
import {
  CatalogEntry,
  CategoryOption,
  ItemCatalog,
  Locale,
} from '../types/stocktaking';
import {
  downloadExcelWorkbook,
  normalizeHeaderCell,
  parseSpreadsheetFile,
  unwrapCellText,
} from './excelHelper';
import { normalizeGtinToBarcode } from './gs1';

const DB_NAME = 'elite_stocktaking_catalog_db';
const DB_VERSION = 2;
const STORE_NAME = 'catalog_entries';
const LEGACY_CATALOG_KEY = 'elite_stocktaking_catalog_v1';
const FALLBACK_CATALOG_KEY = 'elite_stocktaking_catalog_v2';
const IDB_CHUNK_SIZE = 2500;

function openCatalogDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const tx = req.transaction;
      let store: IDBObjectStore;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        store = db.createObjectStore(STORE_NAME, { keyPath: 'barcode' });
      } else if (tx) {
        store = tx.objectStore(STORE_NAME);
      } else {
        return;
      }
      if (!store.indexNames.contains('by_gtin14')) {
        store.createIndex('by_gtin14', 'gtin14', { unique: false });
      }
      if (!store.indexNames.contains('by_source')) {
        store.createIndex('by_source', 'source', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function buildBuiltinCatalogMap(): ItemCatalog {
  const map: ItemCatalog = {};
  for (const item of PRELOADED_PHARMA_CATALOG) {
    map[item.barcode] = { ...item };
  }
  return map;
}

function parseLegacyCatalogValue(barcode: string, value: unknown): CatalogEntry | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
    return {
      barcode,
      nameAr: hasArabic ? trimmed : '',
      nameEn: hasArabic ? '' : trimmed,
      source: 'learned',
    };
  }
  if (typeof value === 'object' && value !== null) {
    const obj = value as Partial<CatalogEntry>;
    const nameAr = typeof obj.nameAr === 'string' ? obj.nameAr.trim() : '';
    const nameEn = typeof obj.nameEn === 'string' ? obj.nameEn.trim() : '';
    if (!nameAr && !nameEn) return null;
    const shelf =
      typeof obj.shelf === 'string' && obj.shelf.trim()
        ? obj.shelf.trim().slice(0, 80)
        : undefined;
    return {
      barcode,
      gtin14: typeof obj.gtin14 === 'string' ? obj.gtin14 : undefined,
      nameAr,
      nameEn,
      category: typeof obj.category === 'string' ? obj.category : undefined,
      ...(shelf ? { shelf } : {}),
      source:
        obj.source === 'imported' || obj.source === 'builtin' ? obj.source : 'learned',
    };
  }
  return null;
}

export function getInitialBuiltinCatalog(): ItemCatalog {
  const merged = buildBuiltinCatalogMap();
  try {
    const legacyRaw = localStorage.getItem(LEGACY_CATALOG_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [key, val] of Object.entries(parsed)) {
          const entry = parseLegacyCatalogValue(key, val);
          if (entry) {
            merged[entry.barcode] = entry;
          }
        }
      }
    }
    const fallbackRaw = localStorage.getItem(FALLBACK_CATALOG_KEY);
    if (fallbackRaw) {
      const parsed = JSON.parse(fallbackRaw);
      if (Array.isArray(parsed)) {
        for (const rawEntry of parsed) {
          if (rawEntry && typeof rawEntry.barcode === 'string') {
            const entry = parseLegacyCatalogValue(rawEntry.barcode, rawEntry);
            if (entry) merged[entry.barcode] = entry;
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return merged;
}

export async function loadPersistentCatalog(): Promise<ItemCatalog> {
  const merged = getInitialBuiltinCatalog();
  try {
    const db = await openCatalogDb();
    const storedEntries = await new Promise<CatalogEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CatalogEntry[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    for (let i = 0; i < storedEntries.length; i += 1) {
      const rawEntry = storedEntries[i];
      if (rawEntry && typeof rawEntry.barcode === 'string') {
        const entry = parseLegacyCatalogValue(rawEntry.barcode, rawEntry);
        if (entry) {
          merged[entry.barcode] = entry;
        }
      }
    }
  } catch {
    // IndexedDB unavailable; initial builtin + localStorage fallback already loaded
  }
  return merged;
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

export async function upsertCatalogEntries(
  entries: CatalogEntry[],
  onProgress?: (savedCount: number, totalCount: number) => void
): Promise<void> {
  if (entries.length === 0) return;

  try {
    const db = await openCatalogDb();
    for (let start = 0; start < entries.length; start += IDB_CHUNK_SIZE) {
      const slice = entries.slice(start, start + IDB_CHUNK_SIZE);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (let i = 0; i < slice.length; i += 1) {
          store.put(slice[i]);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      onProgress?.(Math.min(start + slice.length, entries.length), entries.length);
      if (start + IDB_CHUNK_SIZE < entries.length) {
        await yieldToMainThread();
      }
    }
    db.close();
  } catch {
    // Fallback to localStorage only for modest catalogs if IndexedDB fails
    try {
      const existingRaw = localStorage.getItem(FALLBACK_CATALOG_KEY);
      const existing: CatalogEntry[] = existingRaw ? JSON.parse(existingRaw) : [];
      const map = new Map<string, CatalogEntry>(existing.map((e) => [e.barcode, e]));
      for (const entry of entries) {
        map.set(entry.barcode, entry);
      }
      localStorage.setItem(FALLBACK_CATALOG_KEY, JSON.stringify(Array.from(map.values())));
    } catch {
      // Ignore quota exceeded
    }
  }
}

export async function clearImportedCatalogEntries(): Promise<ItemCatalog> {
  try {
    const db = await openCatalogDb();
    const kept = await new Promise<CatalogEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.getAll();
      getReq.onsuccess = () => {
        const rows = (getReq.result as CatalogEntry[]) || [];
        const remaining: CatalogEntry[] = [];
        for (let i = 0; i < rows.length; i += 1) {
          const row = rows[i];
          if (row.source === 'imported') {
            store.delete(row.barcode);
          } else {
            remaining.push(row);
          }
        }
        tx.oncomplete = () => resolve(remaining);
      };
      getReq.onerror = () => reject(getReq.error);
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    const base = buildBuiltinCatalogMap();
    for (const row of kept) {
      base[row.barcode] = row;
    }
    return base;
  } catch {
    return buildBuiltinCatalogMap();
  }
}

export async function resetCatalogToBuiltin(): Promise<ItemCatalog> {
  try {
    const db = await openCatalogDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const clearReq = store.clear();
      clearReq.onsuccess = () => resolve();
      clearReq.onerror = () => reject(clearReq.error);
    });
    db.close();
  } catch {
    // Ignore IDB clear failure
  }
  try {
    localStorage.removeItem(LEGACY_CATALOG_KEY);
    localStorage.removeItem(FALLBACK_CATALOG_KEY);
  } catch {
    // Ignore localStorage failure
  }
  return buildBuiltinCatalogMap();
}

function buildEntryFromNames(
  rawBarcode: string,
  gtin14Raw: string,
  nameArRaw: string,
  nameEnRaw: string,
  genericNameRaw: string,
  categoryRaw: string,
  shelfRaw: string
): CatalogEntry | null {
  const cleanRaw = rawBarcode.trim();
  if (!cleanRaw) return null;

  const barcode = normalizeGtinToBarcode(cleanRaw);
  const gtin14 =
    gtin14Raw.trim() ||
    (/^\d{14}$/.test(cleanRaw)
      ? cleanRaw
      : /^\d{13}$/.test(barcode)
        ? `0${barcode}`
        : undefined);

  let nameAr = nameArRaw.trim();
  let nameEn = nameEnRaw.trim();
  const generic = genericNameRaw.trim();

  if (!nameAr && !nameEn && generic) {
    if (generic.includes(' - ')) {
      const parts = generic.split(' - ').map((p) => p.trim());
      for (const part of parts) {
        if (/[\u0600-\u06FF]/.test(part) && !nameAr) nameAr = part;
        else if (part && !nameEn) nameEn = part;
      }
    } else if (/[\u0600-\u06FF]/.test(generic)) {
      nameAr = generic;
    } else {
      nameEn = generic;
    }
  }

  if (!nameAr && !nameEn) return null;

  const cleanShelf = shelfRaw.trim().slice(0, 80);

  return {
    barcode,
    gtin14,
    nameAr,
    nameEn,
    category: normalizeImportedCategory(categoryRaw),
    ...(cleanShelf ? { shelf: cleanShelf } : {}),
    source: 'imported',
  };
}

export async function parseCatalogImportFile(file: File): Promise<CatalogEntry[]> {
  const nonEmptyRows = await parseSpreadsheetFile(file);
  if (nonEmptyRows.length === 0) return [];

  const firstHeaders = nonEmptyRows[0].map(normalizeHeaderCell);
  const barcodeCol = firstHeaders.findIndex((h) =>
    /barcode|sku|code|ean|upc|باركود|الباركود|رمز|كود/.test(h)
  );
  const gtin14Col = firstHeaders.findIndex((h) => /gtin\s*14|gtin14|14/.test(h));
  const nameArCol = firstHeaders.findIndex((h) =>
    /name ar|arabic|ar name|الاسم العربي|اسم عربي|عربي|بالعربية|الصنف عربي/.test(h)
  );
  const nameEnCol = firstHeaders.findIndex((h) =>
    /name en|english|en name|الاسم الانجليزي|اسم انجليزي|انجليزي|بالإنجليزية|الصنف انجليزي/.test(h)
  );
  const genericNameCol = firstHeaders.findIndex(
    (h, idx) =>
      idx !== nameArCol &&
      idx !== nameEnCol &&
      /name|item|product|medicine|drug|title|description|اسم|الصنف|الدواء|المنتج/.test(h)
  );
  const categoryCol = firstHeaders.findIndex((h) =>
    /category|group|dept|القسم|التصنيف|الفئة/.test(h)
  );
  const shelfCol = firstHeaders.findIndex((h) =>
    /shelf|aisle|rack|bin|location|الرف|رف|الموقع|ممر/.test(h)
  );

  const hasHeader =
    barcodeCol !== -1 || nameArCol !== -1 || nameEnCol !== -1 || genericNameCol !== -1;
  const startRow = hasHeader ? 1 : 0;

  const resolvedBarcodeCol = barcodeCol !== -1 ? barcodeCol : 0;
  const resolvedNameArCol = nameArCol;
  const resolvedNameEnCol = nameEnCol;
  const resolvedGenericCol =
    genericNameCol !== -1
      ? genericNameCol
      : resolvedNameArCol === -1 && resolvedNameEnCol === -1 && nonEmptyRows[0].length >= 2
        ? 1
        : -1;

  const resultMap = new Map<string, CatalogEntry>();

  for (let i = startRow; i < nonEmptyRows.length; i += 1) {
    const row = nonEmptyRows[i];
    const rawBarcode = unwrapCellText(row[resolvedBarcodeCol]);
    if (!rawBarcode) continue;

    const entry = buildEntryFromNames(
      rawBarcode,
      gtin14Col !== -1 ? unwrapCellText(row[gtin14Col]) : '',
      resolvedNameArCol !== -1 ? unwrapCellText(row[resolvedNameArCol]) : '',
      resolvedNameEnCol !== -1 ? unwrapCellText(row[resolvedNameEnCol]) : '',
      resolvedGenericCol !== -1 ? unwrapCellText(row[resolvedGenericCol]) : '',
      categoryCol !== -1 ? unwrapCellText(row[categoryCol]) : '',
      shelfCol !== -1 ? unwrapCellText(row[shelfCol]) : ''
    );
    if (entry) {
      resultMap.set(entry.barcode, entry);
    }
  }

  return Array.from(resultMap.values());
}

export function downloadSampleCatalogCsv(locale: Locale): void {
  const headers =
    locale === 'ar'
      ? ['الباركود', 'الاسم العربي', 'الاسم الإنجليزي', 'GTIN14', 'التصنيف', 'الرف']
      : ['Barcode', 'Arabic Name', 'English Name', 'GTIN14', 'Category', 'Shelf'];

  const rows: string[][] =
    locale === 'ar'
      ? [
          headers,
          ['6281001001015', 'بنادول إكسترا 500 ملغ (24 قرص)', 'Panadol Extra 500mg 24 Tabs', '06281001001015', 'أدوية', 'الرف 1'],
          ['6281001003033', 'فيتامين سي فوار 1000 ملغ (20 قرص)', 'Vitamin C 1000mg Effervescent 20s', '06281001003033', 'مكملات غذائية وفيتامينات', 'A-2'],
          ['6281001004047', 'حليب أطفال المرحلة 1 (400 جم)', 'Infant Formula Stage 1 (400g)', '06281001004047', 'سوبرماركت ومواد غذائية', 'رف الألبان'],
        ]
      : [
          headers,
          ['6281001001015', 'بنادول إكسترا 500 ملغ (24 قرص)', 'Panadol Extra 500mg 24 Tabs', '06281001001015', 'Medications', 'Shelf 1'],
          ['6281001003033', 'فيتامين سي فوار 1000 ملغ (20 قرص)', 'Vitamin C 1000mg Effervescent 20s', '06281001003033', 'Supplements', 'A-2'],
          ['6281001004047', 'حليب أطفال المرحلة 1 (400 جم)', 'Infant Formula Stage 1 (400g)', '06281001004047', 'Supermarket & Grocery', 'Dairy Shelf'],
        ];

  downloadExcelWorkbook({
    filename: 'elite-catalog-template.xlsx',
    sheetName: locale === 'ar' ? 'نموذج الكتالوج' : 'Catalog Template',
    rows,
    textColumnIndices: [0, 3],
    rtl: locale === 'ar',
  });
}

export function exportFullCatalogCsv(
  catalog: ItemCatalog,
  locale: Locale,
  categories: CategoryOption[] = CORE_CATEGORIES
): void {
  const entries = Object.values(catalog);
  if (entries.length === 0) return;

  const headers =
    locale === 'ar'
      ? ['الباركود', 'GTIN14', 'الاسم العربي', 'الاسم الإنجليزي', 'التصنيف', 'الرف', 'المصدر']
      : ['Barcode', 'GTIN14', 'Arabic Name', 'English Name', 'Category', 'Shelf', 'Source'];

  const rows: string[][] = [
    headers,
    ...entries.map((e) => [
      e.barcode,
      e.gtin14 ?? '',
      e.nameAr,
      e.nameEn,
      formatCategoryLabel(e.category, categories, locale),
      e.shelf ?? '',
      e.source ?? 'learned',
    ]),
  ];

  const dateTag = new Date().toISOString().slice(0, 10);
  downloadExcelWorkbook({
    filename: `Elite_Catalog_${dateTag}.xlsx`,
    sheetName: locale === 'ar' ? 'قاعدة الأصناف' : 'Catalog',
    rows,
    textColumnIndices: [0, 1],
    rtl: locale === 'ar',
  });
}
