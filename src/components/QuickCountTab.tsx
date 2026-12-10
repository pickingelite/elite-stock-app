import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  FileSpreadsheet,
  Lock,
  MapPin,
  Minus,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  Tag,
  Tags,
  Trash2,
  User,
  X,
  Zap,
} from 'lucide-react';
import { formatCategoryLabel, resolveCategoryId } from '../data/categories';
import { StocktakingStrings } from '../data/stocktakingStrings';
import {
  CatalogEntry,
  CategoryOption,
  CountedItem,
  DuplicatePromptState,
  ItemCatalog,
  Locale,
  UnknownItemMode,
} from '../types/stocktaking';
import { unlockAudio } from '../utils/audio';
import {
  buildCatalogSearchIndex,
  formatCatalogDisplayName,
  lookupCatalogEntry,
  normalizeSearchText,
  searchCatalogIndex,
} from '../utils/catalogSearch';
import {
  exportConsolidatedSessionCsv,
  exportUserCsv,
  formatUserBreakdown,
} from '../utils/csv';
import { parseGs1Barcode } from '../utils/gs1';
import {
  QuickCountDraft,
  loadQuickCountDraft,
  saveQuickCountDraft,
} from '../utils/storage';
import { DuplicateAlertModal } from './DuplicateAlertModal';
import { InlineBarcodeScanner } from './InlineBarcodeScanner';

interface QuickCountTabProps {
  strings: StocktakingStrings;
  locale: Locale;
  sessionId: string;
  clientName: string;
  currentUserId: string;
  currentUserName: string;
  isOwner: boolean;
  requireExpiryDate: boolean;
  unknownItemMode: UnknownItemMode;
  defaultCategory: string;
  categories: CategoryOption[];
  items: CountedItem[];
  catalog: ItemCatalog;
  duplicatePrompt: DuplicatePromptState | null;
  duplicateCanEditManual: boolean;
  onIncrementDuplicateBarcode: () => void;
  onSaveManualDuplicateQty: (nextTotalQty: number) => void;
  onMergeDuplicateByName: () => void;
  onSaveSeparateDuplicateByName: () => void;
  onDismissDuplicatePrompt: () => void;
  onScanOrAdd: (
    barcode: string,
    nameInput: string,
    qtyToAdd: number,
    expiryDate: string,
    batchNumber?: string,
    categoryInput?: string,
    shelfInput?: string
  ) => { status: 'added'; item: CountedItem } | { status: 'duplicate' };
  onUpdateItemQty: (itemId: string, nextQty: number) => void;
  onUpdateItemName: (itemId: string, nextName: string) => void;
  onUpdateItemCategory: (itemId: string, nextCategory: string) => void;
  onUpdateItemShelf: (itemId: string, nextShelf: string) => void;
  onDeleteItem: (itemId: string) => void;
  onClearAll: () => void;
}

