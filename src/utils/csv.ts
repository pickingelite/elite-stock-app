import {
  CORE_CATEGORIES,
  formatCategoryLabel,
  resolveCategoryId,
} from '../data/categories';
import {
  CategoryOption,
  ComparisonRow,
  CountedItem,
  ItemCatalog,
  Locale,
  SystemItem,
} from '../types/stocktaking';
import { lookupCatalogEntry } from './catalogSearch';
import {
  downloadExcelWorkbook,
  formatExportTimestamp,
  normalizeHeaderCell,
  parseArabicOrEnglishNumber,
  parseSpreadsheetFile,
  sanitizeFileSegment,
  unwrapCellText,
} from './excelHelper';

export interface StockExportRow {
  storeName?: string;
  userName?: string;
  barcode?: string;
  itemName?: string;
  shelf?: string;
  category?: string;
  quantity?: number | string;
  updatedAt?: string;
}

export const exportStockToXlsx = (
  rows: StockExportRow[],
  filename = 'stock-report.xlsx',
  locale: Locale = 'ar'
): void => {
  const headers =
    locale === 'ar'
      ? [
          'اسم المحل / العميل',
          'المستخدم',
          'الباركود',
          'اسم الصنف',
          'الرف',
          'التصنيف',
          'الكمية المجرودة',
          'آخر تحديث',
        ]
      : [
          'Client / Store',
          'User',
          'Barcode',
          'Item Name',
          'Shelf',
          'Category',
          'Counted Quantity',
          'Last Updated',
        ];

  const sheetRows: Array<Array<string | number>> = [
    headers,
    ...rows.map((row) => [
      row.storeName ?? '',
      row.userName ?? '',
      row.barcode ?? '',
      row.itemName ?? '',
      row.shelf ?? '',
      row.category ?? '',
      row.quantity ?? 0,
      row.updatedAt ?? '',
    ]),
  ];

  const normalizedName = filename.replace(/\.csv$/i, '.xlsx');
  downloadExcelWorkbook({
    filename: normalizedName.endsWith('.xlsx') ? normalizedName : `${normalizedName}.xlsx`,
    sheetName: locale === 'ar' ? 'تقرير الجرد' : 'Stock Report',
    rows: sheetRows,
    textColumnIndices: [2],
    rtl: locale === 'ar',
  });
};

export const exportStockToCsv = exportStockToXlsx;

export function formatUserBreakdown(
  breakdown: Record<string, number>,
  fallbackUser: string,
  fallbackQty: number
): string {
  const entries = Object.entries(breakdown).filter(([, qty]) => qty > 0);
  if (entries.length === 0) {
    return `${fallbackUser} (${fallbackQty})`;
  }
  return entries.map(([user, qty]) => `${user} (${qty})`).join(' | ');
}

export function exportUserCsv(
  items: CountedItem[],
  clientName: string,
  userName: string,
  locale: Locale,
  includeExpiryDate = false,
  categories: CategoryOption[] = CORE_CATEGORIES,
  catalog?: ItemCatalog
): number {
  const userItems = items
    .map((item) => {
      const userQty =
        item.userBreakdown[userName] !== undefined
          ? item.userBreakdown[userName]
          : item.countedByName === userName
            ? item.quantity
            : 0;
      return { item, userQty };
    })
    .filter(({ userQty }) => userQty > 0);

  if (userItems.length === 0) return 0;

  const hasAnyBatch = userItems.some(({ item }) => Boolean(item.batchNumber));

  const headers =
    locale === 'ar'
      ? [
          'اسم المحل / العميل',
          'المستخدم',
          'الباركود',
          'اسم الصنف',
          'الرف',
          'التصنيف',
          ...(includeExpiryDate ? ['تاريخ الانتهاء'] : []),
          ...(hasAnyBatch ? ['رقم التشغيلة'] : []),
          'الكمية المجرودة',
          'آخر تحديث',
        ]
      : [
          'Client / Store',
          'User',
          'Barcode',
          'Item Name',
          'Shelf',
          'Category',
          ...(includeExpiryDate ? ['Expiry Date'] : []),
          ...(hasAnyBatch ? ['Batch / Lot'] : []),
          'Counted Quantity',
          'Last Updated',
        ];

  const rows: Array<Array<string | number>> = [
    headers,
    ...userItems.map(({ item, userQty }) => {
      const resolvedShelf =
        item.shelf?.trim() ||
        (catalog ? lookupCatalogEntry(catalog, item.barcode)?.shelf?.trim() : '') ||
        '';
      const base: Array<string | number> = [
        clientName,
        userName,
        item.barcode,
        item.name || (locale === 'ar' ? 'صنف غير مسجل' : 'Unregistered Item'),
        resolvedShelf,
        formatCategoryLabel(item.category, categories, locale),
      ];
      if (includeExpiryDate) {
        base.push(item.expiryDate || '');
      }
      if (hasAnyBatch) {
        base.push(item.batchNumber || '');
      }
      base.push(userQty, formatExportTimestamp(item.updatedAt, locale));
      return base;
    }),
  ];

  const safeClient = sanitizeFileSegment(clientName) || 'Client';
  const safeUser = sanitizeFileSegment(userName) || 'User';
  downloadExcelWorkbook({
    filename: `${safeClient}_${safeUser}.xlsx`,
    sheetName: userName || (locale === 'ar' ? 'جرد المستخدم' : 'User Count'),
    rows,
    textColumnIndices: [2],
    rtl: locale === 'ar',
  });
  return userItems.length;
}

