import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  MapPin,
  Search,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { CORE_CATEGORIES } from '../data/categories';
import { StocktakingStrings } from '../data/stocktakingStrings';
import {
  CategoryOption,
  ComparisonRow,
  CountedItem,
  ItemCatalog,
  Locale,
  SystemItem,
  VarianceStatus,
} from '../types/stocktaking';
import {
  formatCatalogDisplayName,
  lookupCatalogEntry,
} from '../utils/catalogSearch';
import {
  downloadSampleSystemCsv,
  exportComparisonCsv,
  formatUserBreakdown,
  parseSystemFile,
} from '../utils/csv';

interface ComparisonTabProps {
  strings: StocktakingStrings['comparison'];
  locale: Locale;
  clientName: string;
  isOwner: boolean;
  countedItems: CountedItem[];
  systemItems: SystemItem[];
  systemFileName: string;
  catalog: ItemCatalog;
  categories?: CategoryOption[];
  onUploadSystemItems: (items: SystemItem[], fileName: string) => void;
  onClearSystemItems: () => void;
}

type StatusFilter = 'all' | 'variances' | VarianceStatus;

export function ComparisonTab({
  strings,
  locale,
  clientName,
  isOwner,
  countedItems,
  systemItems,
  systemFileName,
  catalog,
  categories = CORE_CATEGORIES,
  onUploadSystemItems,
  onClearSystemItems,
}: ComparisonTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [shelfFilter, setShelfFilter] = useState<string>('all');

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    try {
      const parsed = await parseSystemFile(file);
      if (parsed.length === 0) {
        setUploadError(strings.emptyFileError);
        return;
      }
      onUploadSystemItems(parsed, file.name);
      setStatusFilter('all');
      setShelfFilter('all');
    } catch {
      setUploadError(strings.parseError);
    }
  };

  const comparisonRows = useMemo<ComparisonRow[]>(() => {
    if (systemItems.length === 0) return [];

    // Aggregate counted items by barcode across multiple expiry batches if present
    const countedMap = new Map<
      string,
      {
        name: string;
        shelf: string;
        category: string;
        updatedAt: number;
        quantity: number;
        countedByName: string;
        userBreakdown: Record<string, number>;
      }
    >();
    for (const item of countedItems) {
      const existing = countedMap.get(item.barcode);
      const itemShelf = item.shelf?.trim() || '';
      if (!existing) {
        countedMap.set(item.barcode, {
          name: item.name,
          shelf: itemShelf,
          category: item.category || '',
          updatedAt: item.updatedAt,
          quantity: item.quantity,
          countedByName: item.countedByName,
          userBreakdown: { ...item.userBreakdown },
        });
      } else {
        existing.quantity += item.quantity;
        if (!existing.name && item.name) existing.name = item.name;
        if (!existing.shelf && itemShelf) existing.shelf = itemShelf;
        if ((!existing.category || existing.category === 'other') && item.category) {
          existing.category = item.category;
        }
        if (item.updatedAt > existing.updatedAt) {
          existing.updatedAt = item.updatedAt;
          existing.countedByName = item.countedByName;
        }
        for (const [uName, uQty] of Object.entries(item.userBreakdown)) {
          existing.userBreakdown[uName] = (existing.userBreakdown[uName] ?? 0) + uQty;
        }
      }
    }

    const systemMap = new Map<string, SystemItem>();
    for (const sys of systemItems) {
      systemMap.set(sys.barcode, sys);
    }

    const allBarcodes = new Set<string>([
      ...systemMap.keys(),
      ...countedMap.keys(),
    ]);

    const rows: ComparisonRow[] = [];
    for (const barcode of allBarcodes) {
      const sys = systemMap.get(barcode);
      const counted = countedMap.get(barcode);

      const systemQty = sys ? sys.systemQty : 0;
      const actualQty = counted ? counted.quantity : 0;
      const diff = actualQty - systemQty;

      let status: VarianceStatus;
      if (!sys && counted) {
        status = 'unregistered';
      } else if (diff === 0) {
        status = 'matched';
      } else if (diff > 0) {
        status = 'surplus';
      } else {
        status = 'shortage';
      }

      const catalogMatch = lookupCatalogEntry(catalog, barcode);
      const name =
        (counted?.name && counted.name.trim()) ||
        (sys?.name && sys.name.trim()) ||
        formatCatalogDisplayName(catalogMatch, locale) ||
        strings.unnamedItem;
      const shelf =
        counted?.shelf ||
        sys?.shelf?.trim() ||
        catalogMatch?.shelf?.trim() ||
        undefined;
      const category = counted?.category || catalogMatch?.category || undefined;

      const countedByLabel = counted
        ? formatUserBreakdown(
            counted.userBreakdown,
            counted.countedByName,
            counted.quantity
          )
        : '—';

      rows.push({
        barcode,
        name,
        systemQty,
        actualQty,
        diff,
        status,
        countedByLabel,
        ...(shelf ? { shelf } : {}),
        ...(category ? { category } : {}),
        ...(counted?.updatedAt ? { updatedAt: counted.updatedAt } : {}),
      });
    }

    rows.sort((a, b) => {
      const order: Record<VarianceStatus, number> = {
        shortage: 0,
        surplus: 1,
        unregistered: 2,
        matched: 3,
      };
      if (order[a.status] !== order[b.status]) {
        return order[a.status] - order[b.status];
      }
      return a.barcode.localeCompare(b.barcode);
    });

    return rows;
  }, [systemItems, countedItems, catalog, locale, strings.unnamedItem]);

  const distinctShelves = useMemo(() => {
    const set = new Set<string>();
    for (const row of comparisonRows) {
      if (row.shelf) set.add(row.shelf);
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, locale === 'ar' ? 'ar' : 'en', { numeric: true })
    );
  }, [comparisonRows, locale]);

  const counts = useMemo(() => {
    let matched = 0;
    let surplus = 0;
    let shortage = 0;
    let unregistered = 0;
    for (const row of comparisonRows) {
      if (row.status === 'matched') matched += 1;
      else if (row.status === 'surplus') surplus += 1;
      else if (row.status === 'shortage') shortage += 1;
      else unregistered += 1;
    }
    const variances = surplus + shortage + unregistered;
    return {
      total: comparisonRows.length,
      variances,
      matched,
      surplus,
      shortage,
      unregistered,
    };
  }, [comparisonRows]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return comparisonRows.filter((row) => {
      if (statusFilter === 'variances' && row.status === 'matched') return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'variances' &&
        row.status !== statusFilter
      ) {
        return false;
      }
      if (shelfFilter === 'no-shelf' && row.shelf) return false;
      if (
        shelfFilter !== 'all' &&
        shelfFilter !== 'no-shelf' &&
        row.shelf !== shelfFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        row.barcode.toLowerCase().includes(query) ||
        row.name.toLowerCase().includes(query) ||
        (row.shelf ?? '').toLowerCase().includes(query) ||
        row.countedByLabel.toLowerCase().includes(query)
      );
    });
  }, [comparisonRows, searchQuery, statusFilter, shelfFilter]);

  const filterButtons: Array<{
    key: StatusFilter;
    label: string;
    count: number;
    activeClass: string;
  }> = [
    {
      key: 'all',
      label: strings.filters.all,
      count: counts.total,
      activeClass:
        'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent',
    },
    {
      key: 'variances',
      label: strings.filters.variances,
      count: counts.variances,
      activeClass:
        'bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent',
    },
    {
      key: 'shortage',
      label: strings.filters.shortage,
      count: counts.shortage,
      activeClass:
        'bg-rose-600 dark:bg-rose-500 text-white border-transparent',
    },
    {
      key: 'surplus',
      label: strings.filters.surplus,
      count: counts.surplus,
      activeClass:
        'bg-sky-600 dark:bg-sky-500 text-white border-transparent',
    },
    {
      key: 'matched',
      label: strings.filters.matched,
      count: counts.matched,
      activeClass:
        'bg-emerald-600 dark:bg-emerald-500 text-white border-transparent',
    },
    {
      key: 'unregistered',
      label: strings.filters.unregistered,
      count: counts.unregistered,
      activeClass:
        'bg-amber-600 dark:bg-amber-500 text-white border-transparent',
    },
  ];

  const renderStatusDisplay = (status: VarianceStatus) => {
    if (status === 'matched') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{strings.statusLabels.matched}</span>
        </span>
      );
    }
    if (status === 'shortage') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-400">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{strings.statusLabels.shortage}</span>
        </span>
      );
    }
    if (status === 'surplus') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-400">
          <ArrowUpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{strings.statusLabels.surplus}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{strings.statusLabels.unregistered}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* System Baseline (Old) Upload Card */}
      <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white">
              {strings.uploadTitle}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {strings.uploadSubtitle}
            </p>
            {systemFileName && systemItems.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <FileSpreadsheet
                  className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                  aria-hidden="true"
                />
                <span>{strings.loadedFileLabel}:</span>
                <span className="font-mono text-neutral-900 dark:text-neutral-100">
                  {systemFileName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {systemItems.length} {strings.summary.totalItems}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleFileChange}
              className="hidden"
            />

            {isOwner && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {systemItems.length > 0 ? strings.replaceButton : strings.uploadButton}
                </span>
              </button>
            )}

            {isOwner && (
              <button
                type="button"
                onClick={() => downloadSampleSystemCsv(countedItems, locale)}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200 dark:border-neutral-800 hover:border-[#F75D08] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
              >
                <Download className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                <span>{strings.downloadSampleButton}</span>
              </button>
            )}

            {systemItems.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    exportComparisonCsv(comparisonRows, clientName, locale, categories)
                  }
                  className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200 dark:border-neutral-800 hover:border-[#F75D08] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{strings.exportReportButton}</span>
                </button>

                {isOwner && (
                  <button
                    type="button"
                    onClick={onClearSystemItems}
                    aria-label={strings.clearSystemButton}
                    title={strings.clearSystemButton}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
          >
            {uploadError}
          </div>
        )}
      </div>

      {systemItems.length === 0 ? (
        <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-10 text-center">
          <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white mb-2">
            {strings.noUploadTitle}
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-lg mx-auto leading-relaxed">
            {strings.noUploadBody}
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] rounded-2xl divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-neutral-200 dark:divide-neutral-800 overflow-hidden">
            <div className="p-4 sm:p-5">
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {strings.summary.totalItems}
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-neutral-950 dark:text-white mt-1">
                {counts.total}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {strings.summary.matched}
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {counts.matched}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                {strings.summary.shortage}
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-rose-700 dark:text-rose-400 mt-1">
                {counts.shortage}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                {strings.summary.surplus}
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400 mt-1">
                {counts.surplus}
              </div>
            </div>

            <div className="p-4 sm:p-5 col-span-2 sm:col-span-1">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                {strings.summary.unregistered}
              </div>
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1">
                {counts.unregistered}
              </div>
            </div>
          </div>

          {/* Filter Buttons + Shelf Dropdown + Search Input */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterButtons.map(({ key, label, count, activeClass }) => {
                const isSelected = statusFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`min-h-[42px] px-3.5 text-xs sm:text-sm font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                      isSelected
                        ? activeClass
                        : 'bg-neutral-50 dark:bg-[#0A0A0A] border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono tabular-nums opacity-85">
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative sm:w-56">
                <MapPin
                  className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  value={shelfFilter}
                  onChange={(e) => setShelfFilter(e.target.value)}
                  aria-label={strings.shelfFilterLabel}
                  className="w-full h-11 ps-9 pe-3 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                >
                  <option value="all">{strings.allShelvesOption}</option>
                  <option value="no-shelf">{strings.noShelfOption}</option>
                  {distinctShelves.map((shelfName) => (
                    <option key={shelfName} value={shelfName}>
                      {shelfName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={strings.searchPlaceholder}
                  className="w-full h-11 ps-10 pe-10 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 absolute top-1/2 -translate-y-1/2 end-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {filteredRows.length === 0 ? (
            <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-neutral-600 dark:text-neutral-400">
              {strings.noMatchFilter}
            </div>
          ) : (
            <>
              {/* Mobile & Small Tablet Clear Comparison Cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredRows.map((row) => {
                  const diffLabel = row.diff > 0 ? `+${row.diff}` : `${row.diff}`;
                  return (
                    <article
                      key={row.barcode}
                      className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 space-y-3.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <h3 className="text-base font-bold text-neutral-950 dark:text-white break-words">
                            {row.name}
                          </h3>
                          <div
                            dir="ltr"
                            className="text-xs font-mono tabular-nums font-semibold text-neutral-600 dark:text-neutral-400 text-start"
                          >
                            {row.barcode}
                          </div>
                        </div>
                        <div className="shrink-0 pt-0.5">
                          {renderStatusDisplay(row.status)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <MapPin
                            className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45]"
                            aria-hidden="true"
                          />
                          <span>
                            {strings.columns.shelf}: {row.shelf || '—'}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <User
                            className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45]"
                            aria-hidden="true"
                          />
                          <span>
                            {strings.columns.responsibleUser}: {row.countedByLabel}
                          </span>
                        </span>
                      </div>

                      <div className="grid grid-cols-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] divide-x rtl:divide-x-reverse divide-neutral-200 dark:divide-neutral-800 text-center">
                        <div className="p-2.5">
                          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                            {strings.columns.systemQty}
                          </div>
                          <div className="text-base font-bold font-mono tabular-nums text-neutral-800 dark:text-neutral-200 mt-0.5">
                            {row.systemQty}
                          </div>
                        </div>
                        <div className="p-2.5">
                          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                            {strings.columns.actualQty}
                          </div>
                          <div className="text-base font-bold font-mono tabular-nums text-neutral-950 dark:text-white mt-0.5">
                            {row.actualQty}
                          </div>
                        </div>
                        <div className="p-2.5">
                          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                            {strings.columns.difference}
                          </div>
                          <div
                            dir="ltr"
                            className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                              row.status === 'matched'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : row.status === 'shortage'
                                  ? 'text-rose-700 dark:text-rose-400'
                                  : row.status === 'surplus'
                                    ? 'text-sky-700 dark:text-sky-400'
                                    : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {diffLabel}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop 8-Column Table (Old System vs New Count) */}
              <div className="hidden md:block bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-black/40 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">
                          {strings.columns.barcode}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start">
                          {strings.columns.itemName}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                          {strings.columns.shelf}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-start whitespace-nowrap">
                          {strings.columns.responsibleUser}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                          {strings.columns.systemQty}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                          {strings.columns.actualQty}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                          {strings.columns.difference}
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                          {strings.columns.status}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
                      {filteredRows.map((row) => {
                        const diffLabel =
                          row.diff > 0 ? `+${row.diff}` : `${row.diff}`;

                        const rowTintClass =
                          row.status === 'shortage'
                            ? 'bg-rose-50/25 dark:bg-rose-950/10'
                            : row.status === 'surplus'
                              ? 'bg-sky-50/25 dark:bg-sky-950/10'
                              : row.status === 'unregistered'
                                ? 'bg-amber-50/30 dark:bg-amber-950/15'
                                : '';

                        return (
                          <tr
                            key={row.barcode}
                            className={`${rowTintClass} hover:bg-neutral-50/80 dark:hover:bg-neutral-900/40 transition-colors`}
                          >
                            <td className="px-4 py-4 whitespace-nowrap">
                              <span
                                dir="ltr"
                                className="text-xs font-mono tabular-nums font-bold text-neutral-800 dark:text-neutral-200"
                              >
                                {row.barcode}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <div className="font-semibold text-neutral-950 dark:text-white break-words leading-snug">
                                {row.name}
                              </div>
                            </td>

                            <td className="px-4 py-4 text-center whitespace-nowrap">
                              {row.shelf ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 dark:text-amber-300">
                                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>{row.shelf}</span>
                                </span>
                              ) : (
                                <span className="text-xs text-neutral-400 dark:text-neutral-600">
                                  —
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-4 text-start text-xs font-medium text-neutral-700 dark:text-neutral-300">
                              {row.countedByLabel !== '—' ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <User
                                    className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{row.countedByLabel}</span>
                                </span>
                              ) : (
                                <span className="text-neutral-400 dark:text-neutral-600">
                                  —
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-4 text-center font-mono tabular-nums font-medium text-neutral-700 dark:text-neutral-300">
                              {row.systemQty}
                            </td>

                            <td className="px-4 py-4 text-center font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                              {row.actualQty}
                            </td>

                            <td className="px-4 py-4 text-center whitespace-nowrap">
                              <span
                                dir="ltr"
                                className={`font-mono tabular-nums font-bold ${
                                  row.status === 'matched'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : row.status === 'shortage'
                                      ? 'text-rose-700 dark:text-rose-400'
                                      : row.status === 'surplus'
                                        ? 'text-sky-700 dark:text-sky-400'
                                        : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {diffLabel}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-center whitespace-nowrap">
                              {renderStatusDisplay(row.status)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
