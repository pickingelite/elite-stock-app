import { CategoryOption, Locale } from '../types/stocktaking';

const CUSTOM_CATEGORIES_KEY = 'elite_stocktaking_custom_categories_v1';

export const CORE_CATEGORIES: CategoryOption[] = [
  {
    id: 'medications',
    nameAr: 'أدوية',
    nameEn: 'Medications',
    isBuiltin: true,
  },
  {
    id: 'supplements',
    nameAr: 'مكملات غذائية وفيتامينات',
    nameEn: 'Supplements',
    isBuiltin: true,
  },
  {
    id: 'cosmetics',
    nameAr: 'تجميل وعناية شخصية',
    nameEn: 'Cosmetics & Personal Care',
    isBuiltin: true,
  },
  {
    id: 'medical_supplies',
    nameAr: 'مستلزمات طبية',
    nameEn: 'Medical Supplies',
    isBuiltin: true,
  },
  {
    id: 'supermarket',
    nameAr: 'سوبرماركت ومواد غذائية',
    nameEn: 'Supermarket & Grocery',
    isBuiltin: true,
  },
  {
    id: 'other',
    nameAr: 'أخرى / غير مصنف',
    nameEn: 'Other / Uncategorized',
    isBuiltin: true,
  },
];

const CORE_IDS = new Set(CORE_CATEGORIES.map((c) => c.id));

const CORE_ALIASES: Array<{ id: string; pattern: RegExp }> = [
  {
    id: 'medications',
    pattern:
      /^(medications?|medicine|drugs?|pharma(cy)?|rx|أدوية|ادوية|دواء|صيدلية|مسكنات|مضادات حيوية|جهاز هضمي|أمراض مزمنة|حساسية وتنفس|أنف وأذن|أطفال|عيون|مطهر وإسعافات|مسكنات موضعية)$/i,
  },
  {
    id: 'supplements',
    pattern:
      /^(supplements?|vitamins?|nutraceuticals?|مكملات( غذائية)?( وفيتامينات)?|فيتامينات|معادن)$/i,
  },
  {
    id: 'cosmetics',
    pattern:
      /^(cosmetics?( & personal care)?|personal care|skincare|beauty|derma(tology)?|تجميل( وعناية شخصية)?|عناية شخصية|عناية بالبشرة|جلدية|مستحضرات تجميل)$/i,
  },
  {
    id: 'medical_supplies',
    pattern:
      /^(medical supplies|devices?|consumables|surgical|مستلزمات طبية|أجهزة ومستلزمات|أجهزة طبية|مستلزمات)$/i,
  },
  {
    id: 'supermarket',
    pattern:
      /^(supermarket( & grocery)?|grocery|groceries|food|beverages?|fmcg|سوبرماركت( ومواد غذائية)?|مواد غذائية|بقالة|أغذية|مشروبات|حليب أطفال)$/i,
  },
  {
    id: 'other',
    pattern: /^(other( \/ uncategorized)?|uncategorized|misc|أخرى( \/ غير مصنف)?|اخرى|غير مصنف)$/i,
  },
];

export function loadCategories(): CategoryOption[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return CORE_CATEGORIES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return CORE_CATEGORIES;
    const custom: CategoryOption[] = parsed
      .filter(
        (c): c is Partial<CategoryOption> & { id: string; nameAr: string } =>
          typeof c === 'object' &&
          c !== null &&
          typeof c.id === 'string' &&
          typeof c.nameAr === 'string' &&
          !CORE_IDS.has(c.id)
      )
      .map((c) => ({
        id: c.id,
        nameAr: c.nameAr.trim(),
        nameEn: (typeof c.nameEn === 'string' ? c.nameEn : c.nameAr).trim(),
        isBuiltin: false,
      }))
      .filter((c) => c.nameAr.length > 0);
    return [...CORE_CATEGORIES, ...custom];
  } catch {
    return CORE_CATEGORIES;
  }
}

export function saveCustomCategories(categories: CategoryOption[]): void {
  try {
    const customOnly = categories.filter((c) => !c.isBuiltin && !CORE_IDS.has(c.id));
    localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore storage quota errors
  }
}

export function createCustomCategoryId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return `cat_${slug || Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function resolveCategoryId(
  raw: string | undefined | null,
  categories: CategoryOption[] = CORE_CATEGORIES
): string {
  const clean = (raw ?? '').trim();
  if (!clean) return 'other';

  if (CORE_IDS.has(clean)) return clean;

  const lower = clean.toLowerCase();
  const matchedOption = categories.find(
    (c) =>
      c.id === clean ||
      c.nameAr.trim().toLowerCase() === lower ||
      c.nameEn.trim().toLowerCase() === lower
  );
  if (matchedOption) return matchedOption.id;

  for (let i = 0; i < CORE_ALIASES.length; i += 1) {
    if (CORE_ALIASES[i].pattern.test(clean)) {
      return CORE_ALIASES[i].id;
    }
  }

  return clean;
}

export function normalizeImportedCategory(raw: string | undefined | null): string | undefined {
  const clean = (raw ?? '').trim();
  if (!clean) return undefined;
  return resolveCategoryId(clean, CORE_CATEGORIES);
}

export function formatCategoryLabel(
  categoryValue: string | undefined | null,
  categories: CategoryOption[],
  locale: Locale
): string {
  const id = resolveCategoryId(categoryValue, categories);
  const found = categories.find((c) => c.id === id);
  if (found) {
    return locale === 'ar' ? found.nameAr : found.nameEn;
  }
  if (categoryValue && categoryValue.trim()) {
    return categoryValue.trim();
  }
  const other = CORE_CATEGORIES[CORE_CATEGORIES.length - 1];
  return locale === 'ar' ? other.nameAr : other.nameEn;
}