export function exportConsolidatedSessionCsv(
  items: CountedItem[],
  clientName: string,
  locale: Locale,
  includeExpiryDate = false,
  categories: CategoryOption[] = CORE_CATEGORIES,
  catalog?: ItemCatalog
): number {
  if (items.length === 0) return 0;

  const consolidatedMap = new Map<string, CountedItem>();
  for (const item of items) {
    const exp = item.expiryDate.trim();
    const key = exp ? `${item.barcode}::${exp}` : item.barcode;
    const existing = consolidatedMap.get(key);
    if (!existing) {
      consolidatedMap.set(key, {
        ...item,
        userBreakdown:
          Object.keys(item.userBreakdown).length > 0
            ? { ...item.userBreakdown }
            : { [item.countedByName]: item.quantity },
      });
    } else {
      const nextBreakdown = { ...existing.userBreakdown };
      const incomingEntries = Object.entries(item.userBreakdown).filter(([, q]) => q > 0);
      if (incomingEntries.length > 0) {
        for (const [uName, uQty] of incomingEntries) {
          nextBreakdown[uName] = (nextBreakdown[uName] ?? 0) + uQty;
        }
      } else {
        nextBreakdown[item.countedByName] =
          (nextBreakdown[item.countedByName] ?? 0) + item.quantity;
      }
      consolidatedMap.set(key, {
        ...existing,
        name: existing.name || item.name,
        shelf: existing.shelf || item.shelf,
        category:
          existing.category && existing.category !== 'other'
            ? existing.category
            : item.category,
        batchNumber: existing.batchNumber || item.batchNumber,
        quantity: existing.quantity + item.quantity,
        updatedAt: Math.max(existing.updatedAt, item.updatedAt),
        countedByName:
          item.updatedAt >= existing.updatedAt
            ? item.countedByName
            : existing.countedByName,
        userBreakdown: nextBreakdown,
      });
    }
  }

  const consolidatedItems = Array.from(consolidatedMap.values());
  const hasAnyExpiry =
    includeExpiryDate || consolidatedItems.some((i) => Boolean(i.expiryDate));
  const hasAnyBatch = consolidatedItems.some((i) => Boolean(i.batchNumber));

  const headers =
    locale === 'ar'
      ? [
          'اسم المحل / العميل',
          'المستخدم',
          'الباركود',
          'اسم الصنف',
          'الرف',
          'التصنيف',
          ...(hasAnyExpiry ? ['تاريخ الانتهاء'] : []),
          ...(hasAnyBatch ? ['رقم التشغيلة'] : []),
          'الكمية المجرودة',
          'آخر تحديث',
        ]
      : [
          'Client / Store',
          'User',
          'Barcode',
          'Item Name',
          'Shelf',
          'Category',
          ...(hasAnyExpiry ? ['Expiry Date'] : []),
          ...(hasAnyBatch ? ['Batch / Lot'] : []),
          'Counted Quantity',
          'Last Updated',
        ];

  const rows: Array<Array<string | number>> = [
    headers,
    ...consolidatedItems.map((item) => {
      const resolvedShelf =
        item.shelf?.trim() ||
        (catalog ? lookupCatalogEntry(catalog, item.barcode)?.shelf?.trim() : '') ||
        '';
      const row: Array<string | number> = [
        clientName,
        formatUserBreakdown(item.userBreakdown, item.countedByName, item.quantity),
        item.barcode,
        item.name || (locale === 'ar' ? 'صنف غير مسجل' : 'Unregistered Item'),
        resolvedShelf,
        formatCategoryLabel(item.category, categories, locale),
      ];
      if (hasAnyExpiry) {
        row.push(item.expiryDate || '');
      }
      if (hasAnyBatch) {
        row.push(item.batchNumber || '');
      }
      row.push(item.quantity, formatExportTimestamp(item.updatedAt, locale));
      return row;
    }),
  ];

  const safeClient = sanitizeFileSegment(clientName) || 'Client';
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadExcelWorkbook({
    filename: `${safeClient}_Consolidated_${dateTag}.xlsx`,
    sheetName: locale === 'ar' ? 'الجرد المجمّع' : 'Consolidated Count',
    rows,
    textColumnIndices: [2],
    rtl: locale === 'ar',
  });
  return consolidatedItems.length;
}

