import { CatalogEntry, ItemCatalog, Locale } from '../types/stocktaking';
import { expandBarcodeCandidates } from './gs1';

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;

/**
 * Normalizes Arabic text for forgiving search matching:
 * - Unifies Alef variants (أ إ آ ٱ) -> ا
 * - Unifies Ta Marbuta (ة) -> ه
 * - Unifies Alef Maksura (ى) -> ي
 * - Unifies Hamza forms (ؤ -> و, ئ -> ي)
 * - Strips diacritics/tashkeel and tatweel
 * - Converts Arabic-Indic digits (٠-٩) to ASCII (0-9)
 */
export function normalizeSearchText(raw: string): string {
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return raw
    .toLowerCase()
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips non-initial Alefs from Arabic tokens to catch common spelling variations
 * such as "بانادول" <-> "بنادول" or "اوجمنتين" <-> "أوغمنتين".
 */
function normalizeArabicLoose(normalized: string): string {
  return normalized
    .split(' ')
    .map((word) => {
      if (word.length <= 2) return word;
      return word[0] + word.slice(1).replace(/ا/g, '');
    })
    .join(' ');
}

export function formatCatalogDisplayName(
  entry: CatalogEntry | undefined | null,
  locale?: Locale
): string {
  if (!entry) return '';
  const ar = entry.nameAr.trim();
  const en = entry.nameEn.trim();
  if (ar && en && ar !== en) {
    return locale === 'en' ? `${en} - ${ar}` : `${ar} - ${en}`;
  }
  return ar || en;
}

const gtin14IndexCache = new WeakMap<ItemCatalog, Map<string, CatalogEntry>>();

function getGtin14Map(catalog: ItemCatalog): Map<string, CatalogEntry> {
  const cached = gtin14IndexCache.get(catalog);
  if (cached) return cached;
  const map = new Map<string, CatalogEntry>();
  const values = Object.values(catalog);
  for (let i = 0; i < values.length; i += 1) {
    const entry = values[i];
    if (entry.gtin14) {
      map.set(entry.gtin14, entry);
    }
  }
  gtin14IndexCache.set(catalog, map);
  return map;
}

export function lookupCatalogEntry(
  catalog: ItemCatalog,
  rawBarcode: string
): CatalogEntry | null {
  const candidates = expandBarcodeCandidates(rawBarcode);
  for (let i = 0; i < candidates.length; i += 1) {
    const code = candidates[i];
    if (catalog[code]) {
      return catalog[code];
    }
  }
  const gtin14Map = getGtin14Map(catalog);
  for (let i = 0; i < candidates.length; i += 1) {
    const hit = gtin14Map.get(candidates[i]);
    if (hit) return hit;
  }
  return null;
}

export interface SearchIndexedCatalogEntry {
  entry: CatalogEntry;
  normAr: string;
  looseAr: string;
  normEn: string;
  normShelf: string;
  barcodeLower: string;
  gtin14Lower: string;
}

export function buildCatalogSearchIndex(
  catalog: ItemCatalog
): SearchIndexedCatalogEntry[] {
  return Object.values(catalog).map((entry) => {
    const normAr = normalizeSearchText(entry.nameAr);
    const normEn = normalizeSearchText(entry.nameEn);
    return {
      entry,
      normAr,
      looseAr: normalizeArabicLoose(normAr),
      normEn,
      normShelf: normalizeSearchText(entry.shelf ?? ''),
      barcodeLower: entry.barcode.toLowerCase(),
      gtin14Lower: (entry.gtin14 ?? '').toLowerCase(),
    };
  });
}

/**
 * High-speed ranked search supporting:
 * - Exact / prefix / last-4-digit barcode matches
 * - Forgiving Arabic name matching (hamza & medial Alef variations)
 * - English name substring & multi-token matching
 */
export function searchCatalogIndex(
  index: SearchIndexedCatalogEntry[],
  rawQuery: string,
  limit = 8
): CatalogEntry[] {
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return [];

  const qLoose = normalizeArabicLoose(qNorm);
  const qTokens = qNorm.split(' ').filter(Boolean);
  const qDigits = qNorm.replace(/\s+/g, '');

  const scored: Array<{ entry: CatalogEntry; score: number }> = [];

  for (let i = 0; i < index.length; i += 1) {
    const item = index[i];
    let score = 0;

    // 1. Barcode & GTIN-14 matching
    if (
      item.barcodeLower === qDigits ||
      (item.gtin14Lower && item.gtin14Lower === qDigits)
    ) {
      score = 1000;
    } else if (
      qDigits.length >= 3 &&
      /^\d+$/.test(qDigits) &&
      item.barcodeLower.endsWith(qDigits)
    ) {
      // Last-4+ digits suffix match (high convenience in pharmacies)
      score = 880 + qDigits.length;
    } else if (
      item.barcodeLower.startsWith(qDigits) ||
      (item.gtin14Lower && item.gtin14Lower.startsWith(qDigits))
    ) {
      score = 840;
    } else if (
      item.barcodeLower.includes(qDigits) ||
      (item.gtin14Lower && item.gtin14Lower.includes(qDigits))
    ) {
      score = 720;
    }

    // 2. Arabic Name matching
    if (score === 0 && item.normAr) {
      if (item.normAr.startsWith(qNorm)) {
        score = 680;
      } else if (item.normAr.includes(qNorm)) {
        score = 600;
      } else if (
        qTokens.length > 1 &&
        qTokens.every((t) => item.normAr.includes(t) || item.normEn.includes(t))
      ) {
        score = 540;
      } else if (qLoose.length >= 2 && item.looseAr.includes(qLoose)) {
        score = 500;
      } else if (
        qTokens.length > 1 &&
        qTokens.every((t) => {
          const lt = normalizeArabicLoose(t);
          return item.looseAr.includes(lt) || item.normEn.includes(t);
        })
      ) {
        score = 460;
      }
    }

    // 3. English Name matching
    if (score === 0 && item.normEn) {
      if (item.normEn.startsWith(qNorm)) {
        score = 660;
      } else if (item.normEn.includes(qNorm)) {
        score = 580;
      } else if (
        qTokens.length > 1 &&
        qTokens.every((t) => item.normEn.includes(t) || item.normAr.includes(t))
      ) {
        score = 520;
      }
    }

    // 4. Shelf matching
    if (score === 0 && item.normShelf) {
      if (item.normShelf === qNorm) {
        score = 440;
      } else if (item.normShelf.includes(qNorm)) {
        score = 400;
      }
    }

    if (score > 0) {
      scored.push({ entry: item.entry, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (a.entry.nameAr || a.entry.nameEn).localeCompare(
      b.entry.nameAr || b.entry.nameEn
    );
  });

  return scored.slice(0, limit).map((s) => s.entry);
}