export function QuickCountTab({
  strings,
  locale,
  sessionId,
  clientName,
  currentUserId,
  currentUserName,
  isOwner,
  requireExpiryDate,
  unknownItemMode,
  defaultCategory,
  categories,
  items,
  catalog,
  duplicatePrompt,
  duplicateCanEditManual,
  onIncrementDuplicateBarcode,
  onSaveManualDuplicateQty,
  onMergeDuplicateByName,
  onSaveSeparateDuplicateByName,
  onDismissDuplicatePrompt,
  onScanOrAdd,
  onUpdateItemQty,
  onUpdateItemName,
  onUpdateItemCategory,
  onUpdateItemShelf,
  onDeleteItem,
  onClearAll,
}: QuickCountTabProps) {
  const initialDraft = useMemo(
    () => loadQuickCountDraft(sessionId, currentUserName, currentUserId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessionId, currentUserName, currentUserId]
  );

  const initialParsed = useMemo(
    () => (initialDraft?.barcodeInput ? parseGs1Barcode(initialDraft.barcodeInput) : null),
    [initialDraft]
  );

  const [cameraActive, setCameraActive] = useState(false);
  const [showDetailedEntry, setShowDetailedEntry] = useState(false);
  const [ownerScope, setOwnerScope] = useState<'mine' | 'all'>('all');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editFocusField, setEditFocusField] = useState<'name' | 'shelf'>('name');
  const [itemQtyDrafts, setItemQtyDrafts] = useState<Record<string, string>>({});
  const [barcodeInput, setBarcodeInput] = useState(
    () => initialDraft?.barcodeInput ?? ''
  );
  const [nameInput, setNameInput] = useState(() => initialDraft?.nameInput ?? '');
  const [categoryInput, setCategoryInput] = useState(
    () => initialDraft?.categoryInput || defaultCategory || 'other'
  );
  const [categoryEditedManually, setCategoryEditedManually] = useState(
    () => initialDraft?.categoryEditedManually ?? false
  );
  const [shelfInput, setShelfInput] = useState(() => initialDraft?.shelfInput ?? '');
  const [shelfEditedManually, setShelfEditedManually] = useState(
    () => initialDraft?.shelfEditedManually ?? false
  );
  const [itemShelfDrafts, setItemShelfDrafts] = useState<Record<string, string>>({});
  const [expiryInput, setExpiryInput] = useState(() => initialDraft?.expiryInput ?? '');
  const [batchInput, setBatchInput] = useState(
    () => initialDraft?.batchInput || initialParsed?.batchNumber || ''
  );
  const [nameEditedManually, setNameEditedManually] = useState(
    () => initialDraft?.nameEditedManually ?? false
  );
  const [autoFilledFromMemory, setAutoFilledFromMemory] = useState(false);
  const [recognizedEntry, setRecognizedEntry] = useState<CatalogEntry | null>(() => {
    const code = initialParsed?.barcode || initialDraft?.barcodeInput.trim() || '';
    return code ? lookupCatalogEntry(catalog, code) : null;
  });
  const [gs1Detected, setGs1Detected] = useState(
    () => Boolean(initialParsed?.isGs1 && initialParsed?.expiryDate)
  );
  const [qtyInput, setQtyInput] = useState(() => initialDraft?.qtyInput || '1');
  const [formError, setFormError] = useState('');
  const [searchQuery, setSearchQuery] = useState(() => initialDraft?.searchQuery ?? '');
  const [categoryFilter, setCategoryFilter] = useState(
    () => initialDraft?.categoryFilter || 'all'
  );
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lastScannedFeedback, setLastScannedFeedback] = useState<string | null>(null);

  // Android PDA Keyboard Wedge & Auto-Add preference
  const [pdaAutoAdd, setPdaAutoAdd] = useState(
    () => initialDraft?.pdaAutoAdd ?? true
  );

  // Instant Multilingual Autocomplete state
  const [activeAutocompleteField, setActiveAutocompleteField] = useState<
    'barcode' | 'name' | null
  >(null);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  // Unified modal prompt for missing Expiry Date and/or Prompt-Name for new unknown items
  const [pendingScanModal, setPendingScanModal] = useState<{
    barcode: string;
    entry: CatalogEntry | null;
    needsName: boolean;
    needsExpiry: boolean;
    batchNumber: string;
    qty: number;
    source: 'camera' | 'pda' | 'manual';
  } | null>(null);
  const [modalNameValue, setModalNameValue] = useState('');
  const [modalCategoryValue, setModalCategoryValue] = useState(defaultCategory || 'other');
  const [modalShelfValue, setModalShelfValue] = useState('');
  const [modalExpiryValue, setModalExpiryValue] = useState('');
  const [modalError, setModalError] = useState('');

  const barcodeRef = useRef<HTMLInputElement | null>(null);
  const expiryRef = useRef<HTMLInputElement | null>(null);
  const qtyRef = useRef<HTMLInputElement | null>(null);
  const formContainerRef = useRef<HTMLFormElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Auto-start embedded camera if permission was already granted
  useEffect(() => {
    let cancelled = false;
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' as PermissionName })
        .then((status) => {
          if (!cancelled && status.state === 'granted') {
            setCameraActive(true);
          }
        })
        .catch(() => {
          // Permissions query unsupported on this browser
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  // Scope items for Owner (optional toggle between "My Counts" and "All Team")
  const scopedItems = useMemo(() => {
    if (!isOwner || ownerScope === 'all') return items;
    return items.filter(
      (item) =>
        item.countedById === currentUserId ||
        (item.userBreakdown[currentUserName] ?? 0) > 0
    );
  }, [isOwner, ownerScope, items, currentUserId, currentUserName]);

  // Pre-built high-speed multilingual catalog index
  const catalogIndex = useMemo(() => buildCatalogSearchIndex(catalog), [catalog]);

  const activeQuery =
    activeAutocompleteField === 'barcode'
      ? barcodeInput
      : activeAutocompleteField === 'name'
        ? nameInput
        : '';

  const suggestions = useMemo(() => {
    if (!activeAutocompleteField || activeQuery.trim().length < 2) {
      if (
        activeAutocompleteField === 'name' &&
        /[\u0600-\u06FF]/.test(activeQuery.trim()) &&
        activeQuery.trim().length >= 1
      ) {
        return searchCatalogIndex(catalogIndex, activeQuery, 8);
      }
      return [];
    }
    return searchCatalogIndex(catalogIndex, activeQuery, 8);
  }, [activeAutocompleteField, activeQuery, catalogIndex]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  };

  // Sync catalog match when IndexedDB catalog finishes loading or restored barcode matches
  useEffect(() => {
    const raw = barcodeInput.trim();
    if (!raw) {
      setRecognizedEntry(null);
      return;
    }
    const parsed = parseGs1Barcode(raw);
    const lookupCode = parsed.barcode || raw;
    const matchedEntry = lookupCode ? lookupCatalogEntry(catalog, lookupCode) : null;
    setRecognizedEntry(matchedEntry);
    if (matchedEntry && !nameEditedManually && !nameInput.trim()) {
      setNameInput(formatCatalogDisplayName(matchedEntry, locale));
      setAutoFilledFromMemory(true);
    }
    if (matchedEntry?.shelf && !shelfEditedManually && !shelfInput.trim()) {
      setShelfInput(matchedEntry.shelf);
    }
  }, [
    catalog,
    barcodeInput,
    locale,
    nameEditedManually,
    nameInput,
    shelfEditedManually,
    shelfInput,
  ]);

  // Auto-save every draft keystroke & filter state to localStorage + lifecycle flush
  const latestDraftRef = useRef<QuickCountDraft>({
    sessionId,
    userId: currentUserId,
    userName: currentUserName,
    barcodeInput,
    nameInput,
    categoryInput,
    categoryEditedManually,
    shelfInput,
    shelfEditedManually,
    expiryInput,
    batchInput,
    nameEditedManually,
    qtyInput,
    searchQuery,
    categoryFilter,
    pdaAutoAdd,
    updatedAt: Date.now(),
  });

  useEffect(() => {
    const draft: QuickCountDraft = {
      sessionId,
      userId: currentUserId,
      userName: currentUserName,
      barcodeInput,
      nameInput,
      categoryInput,
      categoryEditedManually,
      shelfInput,
      shelfEditedManually,
      expiryInput,
      batchInput,
      nameEditedManually,
      qtyInput,
      searchQuery,
      categoryFilter,
      pdaAutoAdd,
      updatedAt: Date.now(),
    };
    latestDraftRef.current = draft;
    saveQuickCountDraft(draft);
  }, [
    sessionId,
    currentUserId,
    currentUserName,
    barcodeInput,
    nameInput,
    categoryInput,
    categoryEditedManually,
    shelfInput,
    shelfEditedManually,
    expiryInput,
    batchInput,
    nameEditedManually,
    qtyInput,
    searchQuery,
    categoryFilter,
    pdaAutoAdd,
  ]);

  useEffect(() => {
    const flushDraftNow = () => {
      saveQuickCountDraft({
        ...latestDraftRef.current,
        updatedAt: Date.now(),
      });
    };
    window.addEventListener('pagehide', flushDraftNow);
    window.addEventListener('beforeunload', flushDraftNow);
    return () => {
      flushDraftNow();
      window.removeEventListener('pagehide', flushDraftNow);
      window.removeEventListener('beforeunload', flushDraftNow);
    };
  }, []);

  useEffect(() => {
    if (!categoryEditedManually && !recognizedEntry) {
      setCategoryInput(defaultCategory || 'other');
    }
  }, [defaultCategory, categoryEditedManually, recognizedEntry]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        formContainerRef.current &&
        !formContainerRef.current.contains(event.target as Node)
      ) {
        setActiveAutocompleteField(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleBarcodeChange = (value: string) => {
    setBarcodeInput(value);
    setFormError('');
    setActiveAutocompleteField('barcode');
    setHighlightedIdx(0);

    const parsed = parseGs1Barcode(value);
    const lookupCode = parsed.barcode || value.trim();
    const matchedEntry = lookupCode ? lookupCatalogEntry(catalog, lookupCode) : null;
    setRecognizedEntry(matchedEntry);

    if (matchedEntry && !nameEditedManually) {
      setNameInput(formatCatalogDisplayName(matchedEntry, locale));
      setAutoFilledFromMemory(true);
    } else if (!nameEditedManually) {
      setNameInput('');
      setAutoFilledFromMemory(false);
    }

    if (!categoryEditedManually) {
      if (matchedEntry?.category) {
        setCategoryInput(resolveCategoryId(matchedEntry.category, categories));
      } else {
        setCategoryInput(defaultCategory || 'other');
      }
    }

    if (!shelfEditedManually) {
      setShelfInput(matchedEntry?.shelf ?? '');
    }

    if (parsed.batchNumber) {
      setBatchInput(parsed.batchNumber);
    } else if (!parsed.isGs1) {
      setBatchInput('');
    }

    if (requireExpiryDate && parsed.isGs1 && parsed.expiryDate) {
      setExpiryInput(parsed.expiryDate);
      setGs1Detected(true);
    } else if (parsed.isGs1 && parsed.expiryDate) {
      setGs1Detected(true);
    } else {
      setGs1Detected(false);
    }
  };

  const handleSelectSuggestion = (entry: CatalogEntry) => {
    setBarcodeInput(entry.barcode);
    setNameInput(formatCatalogDisplayName(entry, locale));
    setRecognizedEntry(entry);
    setNameEditedManually(false);
    setAutoFilledFromMemory(true);
    setCategoryInput(
      entry.category
        ? resolveCategoryId(entry.category, categories)
        : defaultCategory || 'other'
    );
    setCategoryEditedManually(false);
    if (!shelfEditedManually) {
      setShelfInput(entry.shelf ?? '');
    }
    setActiveAutocompleteField(null);
    setFormError('');

    if (requireExpiryDate && !expiryInput) {
      setShowDetailedEntry(true);
      window.setTimeout(() => expiryRef.current?.focus(), 0);
    } else if (showDetailedEntry) {
      qtyRef.current?.focus();
    } else {
      barcodeRef.current?.focus();
    }
  };

  const parsedQty = Math.max(1, Number.parseInt(qtyInput, 10) || 1);

  const handleAdjustFormQty = (delta: number) => {
    const next = Math.max(1, parsedQty + delta);
    setQtyInput(String(next));
  };

  const resetEntryForm = () => {
    const nextDefaultCat = defaultCategory || 'other';
    // Keep manually entered shelf sticky across sequential scans on the same shelf
    const nextShelf = shelfEditedManually ? shelfInput : '';
    const nextShelfEdited = shelfEditedManually && Boolean(shelfInput.trim());

    setBarcodeInput('');
    setNameInput('');
    setCategoryInput(nextDefaultCat);
    setCategoryEditedManually(false);
    setShelfInput(nextShelf);
    setShelfEditedManually(nextShelfEdited);
    setExpiryInput('');
    setBatchInput('');
    setNameEditedManually(false);
    setAutoFilledFromMemory(false);
    setRecognizedEntry(null);
    setGs1Detected(false);
    setQtyInput('1');
    setFormError('');
    setActiveAutocompleteField(null);
    saveQuickCountDraft({
      sessionId,
      userId: currentUserId,
      userName: currentUserName,
      barcodeInput: '',
      nameInput: '',
      categoryInput: nextDefaultCat,
      categoryEditedManually: false,
      shelfInput: nextShelf,
      shelfEditedManually: nextShelfEdited,
      expiryInput: '',
      batchInput: '',
      nameEditedManually: false,
      qtyInput: '1',
      searchQuery,
      categoryFilter,
      pdaAutoAdd,
      updatedAt: Date.now(),
    });
    barcodeRef.current?.focus();
  };

  const finalizeScanOrAdd = (
    barcode: string,
    itemName: string,
    qtyToAdd: number,
    expiryDate: string,
    batchNumber: string,
    source: 'camera' | 'pda' | 'manual',
    category?: string,
    shelf?: string
  ) => {
    unlockAudio();
    const result = onScanOrAdd(
      barcode,
      itemName,
      qtyToAdd,
      expiryDate,
      batchNumber,
      category,
      shelf
    );
    if (result.status === 'added') {
      const label = result.item.name
        ? `${result.item.name} (${result.item.barcode})`
        : result.item.barcode;
      const shelfSuffix = result.item.shelf
        ? ` · ${strings.form.shelfLabel}: ${result.item.shelf}`
        : '';
      const message =
        source === 'pda' && qtyToAdd === 1
          ? `${strings.form.pdaAutoScannedMsg(label)}${shelfSuffix}`
          : `${strings.form.addedMessage(qtyToAdd, label)}${shelfSuffix}`;
      if (source !== 'manual') {
        setLastScannedFeedback(message);
      }
      setEditingItemId(null);
      showToast(message);
    } else {
      const dupLabel = itemName ? `${itemName} (${barcode})` : barcode;
      const dupMsg = `⚠️ ${strings.duplicate.barcodeTitle}: ${dupLabel}`;
      if (source !== 'manual') {
        setLastScannedFeedback(dupMsg);
      }
      showToast(dupMsg);
    }
    if (source === 'manual') {
      resetEntryForm();
    }
  };

  const submitEntry = () => {
    const raw = barcodeInput.trim();
    if (!raw) {
      setFormError(strings.form.barcodeRequired);
      barcodeRef.current?.focus();
      return;
    }

    const parsed = parseGs1Barcode(raw);
    const cleanBarcode = parsed.barcode || raw;
    const matchedEntry = lookupCatalogEntry(catalog, cleanBarcode);
    const catalogDisplayName = matchedEntry
      ? formatCatalogDisplayName(matchedEntry, locale)
      : '';
    const effectiveName = nameInput.trim() || catalogDisplayName;
    const effectiveExpiry = requireExpiryDate
      ? expiryInput.trim() || parsed.expiryDate
      : '';
    const effectiveBatch = batchInput.trim() || parsed.batchNumber;

    if (requireExpiryDate && !effectiveExpiry) {
      setShowDetailedEntry(true);
      setFormError(strings.form.expiryRequired);
      window.setTimeout(() => expiryRef.current?.focus(), 0);
      return;
    }

    const effectiveCategory = categoryEditedManually
      ? categoryInput
      : matchedEntry?.category
        ? resolveCategoryId(matchedEntry.category, categories)
        : categoryInput || defaultCategory || 'other';

    const effectiveShelf =
      (shelfEditedManually ? shelfInput.trim().slice(0, 80) : '') ||
      matchedEntry?.shelf?.trim() ||
      shelfInput.trim().slice(0, 80);

    const alreadyInSession = items.some(
      (item) =>
        item.barcode === cleanBarcode &&
        (!requireExpiryDate || item.expiryDate === effectiveExpiry)
    );

    if (
      unknownItemMode === 'prompt-name' &&
      !matchedEntry &&
      !effectiveName &&
      !alreadyInSession
    ) {
      setModalNameValue('');
      setModalCategoryValue(effectiveCategory);
      setModalShelfValue(effectiveShelf);
      setModalExpiryValue(effectiveExpiry);
      setModalError('');
      setPendingScanModal({
        barcode: cleanBarcode,
        entry: null,
        needsName: true,
        needsExpiry: false,
        batchNumber: effectiveBatch,
        qty: parsedQty,
        source: 'manual',
      });
      return;
    }

    finalizeScanOrAdd(
      cleanBarcode,
      effectiveName,
      parsedQty,
      effectiveExpiry,
      effectiveBatch,
      'manual',
      effectiveCategory,
      effectiveShelf
    );
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitEntry();
  };

  const processHardwareOrCameraScan = (
    scannedRaw: string,
    source: 'camera' | 'pda'
  ) => {
    if (pendingScanModal !== null) {
      setPendingScanModal(null);
    }

    const parsed = parseGs1Barcode(scannedRaw);
    const cleanBarcode = parsed.barcode || scannedRaw.trim();
    if (!cleanBarcode) return;

    const matchedEntry = lookupCatalogEntry(catalog, cleanBarcode);
    const displayName = matchedEntry
      ? formatCatalogDisplayName(matchedEntry, locale)
      : '';
    const autoCategory = matchedEntry?.category
      ? resolveCategoryId(matchedEntry.category, categories)
      : defaultCategory || 'other';
    const autoShelf =
      (shelfEditedManually ? shelfInput.trim().slice(0, 80) : '') ||
      matchedEntry?.shelf?.trim() ||
      '';

    if (source === 'pda') {
      if (!pdaAutoAdd) {
        setBarcodeInput(cleanBarcode);
        setNameInput(displayName);
        setRecognizedEntry(matchedEntry);
        setNameEditedManually(false);
        setAutoFilledFromMemory(Boolean(matchedEntry));
        setCategoryInput(autoCategory);
        setCategoryEditedManually(false);
        setShelfInput(autoShelf);
        if (!shelfEditedManually) {
          setShelfEditedManually(false);
        }
        setExpiryInput(requireExpiryDate ? parsed.expiryDate : '');
        setBatchInput(parsed.batchNumber);
        setGs1Detected(parsed.isGs1);
        setActiveAutocompleteField(null);
        showToast(
          strings.form.pdaAutoScannedMsg(displayName || cleanBarcode)
        );
        return;
      }
    }

    const effectiveExpiry = requireExpiryDate ? parsed.expiryDate : '';
    const alreadyInSession = items.some(
      (item) =>
        item.barcode === cleanBarcode &&
        (!requireExpiryDate || !effectiveExpiry || item.expiryDate === effectiveExpiry)
    );

    const needsExpiry = requireExpiryDate && !parsed.expiryDate;
    const needsName =
      unknownItemMode === 'prompt-name' && !matchedEntry && !alreadyInSession;

    if (needsExpiry || needsName) {
      setModalNameValue('');
      setModalCategoryValue(autoCategory);
      setModalShelfValue(autoShelf);
      setModalExpiryValue('');
      setModalError('');
      setPendingScanModal({
        barcode: cleanBarcode,
        entry: matchedEntry,
        needsName,
        needsExpiry,
        batchNumber: parsed.batchNumber,
        qty: 1,
        source,
      });
      return;
    }

    finalizeScanOrAdd(
      cleanBarcode,
      displayName,
      1,
      effectiveExpiry,
      parsed.batchNumber,
      source,
      autoCategory,
      autoShelf
    );
  };

  const pdaHandlerRef = useRef(processHardwareOrCameraScan);
  pdaHandlerRef.current = processHardwareOrCameraScan;

  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;
    let resetTimer: number | null = null;

    const clearBuffer = () => {
      buffer = '';
      lastKeyTime = 0;
      if (resetTimer) {
        window.clearTimeout(resetTimer);
        resetTimer = null;
      }
    };

    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (pendingScanModal !== null || confirmClearOpen) {
        return;
      }

      const activeEl = document.activeElement;
      const isEditableFocused =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;

      if (isEditableFocused) {
        return;
      }

      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      const now = Date.now();
      if (lastKeyTime && now - lastKeyTime > 140) {
        buffer = '';
      }

      if (event.key === 'Enter' || event.key === 'Tab') {
        if (buffer.trim().length >= 4) {
          event.preventDefault();
          const scanned = buffer;
          clearBuffer();
          pdaHandlerRef.current(scanned, 'pda');
        } else {
          clearBuffer();
        }
        return;
      }

      if (event.key === 'GroupSeparator' || event.keyCode === 29) {
        buffer += '\u001d';
        lastKeyTime = now;
        return;
      }

      if (event.key.length === 1) {
        buffer += event.key;
        lastKeyTime = now;
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(clearBuffer, 350);
      }
    };

    const handleCustomPdaEvent = (event: Event) => {
      if (pendingScanModal !== null) return;
      const custom = event as CustomEvent<{ barcode?: string; data?: string; code?: string } | string>;
      const detail = custom.detail;
      const raw =
        typeof detail === 'string'
          ? detail
          : detail?.barcode || detail?.data || detail?.code || '';
      if (raw && raw.trim().length >= 3) {
        pdaHandlerRef.current(raw.trim(), 'pda');
      }
    };

    const handlePostMessage = (event: MessageEvent) => {
      if (pendingScanModal !== null) return;
      const payload = event.data;
      if (
        payload &&
        typeof payload === 'object' &&
        (payload.type === 'PDA_SCAN' || payload.type === 'BARCODE_SCAN')
      ) {
        const raw = String(payload.barcode || payload.data || payload.code || '').trim();
        if (raw.length >= 3) {
          pdaHandlerRef.current(raw, 'pda');
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('pdaScan', handleCustomPdaEvent);
    window.addEventListener('barcodeScanned', handleCustomPdaEvent);
    window.addEventListener('scannerData', handleCustomPdaEvent);
    window.addEventListener('message', handlePostMessage);

    return () => {
      clearBuffer();
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('pdaScan', handleCustomPdaEvent);
      window.removeEventListener('barcodeScanned', handleCustomPdaEvent);
      window.removeEventListener('scannerData', handleCustomPdaEvent);
      window.removeEventListener('message', handlePostMessage);
    };
  }, [pendingScanModal, confirmClearOpen]);

  const closePendingScanModal = () => {
    setPendingScanModal(null);
    setModalNameValue('');
    setModalCategoryValue(defaultCategory || 'other');
    setModalShelfValue('');
    setModalExpiryValue('');
    setModalError('');
  };

  const handleConfirmPendingScan = (event: FormEvent) => {
    event.preventDefault();
    if (!pendingScanModal) return;

    const expiry = pendingScanModal.needsExpiry ? modalExpiryValue.trim() : '';
    if (pendingScanModal.needsExpiry && !expiry) {
      setModalError(strings.form.expiryRequired);
      return;
    }

    const name = pendingScanModal.needsName
      ? modalNameValue.trim()
      : pendingScanModal.entry
        ? formatCatalogDisplayName(pendingScanModal.entry, locale)
        : '';

    finalizeScanOrAdd(
      pendingScanModal.barcode,
      name,
      pendingScanModal.qty,
      expiry,
      pendingScanModal.batchNumber,
      pendingScanModal.source,
      modalCategoryValue,
      modalShelfValue.trim().slice(0, 80)
    );
    closePendingScanModal();
  };

  const handleSkipUnknownNameInModal = () => {
    if (!pendingScanModal) return;

    const expiry = pendingScanModal.needsExpiry ? modalExpiryValue.trim() : '';
    if (pendingScanModal.needsExpiry && !expiry) {
      setModalError(strings.form.expiryRequired);
      return;
    }

    finalizeScanOrAdd(
      pendingScanModal.barcode,
      '',
      pendingScanModal.qty,
      expiry,
      pendingScanModal.batchNumber,
      pendingScanModal.source,
      modalCategoryValue,
      modalShelfValue.trim().slice(0, 80)
    );
    closePendingScanModal();
  };

  const handleToggleCamera = () => {
    unlockAudio();
    setLastScannedFeedback(null);
    setCameraActive((prev) => !prev);
  };

  const handleExportUserCsv = () => {
    const exportedCount = exportUserCsv(
      items,
      clientName,
      currentUserName,
      locale,
      requireExpiryDate,
      categories,
      catalog
    );
    if (exportedCount === 0) {
      showToast(strings.toolbar.noUserItemsMessage);
      return;
    }
    const safeClient =
      clientName
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, '_') || 'Client';
    const safeUser =
      currentUserName
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, '_') || 'User';
    showToast(strings.toolbar.exportedUserMessage(`${safeClient}_${safeUser}.xlsx`));
  };

  const handleExportConsolidatedCsv = () => {
    if (items.length === 0) return;
    exportConsolidatedSessionCsv(
      items,
      clientName,
      locale,
      requireExpiryDate,
      categories,
      catalog
    );
    showToast(strings.toolbar.exportedConsolidatedMessage);
  };

  const handleConfirmClear = () => {
    onClearAll();
    setConfirmClearOpen(false);
    showToast(strings.toolbar.clearedMessage);
  };

  const handleAutocompleteKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (suggestions.length === 0) {
      if (event.key === 'Enter' && event.currentTarget.id === 'quick-barcode') {
        event.preventDefault();
        submitEntry();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === 'Escape') {
      setActiveAutocompleteField(null);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (
        event.currentTarget.id === 'quick-barcode' &&
        (barcodeInput.trim().length >= 8 || parseGs1Barcode(barcodeInput).isGs1)
      ) {
        setActiveAutocompleteField(null);
        submitEntry();
      } else {
        const chosen = suggestions[highlightedIdx] ?? suggestions[0];
        if (chosen) {
          handleSelectSuggestion(chosen);
        }
      }
    }
  };

  const totalUnits = scopedItems.reduce((sum, item) => sum + item.quantity, 0);
  const latestItem = scopedItems.reduce<CountedItem | null>(
    (latest, current) =>
      !latest || current.updatedAt > latest.updatedAt ? current : latest,
    null
  );

  const normalizedSearch = normalizeSearchText(searchQuery);
  const filteredItems = scopedItems.filter((item) => {
    if (
      categoryFilter !== 'all' &&
      resolveCategoryId(item.category, categories) !== categoryFilter
    ) {
      return false;
    }
    if (!normalizedSearch) return true;
    const itemShelf =
      item.shelf?.trim() || lookupCatalogEntry(catalog, item.barcode)?.shelf || '';
    return (
      item.barcode.toLowerCase().includes(normalizedSearch) ||
      normalizeSearchText(item.name).includes(normalizedSearch) ||
      normalizeSearchText(itemShelf).includes(normalizedSearch) ||
      normalizeSearchText(item.countedByName).includes(normalizedSearch) ||
      item.expiryDate.toLowerCase().includes(normalizedSearch) ||
      (item.batchNumber ?? '').toLowerCase().includes(normalizedSearch)
    );
  });

  const activeTopItemId = scopedItems[0]?.id ?? latestItem?.id ?? null;

  return (
    <div className="space-y-3">
      {/* 1. Embedded Live Camera Barcode Scanner (Always Docked at Top of Screen) */}
      <InlineBarcodeScanner
        isActive={cameraActive}
        onToggleActive={handleToggleCamera}
        strings={strings.camera}
        lastScannedFeedback={lastScannedFeedback}
        onScan={(code) => processHardwareOrCameraScan(code, 'camera')}
      />

      {/* Live Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-3.5 py-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <CheckCircle2
              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label={strings.camera.close}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 2. Compact Bar Directly Between Camera & List: Totals + Quick Barcode/Shelf + Search + .xlsx Export */}
      <form
        ref={formContainerRef}
        onSubmit={handleFormSubmit}
        noValidate
        className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3 sm:p-3.5 space-y-2.5 relative"
      >
        {/* Top Row: Compact Totals + Quick Shelf + Quick Barcode + Detailed Entry Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Totals Readout */}
          <div className="flex items-center gap-3 px-2.5 py-1.5 rounded-xl bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200/80 dark:border-neutral-800 shrink-0">
            <div className="text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">
                {strings.stats.totalSkus}:{' '}
              </span>
              <span className="font-mono tabular-nums font-bold text-neutral-950 dark:text-white">
                {scopedItems.length}
              </span>
            </div>
            <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">
              |
            </span>
            <div className="text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">
                {strings.stats.totalUnits}:{' '}
              </span>
              <span className="font-mono tabular-nums font-bold text-[#D94B02] dark:text-[#FE8F45]">
                {totalUnits}
              </span>
            </div>
          </div>

          {/* Sticky Shelf Quick Input */}
          <div className="relative w-28 sm:w-36 shrink-0">
            <MapPin
              className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="quick-shelf"
              type="text"
              maxLength={80}
              aria-label={strings.form.shelfInputLabel}
              value={shelfInput}
              onChange={(e) => {
                const val = e.target.value;
                setShelfInput(val);
                setShelfEditedManually(Boolean(val.trim()));
              }}
              placeholder={strings.form.shelfLabel}
              className="w-full h-10 ps-8 pe-7 text-xs sm:text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
            />
            {shelfInput && (
              <button
                type="button"
                onClick={() => {
                  setShelfInput('');
                  setShelfEditedManually(false);
                }}
                aria-label={strings.list.clearShelfAria}
                className="min-h-[32px] min-w-[28px] inline-flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 absolute top-1/2 -translate-y-1/2 end-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Quick Manual Barcode / Catalog Entry */}
          <div className="flex items-center gap-1.5 flex-1 min-w-[190px]">
            <input
              ref={barcodeRef}
              id="quick-barcode"
              type="text"
              inputMode="text"
              dir="ltr"
              autoComplete="off"
              aria-label={strings.form.barcodeLabel}
              value={barcodeInput}
              onFocus={() => setActiveAutocompleteField('barcode')}
              onChange={(e) => handleBarcodeChange(e.target.value)}
              onKeyDown={handleAutocompleteKeyDown}
              placeholder={strings.form.barcodePlaceholder}
              className="flex-1 min-w-0 h-10 px-3 text-xs sm:text-sm font-mono tabular-nums font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
            />
            <button
              type="submit"
              aria-label={strings.form.submitButton}
              className="h-10 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{strings.form.submitButton}</span>
            </button>
          </div>

          {/* Toggle Detailed Manual Fields */}
          <button
            type="button"
            onClick={() => setShowDetailedEntry((prev) => !prev)}
            aria-expanded={showDetailedEntry}
            className="h-10 px-2.5 inline-flex items-center justify-center gap-1 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-200 hover:border-[#F75D08] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{strings.form.manualEntryToggle}</span>
            {showDetailedEntry ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs font-medium text-rose-800 dark:text-rose-200"
          >
            {formError}
          </div>
        )}

        {/* Optional Expanded Manual / Catalog Entry Fields */}
        {showDetailedEntry && (
          <div className="pt-2.5 border-t border-neutral-200 dark:border-neutral-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{strings.form.pdaReadyBadge}</span>
              </span>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pdaAutoAdd}
                  onChange={(e) => setPdaAutoAdd(e.target.checked)}
                  className="w-4 h-4 accent-[#F75D08] rounded cursor-pointer"
                />
                <span>{strings.form.pdaAutoAddLabel}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
              {/* Item Name Search / Input */}
              <div className={requireExpiryDate ? 'md:col-span-4' : 'md:col-span-5'}>
                <label
                  htmlFor="quick-name"
                  className="block text-xs font-bold text-neutral-800 dark:text-neutral-200 mb-1"
                >
                  {strings.form.nameLabel}
                </label>
                <input
                  id="quick-name"
                  type="text"
                  autoComplete="off"
                  value={nameInput}
                  onFocus={() => setActiveAutocompleteField('name')}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setNameEditedManually(true);
                    setAutoFilledFromMemory(false);
                    setActiveAutocompleteField('name');
                    setHighlightedIdx(0);
                  }}
                  onKeyDown={handleAutocompleteKeyDown}
                  placeholder={strings.form.namePlaceholder}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
                {autoFilledFromMemory && (
                  <p className="mt-1 text-[11px] font-medium text-[#C84600] dark:text-[#FE8F45]">
                    {strings.form.nameAutoFilledHint}
                  </p>
                )}
                {gs1Detected && (
                  <p className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    {strings.form.gs1DetectedHint}
                    {batchInput ? ` · ${strings.form.batchLabel}: ${batchInput}` : ''}
                  </p>
                )}
              </div>

              {/* Category */}
              <div className={requireExpiryDate ? 'md:col-span-3' : 'md:col-span-3'}>
                <label
                  htmlFor="quick-category"
                  className="flex items-center gap-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200 mb-1"
                >
                  <Tags className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                  <span>{strings.form.categoryLabel}</span>
                </label>
                <select
                  id="quick-category"
                  value={categoryInput}
                  onChange={(e) => {
                    setCategoryInput(e.target.value);
                    setCategoryEditedManually(true);
                  }}
                  className="w-full h-10 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {locale === 'ar' ? cat.nameAr : cat.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              {/* Conditional Expiry */}
              {requireExpiryDate && (
                <div className="md:col-span-2">
                  <label
                    htmlFor="quick-expiry"
                    className="flex items-center gap-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200 mb-1"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                    <span>{strings.form.expiryLabel}</span>
                  </label>
                  <input
                    ref={expiryRef}
                    id="quick-expiry"
                    type="date"
                    dir="ltr"
                    value={expiryInput}
                    onChange={(e) => {
                      setExpiryInput(e.target.value);
                      setFormError('');
                    }}
                    className="w-full h-10 px-2.5 text-xs sm:text-sm font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>
              )}

              {/* Quantity Stepper */}
              <div className={requireExpiryDate ? 'md:col-span-3' : 'md:col-span-4'}>
                <label
                  htmlFor="quick-qty"
                  className="block text-xs font-bold text-neutral-800 dark:text-neutral-200 mb-1"
                >
                  {strings.form.qtyLabel}
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAdjustFormQty(-1)}
                    aria-label={strings.form.decreaseQty}
                    className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-white hover:border-[#F75D08] transition-colors cursor-pointer"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <input
                    ref={qtyRef}
                    id="quick-qty"
                    type="number"
                    min={1}
                    inputMode="numeric"
                    dir="ltr"
                    value={qtyInput}
                    onChange={(e) => setQtyInput(e.target.value)}
                    onBlur={() => {
                      if (!qtyInput || Number.parseInt(qtyInput, 10) < 1) {
                        setQtyInput('1');
                      }
                    }}
                    className="w-full h-10 px-2 text-center text-sm font-bold font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjustFormQty(1)}
                    aria-label={strings.form.increaseQty}
                    className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-white hover:border-[#F75D08] transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Instant Multilingual Autocomplete Dropdown */}
        {activeAutocompleteField && suggestions.length > 0 && (
          <div
            role="listbox"
            aria-label={strings.form.autocompleteHint(suggestions.length)}
            className="rounded-2xl border border-[#F75D08]/40 bg-white dark:bg-[#0E0E0E] shadow-xl overflow-hidden divide-y divide-neutral-200 dark:divide-neutral-800"
          >
            <div className="px-3.5 py-2 bg-neutral-50 dark:bg-[#141414] text-xs font-bold text-[#C84600] dark:text-[#FE8F45] flex items-center justify-between">
              <span>{strings.form.autocompleteHint(suggestions.length)}</span>
              <button
                type="button"
                onClick={() => setActiveAutocompleteField(null)}
                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/70">
              {suggestions.map((entry, idx) => {
                const isActive = idx === highlightedIdx;
                return (
                  <button
                    key={entry.barcode}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSuggestion(entry);
                    }}
                    className={`w-full px-4 py-2 text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F75D08]/10'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {entry.nameAr && (
                        <div className="text-sm font-bold text-neutral-950 dark:text-white truncate">
                          {entry.nameAr}
                        </div>
                      )}
                      {entry.nameEn && (
                        <div
                          dir="ltr"
                          className="text-xs font-medium text-neutral-600 dark:text-neutral-400 truncate text-start"
                        >
                          {entry.nameEn}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
                        {entry.shelf && (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{entry.shelf}</span>
                          </span>
                        )}
                        <span
                          dir="ltr"
                          className="font-mono tabular-nums font-bold text-neutral-800 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-md"
                        >
                          {entry.barcode}
                        </span>
                      </div>
                      {entry.category && (
                        <span className="text-[11px] font-semibold text-[#C84600] dark:text-[#FE8F45]">
                          {formatCategoryLabel(entry.category, categories, locale)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Second Row: Quick Search + Scope Switch + .xlsx Export Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <div className="relative flex-1 min-w-[180px]">
            <Search
              className="w-4 h-4 text-neutral-400 dark:text-neutral-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={strings.toolbar.searchPlaceholder}
              className="w-full h-10 ps-9 pe-9 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={strings.toolbar.clearSearch}
                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 absolute top-1/2 -translate-y-1/2 end-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {isOwner && (
            <div className="inline-flex rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setOwnerScope('all')}
                className={`min-h-[34px] px-2.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ownerScope === 'all'
                    ? 'bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {strings.list.allTeamScope}
              </button>
              <button
                type="button"
                onClick={() => setOwnerScope('mine')}
                className={`min-h-[34px] px-2.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ownerScope === 'mine'
                    ? 'bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {strings.list.myItemsScope}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleExportUserCsv}
            disabled={items.length === 0}
            className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
            <span>{strings.toolbar.exportUserCsv(currentUserName)}</span>
          </button>

          {isOwner && (
            <>
              <button
                type="button"
                onClick={handleExportConsolidatedCsv}
                disabled={items.length === 0}
                className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                <span>{strings.toolbar.exportConsolidatedCsv}</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                disabled={items.length === 0}
                aria-label={strings.toolbar.clearAll}
                className="h-10 px-2.5 inline-flex items-center justify-center gap-1 text-xs font-semibold rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{strings.toolbar.clearAll}</span>
              </button>
            </>
          )}
        </div>

        {/* Category Filter Bar */}
        {scopedItems.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[32px] px-2.5 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
              }`}
            >
              {strings.list.allCategoriesFilter} ({scopedItems.length})
            </button>
            {categories.map((cat) => {
              const countForCat = scopedItems.filter(
                (item) => resolveCategoryId(item.category, categories) === cat.id
              ).length;
              const selected = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[32px] px-2.5 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
                  }`}
                >
                  {locale === 'ar' ? cat.nameAr : cat.nameEn}
                  {countForCat > 0 ? ` (${countForCat})` : ''}
                </button>
              );
            })}
          </div>
        )}
      </form>

      {/* 3. Non-Blocking Duplicate Barcode Banner Above List (Does Not Cover Camera or List) */}
      <DuplicateAlertModal
        prompt={duplicatePrompt}
        strings={strings.duplicate}
        canEditManualTotal={duplicateCanEditManual}
        onIncrementBarcode={onIncrementDuplicateBarcode}
        onSaveManualQty={onSaveManualDuplicateQty}
        onMergeByName={onMergeDuplicateByName}
        onSaveSeparate={onSaveSeparateDuplicateByName}
        onCancel={onDismissDuplicatePrompt}
      />

      {/* Non-Blocking Inline Unknown Item / Expiry Prompt Above List */}
      {pendingScanModal && (
        <form
          onSubmit={handleConfirmPendingScan}
          noValidate
          className="bg-white dark:bg-[#141414] border-2 border-[#F75D08]/75 rounded-2xl p-3.5 sm:p-4 space-y-3 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              {pendingScanModal.needsName ? (
                <Tag className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
              ) : (
                <Calendar className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white truncate">
                  {pendingScanModal.needsName
                    ? strings.form.newItemModalTitle
                    : strings.form.expiryModalTitle}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                  <span dir="ltr" className="font-mono tabular-nums font-bold">
                    {pendingScanModal.barcode}
                  </span>
                  {pendingScanModal.entry
                    ? ` · ${formatCatalogDisplayName(pendingScanModal.entry, locale)}`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closePendingScanModal}
              aria-label={strings.form.expiryModalCancel}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {modalError && (
            <div
              role="alert"
              className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs font-medium text-rose-800 dark:text-rose-200"
            >
              {modalError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            {pendingScanModal.needsName && (
              <div className="sm:col-span-5">
                <input
                  id="pending-scan-name"
                  type="text"
                  autoFocus
                  aria-label={strings.form.newItemNameLabel}
                  value={modalNameValue}
                  onChange={(e) => {
                    setModalNameValue(e.target.value);
                    setModalError('');
                  }}
                  placeholder={strings.form.newItemNamePlaceholder}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
              </div>
            )}

            <div className={pendingScanModal.needsName ? 'sm:col-span-3' : 'sm:col-span-4'}>
              <input
                id="pending-scan-shelf"
                type="text"
                maxLength={80}
                aria-label={strings.form.newItemShelfLabel}
                value={modalShelfValue}
                onChange={(e) => setModalShelfValue(e.target.value)}
                placeholder={strings.form.shelfInputPlaceholder}
                className="w-full h-10 px-3 text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
              />
            </div>

            <div className={pendingScanModal.needsName ? 'sm:col-span-4' : 'sm:col-span-4'}>
              <select
                id="pending-scan-category"
                aria-label={strings.form.newItemCategoryLabel}
                value={modalCategoryValue}
                onChange={(e) => setModalCategoryValue(e.target.value)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {locale === 'ar' ? cat.nameAr : cat.nameEn}
                  </option>
                ))}
              </select>
            </div>

            {pendingScanModal.needsExpiry && (
              <div className="sm:col-span-4">
                <input
                  id="pending-scan-expiry"
                  type="date"
                  dir="ltr"
                  required
                  autoFocus={!pendingScanModal.needsName}
                  aria-label={strings.form.newItemExpiryHintLabel}
                  value={modalExpiryValue}
                  onChange={(e) => {
                    setModalExpiryValue(e.target.value);
                    setModalError('');
                  }}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="min-h-[42px] px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>
                {pendingScanModal.needsName
                  ? strings.form.newItemSaveWithNameBtn
                  : strings.form.expiryModalSave}
              </span>
            </button>

            {pendingScanModal.needsName && (
              <button
                type="button"
                onClick={handleSkipUnknownNameInModal}
                className="min-h-[42px] px-3.5 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-xl border border-[#D94B02]/40 dark:border-[#F75D08]/50 bg-[#F75D08]/10 text-[#C84600] dark:text-[#FE8F45] hover:bg-[#F75D08]/20 cursor-pointer"
              >
                <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{strings.form.newItemSkipBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={closePendingScanModal}
              className="min-h-[42px] px-3.5 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 cursor-pointer"
            >
              {strings.form.expiryModalCancel}
            </button>
          </div>
        </form>
      )}

      {/* Inline Clear Confirmation Dialog (Owner Only) */}
      {isOwner && confirmClearOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="clear-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h3
              id="clear-confirm-title"
              className="text-lg font-bold text-neutral-950 dark:text-white"
            >
              {strings.toolbar.clearConfirmTitle}
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {strings.toolbar.clearConfirmBody}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="min-h-[44px] px-4 text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                {strings.toolbar.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="min-h-[44px] px-4 text-sm font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                {strings.toolbar.clearConfirmAction}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Immediate Counted Items List Below Camera & Totals Bar (Latest Scanned Pinned at Top) */}
      {scopedItems.length === 0 ? (
        <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 sm:p-10 text-center">
          <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white mb-2">
            {strings.list.emptyTitle}
          </h3>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
            {strings.list.emptyBody}
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-neutral-600 dark:text-neutral-400">
          {strings.list.noSearchResults}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredItems.map((item, idx) => {
            const breakdownText = formatUserBreakdown(
              item.userBreakdown,
              item.countedByName,
              item.quantity
            );
            const hasOtherUsers =
              Object.entries(item.userBreakdown).some(
                ([uName, qty]) => uName !== currentUserName && qty > 0
              ) ||
              (Object.keys(item.userBreakdown).length === 0 &&
                item.countedByName !== currentUserName);

            const canEditItem = isOwner || !hasOtherUsers;
            const isDuplicateTarget =
              duplicatePrompt?.type === 'barcode'
                ? duplicatePrompt.itemId === item.id
                : duplicatePrompt?.type === 'name'
                  ? duplicatePrompt.existingItem.id === item.id
                  : false;
            const isActiveTopItem = item.id === activeTopItemId && idx === 0;
            const isEditingRow = canEditItem && editingItemId === item.id;

            const resolvedItemShelf =
              item.shelf?.trim() || lookupCatalogEntry(catalog, item.barcode)?.shelf?.trim() || '';
            const shelfDraftVal = itemShelfDrafts[item.id];
            const currentShelfVal =
              shelfDraftVal !== undefined ? shelfDraftVal : resolvedItemShelf;
            const isShelfDirty =
              shelfDraftVal !== undefined && shelfDraftVal.trim() !== resolvedItemShelf;

            const qtyDisplayVal = itemQtyDrafts[item.id] ?? String(item.quantity);

            const commitCardShelf = () => {
              const draft = itemShelfDrafts[item.id];
              if (draft === undefined) return;
              const cleaned = draft.trim().slice(0, 80);
              setItemShelfDrafts((prev) => {
                const next = { ...prev };
                delete next[item.id];
                return next;
              });
              if (cleaned !== resolvedItemShelf) {
                onUpdateItemShelf(item.id, cleaned);
              }
            };

            const commitQtyDraft = () => {
              const draft = itemQtyDrafts[item.id];
              if (draft === undefined) return;
              const parsed = Number.parseInt(draft, 10);
              setItemQtyDrafts((prev) => {
                const next = { ...prev };
                delete next[item.id];
                return next;
              });
              if (!Number.isNaN(parsed) && parsed >= 1 && parsed !== item.quantity) {
                onUpdateItemQty(item.id, parsed);
              }
            };

            const toggleRowEdit = (focusTarget: 'name' | 'shelf' = 'name') => {
              if (!canEditItem) return;
              if (isEditingRow && editFocusField === focusTarget) {
                commitCardShelf();
                setEditingItemId(null);
              } else {
                setEditFocusField(focusTarget);
                setEditingItemId(item.id);
              }
            };

            return (
              <article
                key={item.id}
                className={`rounded-2xl p-3.5 sm:p-4 transition-colors ${
                  isDuplicateTarget
                    ? 'bg-amber-50/75 dark:bg-amber-950/25 border-2 border-amber-500 dark:border-amber-400 shadow-sm'
                    : isActiveTopItem
                      ? 'bg-white dark:bg-[#141414] border-2 border-[#F75D08]/75 shadow-sm'
                      : 'bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800'
                }`}
              >
                {isDuplicateTarget ? (
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-amber-300 mb-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{strings.duplicate.barcodeTitle}</span>
                  </div>
                ) : isActiveTopItem ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#C84600] dark:text-[#FE8F45] mb-2">
                    <PackageCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{strings.list.latestActiveLabel}</span>
                  </div>
                ) : null}

                {/* Same-Row Layout: Item Details (Click to Edit Name/Shelf) + (- / Qty / +) */}
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                  {/* Clickable Item Details: Name + Barcode + Shelf + Metadata */}
                  <div className="flex-1 min-w-[200px]">
                    {canEditItem ? (
                      <button
                        type="button"
                        onClick={() => toggleRowEdit('name')}
                        aria-expanded={isEditingRow}
                        title={strings.list.tapToEditHint}
                        className="w-full text-start rounded-xl px-2 py-1.5 -mx-2 -my-1 hover:bg-neutral-100/80 dark:hover:bg-neutral-900/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white truncate">
                            {item.name || strings.list.unnamedItem}
                          </span>
                          <Pencil
                            className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 shrink-0"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                          <span
                            dir="ltr"
                            className="font-mono tabular-nums font-bold text-neutral-800 dark:text-neutral-200"
                          >
                            {item.barcode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#C84600] dark:text-[#FE8F45]">
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {resolvedItemShelf
                                ? `${strings.list.shelfLabel}: ${resolvedItemShelf}`
                                : strings.list.tapToSetShelf}
                            </span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatCategoryLabel(item.category, categories, locale)}</span>
                          {requireExpiryDate && item.expiryDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span dir="ltr" className="font-mono tabular-nums">
                                {item.expiryDate}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{breakdownText}</span>
                          </span>
                        </div>
                      </button>
                    ) : (
                      <div className="space-y-1">
                        <div className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white break-words">
                          {item.name || strings.list.unnamedItem}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                          <span
                            dir="ltr"
                            className="font-mono tabular-nums font-bold text-neutral-800 dark:text-neutral-200"
                          >
                            {item.barcode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{resolvedItemShelf || '—'}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatCategoryLabel(item.category, categories, locale)}</span>
                          {requireExpiryDate && item.expiryDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span dir="ltr" className="font-mono tabular-nums">
                                {item.expiryDate}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{breakdownText}</span>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Same-Row Quantity Stepper (- / Numeric Input / +) + Owner Delete */}
                  <div className="flex items-center gap-1.5 shrink-0 ms-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setItemQtyDrafts((prev) => {
                          if (!(item.id in prev)) return prev;
                          const next = { ...prev };
                          delete next[item.id];
                          return next;
                        });
                        onUpdateItemQty(item.id, Math.max(1, item.quantity - 1));
                      }}
                      disabled={!canEditItem || item.quantity <= 1}
                      aria-label={strings.list.decreaseItemQty}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-white hover:border-[#F75D08] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08]"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      dir="ltr"
                      disabled={!canEditItem}
                      aria-label={strings.list.itemQuantityAria}
                      value={qtyDisplayVal}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setItemQtyDrafts((prev) => ({ ...prev, [item.id]: raw }));
                        const val = Number.parseInt(raw, 10);
                        if (!Number.isNaN(val) && val >= 1) {
                          onUpdateItemQty(item.id, val);
                        }
                      }}
                      onBlur={commitQtyDraft}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitQtyDraft();
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-16 sm:w-20 h-[44px] text-center text-base sm:text-lg font-bold font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white disabled:opacity-65 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setItemQtyDrafts((prev) => {
                          if (!(item.id in prev)) return prev;
                          const next = { ...prev };
                          delete next[item.id];
                          return next;
                        });
                        onUpdateItemQty(item.id, item.quantity + 1);
                      }}
                      disabled={!canEditItem}
                      aria-label={strings.list.increaseItemQty}
                      className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
                        isActiveTopItem
                          ? 'bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 hover:bg-[#BE4000] dark:hover:bg-[#FE8F45]'
                          : 'border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-white hover:border-[#F75D08]'
                      }`}
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`${strings.list.deleteItemAria} ${item.barcode}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Tap-to-Edit Panel (Name + Shelf + Category) Without Closing Camera */}
                {isEditingRow && (
                  <div className="pt-3 mt-3 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                        {strings.list.editNameAria}
                      </label>
                      <input
                        type="text"
                        autoFocus={editFocusField === 'name'}
                        value={item.name}
                        onChange={(e) => onUpdateItemName(item.id, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitCardShelf();
                            setEditingItemId(null);
                          }
                        }}
                        aria-label={strings.list.editNameAria}
                        placeholder={strings.list.unnamedItem}
                        className="w-full h-10 px-3 text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                        {strings.list.shelfLabel}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus={editFocusField === 'shelf'}
                          maxLength={80}
                          value={currentShelfVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItemShelfDrafts((prev) => ({
                              ...prev,
                              [item.id]: val,
                            }));
                          }}
                          onBlur={commitCardShelf}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitCardShelf();
                              setEditingItemId(null);
                            }
                          }}
                          placeholder={strings.list.shelfPlaceholder}
                          aria-label={strings.list.editShelfAria}
                          className="w-full h-10 px-3 text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                        />
                        {isShelfDirty && (
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              commitCardShelf();
                            }}
                            aria-label={strings.list.editShelfAria}
                            className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-xl bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 cursor-pointer"
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                        {strings.list.categoryLabel}
                      </label>
                      <select
                        value={resolveCategoryId(item.category, categories)}
                        onChange={(e) => onUpdateItemCategory(item.id, e.target.value)}
                        aria-label={strings.list.editCategoryAria}
                        className="w-full h-10 px-2.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {locale === 'ar' ? cat.nameAr : cat.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => {
                          commitCardShelf();
                          setEditingItemId(null);
                        }}
                        className="w-full h-10 px-3 inline-flex items-center justify-center text-xs font-bold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 whitespace-nowrap cursor-pointer"
                      >
                        {strings.list.doneEditing}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

    </div>
  );
}