export interface ConsolidatedExternalRow {
  barcode: string;
  name: string;
  shelf?: string;
  category?: string;
  expiryDate: string;
  totalQty: number;
  userBreakdown: Record<string, number>;
}

export interface ParsedUserCountRow {
  barcode: string;
  name: string;
  shelf: string;
  category: string;
  expiryDate: string;
  quantity: number;
  userName: string;
}

function parseUserCountRowsMatrix(
  rawRows: unknown[][],
  fallbackUserName: string
): ParsedUserCountRow[] {
  const nonEmpty = rawRows.filter(
    (r) => Array.isArray(r) && r.some((cell) => unwrapCellText(cell) !== '')
  );
  if (nonEmpty.length === 0) return [];

  const firstRow = nonEmpty[0];
  const headers = firstRow.map(normalizeHeaderCell);

  const barcodeIdx = headers.findIndex((h) =>
    /barcode|sku|code|ean|upc|باركود|الباركود|رمز/.test(h)
  );
  const nameIdx = headers.findIndex((h) =>
    /name|item|product|اسم الصنف|الصنف|المنتج/.test(h)
  );
  const shelfIdx = headers.findIndex((h) =>
    /shelf|aisle|rack|bin|الرف|رف|الموقع|ممر/.test(h)
  );
  const categoryIdx = headers.findIndex((h) =>
    /category|group|dept|التصنيف|القسم|الفئة/.test(h)
  );
  const expiryIdx = headers.findIndex((h) =>
    /expiry|exp|تاريخ الانتهاء|الانتهاء|صلاحية/.test(h)
  );
  const qtyIdx = headers.findIndex((h) =>
    /qty|quantity|counted|الكمية|الكمية المجرودة|إجمالي الكمية/.test(h)
  );
  const userIdx = headers.findIndex((h) =>
    /user|counter|staff|المستخدم|اليوزر|الموظف/.test(h)
  );

  const hasHeader = barcodeIdx !== -1 || qtyIdx !== -1;
  const startIndex = hasHeader ? 1 : 0;
  const resolvedBarcodeCol = barcodeIdx !== -1 ? barcodeIdx : 0;
  const resolvedNameCol = nameIdx !== -1 ? nameIdx : firstRow.length >= 3 ? 1 : -1;
  const resolvedQtyCol =
    qtyIdx !== -1 ? qtyIdx : firstRow.length >= 3 ? 2 : firstRow.length === 2 ? 1 : 0;

  const parsed: ParsedUserCountRow[] = [];

  for (let i = startIndex; i < nonEmpty.length; i += 1) {
    const cells = nonEmpty[i];
    const barcode = unwrapCellText(cells[resolvedBarcodeCol]);
    if (!barcode) continue;

    const qty = parseArabicOrEnglishNumber(cells[resolvedQtyCol]);
    if (Number.isNaN(qty) || qty <= 0) continue;

    const name = resolvedNameCol >= 0 ? unwrapCellText(cells[resolvedNameCol]) : '';
    const rawShelf = shelfIdx >= 0 ? unwrapCellText(cells[shelfIdx]) : '';
    const shelf = rawShelf === '—' ? '' : rawShelf.slice(0, 80);
    const rawCat = categoryIdx >= 0 ? unwrapCellText(cells[categoryIdx]) : '';
    const category = rawCat && rawCat !== '—' ? resolveCategoryId(rawCat) : '';
    const rawExpiry = expiryIdx >= 0 ? unwrapCellText(cells[expiryIdx]) : '';
    const expiryDate = rawExpiry === '—' ? '' : rawExpiry;
    const rawUser = userIdx >= 0 ? unwrapCellText(cells[userIdx]) : '';
    const userName = rawUser || fallbackUserName;

    parsed.push({ barcode, name, shelf, category, expiryDate, quantity: qty, userName });
  }

  return parsed;
}

export async function parseUserCountFile(
  file: File,
  fallbackUserName: string
): Promise<ParsedUserCountRow[]> {
  const rows = await parseSpreadsheetFile(file);
  return parseUserCountRowsMatrix(rows, fallbackUserName);
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(firstLine: string): string {
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  if (semicolonCount > commaCount && semicolonCount >= tabCount) return ';';
  if (tabCount > commaCount && tabCount > semicolonCount) return '\t';
  return ',';
}

export function parseUserCountCsv(
  text: string,
  fallbackUserName: string
): ParsedUserCountRow[] {
  const cleaned = text
    .replace(/^\uFEFF/, '')
    .replace(/^sep=[^\r\n]*(?:\r?\n|$)/i, '')
    .trim();
  if (!cleaned) return [];

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^sep=./i.test(line));
  if (lines.length === 0) return [];

  const delimiter = detectDelimiter(lines[0]);
  const matrix = lines.map((line) => splitCsvLine(line, delimiter));
  return parseUserCountRowsMatrix(matrix, fallbackUserName);
}

export function exportMergedExternalCsv(
  rowsData: ConsolidatedExternalRow[],
  clientName: string,
  locale: Locale,
  categories: CategoryOption[] = CORE_CATEGORIES
): void {
  const hasAnyExpiry = rowsData.some((r) => Boolean(r.expiryDate));
  const exportTimestamp = formatExportTimestamp(Date.now(), locale);

  const headers =
    locale === 'ar'
      ? [
          'اسم المحل / العميل',
          'المستخدم',
          'الباركود',
          'اسم الصنف',
          'الرف',
          'التصنيف',
          ...(hasAnyExpiry ? ['تاريخ الانتهاء'] : []),
          'الكمية المجرودة',
          'آخر تحديث',
        ]
      : [
          'Client / Store',
          'User',
          'Barcode',
          'Item Name',
          'Shelf',
          'Category',
          ...(hasAnyExpiry ? ['Expiry Date'] : []),
          'Counted Quantity',
          'Last Updated',
        ];

  const rows: Array<Array<string | number>> = [
    headers,
    ...rowsData.map((row) => {
      const cells: Array<string | number> = [
        clientName,
        formatUserBreakdown(row.userBreakdown, 'Merged', row.totalQty),
        row.barcode,
        row.name || (locale === 'ar' ? 'صنف غير مسجل' : 'Unregistered Item'),
        row.shelf?.trim() || '',
        formatCategoryLabel(row.category, categories, locale),
      ];
      if (hasAnyExpiry) {
        cells.push(row.expiryDate || '');
      }
      cells.push(row.totalQty, exportTimestamp);
      return cells;
    }),
  ];

  const safeClient = sanitizeFileSegment(clientName) || 'Client';
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadExcelWorkbook({
    filename: `${safeClient}_Merged_Final_${dateTag}.xlsx`,
    sheetName: locale === 'ar' ? 'الملف المدمج' : 'Merged Counts',
    rows,
    textColumnIndices: [2],
    rtl: locale === 'ar',
  });
}

export function exportComparisonCsv(
  rowsData: ComparisonRow[],
  clientName: string,
  locale: Locale,
  categories: CategoryOption[] = CORE_CATEGORIES
): void {
  const headers =
    locale === 'ar'
      ? [
          'اسم المحل / العميل',
          'الباركود',
          'اسم الصنف',
          'الرف',
          'المستخدم',
          'التصنيف',
          'كمية النظام (القديم)',
          'الكمية المجرودة (الجديد)',
          'الفرق',
          'حالة الصنف',
          'آخر تحديث',
        ]
      : [
          'Client / Store',
          'Barcode',
          'Item Name',
          'Shelf',
          'User',
          'Category',
          'System Qty (Old)',
          'Counted Qty (New)',
          'Difference',
          'Status',
          'Last Updated',
        ];

  const statusText = (status: ComparisonRow['status']) => {
    if (locale === 'ar') {
      switch (status) {
        case 'matched':
          return 'مطابق';
        case 'surplus':
          return 'زيادة';
        case 'shortage':
          return 'نقص';
        case 'unregistered':
          return 'غير مسجل في النظام';
      }
    }
    switch (status) {
      case 'matched':
        return 'Matched';
      case 'surplus':
        return 'Surplus';
      case 'shortage':
        return 'Shortage';
      case 'unregistered':
        return 'Not in System';
    }
  };

  const rows: Array<Array<string | number>> = [
    headers,
    ...rowsData.map((row) => [
      clientName,
      row.barcode,
      row.name,
      row.shelf || '',
      row.countedByLabel === '—' ? '' : row.countedByLabel,
      row.category ? formatCategoryLabel(row.category, categories, locale) : '',
      row.systemQty,
      row.actualQty,
      row.diff > 0 ? `+${row.diff}` : row.diff,
      statusText(row.status),
      row.updatedAt ? formatExportTimestamp(row.updatedAt, locale) : '',
    ]),
  ];

  const safeClient = sanitizeFileSegment(clientName) || 'Client';
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadExcelWorkbook({
    filename: `${safeClient}_Comparison_${dateTag}.xlsx`,
    sheetName: locale === 'ar' ? 'مقارنة الجرد' : 'Stock Comparison',
    rows,
    textColumnIndices: [1],
    rtl: locale === 'ar',
  });
}

export function downloadSampleSystemCsv(countedItems: CountedItem[], locale: Locale): void {
  const headers =
    locale === 'ar'
      ? ['الباركود', 'اسم الصنف', 'الرف', 'كمية النظام']
      : ['Barcode', 'Item Name', 'Shelf', 'System Qty'];

  const sampleRows: Array<Array<string | number>> =
    countedItems.length > 0
      ? countedItems.slice(0, 8).map((item, idx) => [
          item.barcode,
          item.name || (locale === 'ar' ? `صنف ${idx + 1}` : `Item ${idx + 1}`),
          item.shelf?.trim() || (locale === 'ar' ? `الرف ${(idx % 3) + 1}` : `Shelf ${(idx % 3) + 1}`),
          idx % 3 === 0
            ? item.quantity
            : idx % 3 === 1
              ? Math.max(0, item.quantity - 1)
              : item.quantity + 2,
        ])
      : locale === 'ar'
        ? [
            ['6281001001015', 'بنادول إكسترا 24 قرص', 'الرف 1', 12],
            ['6281001002029', 'أوغمنتين 1 جم 14 قرص', 'الرف 2', 8],
            ['6281001003033', 'فيتامين سي فوار 20 قرص', 'A-3', 15],
            ['6281001004047', 'حليب أطفال المرحلة 1 (400 جم)', 'رف الألبان', 6],
          ]
        : [
            ['6281001001015', 'Panadol Extra 24 Tablets', 'Shelf 1', 12],
            ['6281001002029', 'Augmentin 1g 14 Tablets', 'Shelf 2', 8],
            ['6281001003033', 'Vitamin C Effervescent 20s', 'A-3', 15],
            ['6281001004047', 'Infant Formula Stage 1 (400g)', 'Dairy Shelf', 6],
          ];

  downloadExcelWorkbook({
    filename: 'elite-system-sample.xlsx',
    sheetName: locale === 'ar' ? 'نموذج النظام' : 'System Sample',
    rows: [headers, ...sampleRows],
    textColumnIndices: [0],
    rtl: locale === 'ar',
  });
}

function parseSystemRowsMatrix(rawRows: unknown[][]): SystemItem[] {
  const nonEmpty = rawRows.filter(
    (r) => Array.isArray(r) && r.some((cell) => unwrapCellText(cell) !== '')
  );
  if (nonEmpty.length === 0) return [];

  const firstRow = nonEmpty[0];
  let barcodeCol = 0;
  let nameCol = 1;
  let qtyCol = 2;
  let shelfCol = -1;
  let startIndex = 0;

  const normalizedHeaders = firstRow.map(normalizeHeaderCell);
  const foundBarcodeIdx = normalizedHeaders.findIndex((h) =>
    /barcode|sku|code|ean|upc|باركود|الباركود|رمز/.test(h)
  );
  const foundQtyIdx = normalizedHeaders.findIndex((h) =>
    /qty|quantity|system|stock|balance|كمية|الكمية|الرصيد|النظام/.test(h)
  );
  const foundNameIdx = normalizedHeaders.findIndex((h) =>
    /name|item|product|title|description|اسم|الصنف|المنتج/.test(h)
  );
  const foundShelfIdx = normalizedHeaders.findIndex((h) =>
    /shelf|aisle|rack|bin|location|الرف|رف|الموقع|ممر/.test(h)
  );

  if (foundBarcodeIdx !== -1 || foundQtyIdx !== -1 || foundNameIdx !== -1) {
    startIndex = 1;
    barcodeCol = foundBarcodeIdx !== -1 ? foundBarcodeIdx : 0;
    shelfCol = foundShelfIdx;
    if (foundQtyIdx !== -1) {
      qtyCol = foundQtyIdx;
    } else if (firstRow.length === 2) {
      qtyCol = 1;
      nameCol = -1;
    } else {
      qtyCol = 2;
    }
    if (foundNameIdx !== -1) {
      nameCol = foundNameIdx;
    } else if (firstRow.length < 3) {
      nameCol = -1;
    }
  } else if (firstRow.length === 2) {
    barcodeCol = 0;
    nameCol = -1;
    qtyCol = 1;
  }

  const aggregated = new Map<string, SystemItem>();

  for (let i = startIndex; i < nonEmpty.length; i += 1) {
    const cells = nonEmpty[i];
    const barcode = unwrapCellText(cells[barcodeCol]);
    if (!barcode) continue;

    const parsedQty = parseArabicOrEnglishNumber(cells[qtyCol]);
    if (Number.isNaN(parsedQty)) continue;

    const name = nameCol >= 0 ? unwrapCellText(cells[nameCol]) : '';
    const rawShelf = shelfCol >= 0 ? unwrapCellText(cells[shelfCol]) : '';
    const shelf = rawShelf && rawShelf !== '—' ? rawShelf.slice(0, 80) : '';
    const existing = aggregated.get(barcode);
    if (existing) {
      existing.systemQty += parsedQty;
      if (!existing.name && name) {
        existing.name = name;
      }
      if (!existing.shelf && shelf) {
        existing.shelf = shelf;
      }
    } else {
      aggregated.set(barcode, {
        barcode,
        name,
        systemQty: parsedQty,
        ...(shelf ? { shelf } : {}),
      });
    }
  }

  return Array.from(aggregated.values());
}

export async function parseSystemFile(file: File): Promise<SystemItem[]> {
  const rows = await parseSpreadsheetFile(file);
  return parseSystemRowsMatrix(rows);
}

export function parseSystemCsv(text: string): SystemItem[] {
  const cleaned = text
    .replace(/^\uFEFF/, '')
    .replace(/^sep=[^\r\n]*(?:\r?\n|$)/i, '')
    .trim();
  if (!cleaned) return [];

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^sep=./i.test(line));
  if (lines.length === 0) return [];

  const delimiter = detectDelimiter(lines[0]);
  const matrix = lines.map((line) => splitCsvLine(line, delimiter));
  return parseSystemRowsMatrix(matrix);
}
