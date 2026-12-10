import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Building2,
  Calendar,
  Check,
  Clock,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MapPin,
  Minus,
  Pill,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Tags,
  Trash2,
  Upload,
  UserCheck,
  UserMinus,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { formatCategoryLabel, resolveCategoryId } from '../data/categories';
import { StocktakingStrings } from '../data/stocktakingStrings';
import {
  AppUser,
  CatalogEntry,
  CategoryOption,
  ItemCatalog,
  Locale,
  StocktakeSession,
  UnknownItemMode,
  UserRole,
} from '../types/stocktaking';
import {
  downloadSampleCatalogCsv,
  exportFullCatalogCsv,
  parseCatalogImportFile,
} from '../utils/catalogDb';
import {
  buildCatalogSearchIndex,
  lookupCatalogEntry,
  searchCatalogIndex,
} from '../utils/catalogSearch';
import {
  ConsolidatedExternalRow,
  exportConsolidatedSessionCsv,
  exportMergedExternalCsv,
  exportUserCsv,
  formatUserBreakdown,
  parseUserCountFile,
} from '../utils/csv';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  OwnerInviteRecord,
  addCoOwnerEmail,
  removeCoOwnerInvite,
  resetPasswordByEmail,
  toggleCoOwnerInviteStatus,
} from '../utils/firebase';
import { formatRemainingCountdown } from '../utils/storage';

interface OwnerDashboardProps {
  strings: StocktakingStrings['ownerDashboard'];
  locale: Locale;
  users: AppUser[];
  currentOwner: AppUser;
  sessions: StocktakeSession[];
  activeSession: StocktakeSession | null;
  categories: CategoryOption[];
  onCreateSession: (
    clientName: string,
    requireExpiryDate: boolean,
    unknownItemMode: UnknownItemMode,
    defaultCategory: string
  ) => void;
  onUpdateActiveSessionSettings: (
    clientName: string,
    requireExpiryDate: boolean,
    unknownItemMode: UnknownItemMode,
    defaultCategory: string
  ) => void;
  onOpenSession: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onFinishAndArchiveSession: () => void;
  onAddUser: (name: string, role: UserRole, pin: string) => void;
  onUpdateUser: (
    userId: string,
    updates: { name?: string; pin?: string; isActive?: boolean }
  ) => void;
  onDeleteUser: (userId: string) => void;
  onOwnerUpdateItem: (
    itemId: string,
    updates: {
      name?: string;
      category?: string;
      shelf?: string;
      expiryDate?: string;
      quantity?: number;
    }
  ) => void;
  onOwnerDeleteItem: (itemId: string) => void;
  onApplyConsolidatedToActive: (rows: ConsolidatedExternalRow[]) => void;
  catalog: ItemCatalog;
  onImportCatalogEntries: (
    entries: CatalogEntry[],
    onProgress?: (saved: number, total: number) => void
  ) => Promise<void>;
  onUpdateCatalogEntryCategory: (barcode: string, nextCategory: string) => void;
  onUpdateCatalogEntriesShelf: (barcodes: string[], nextShelf: string) => void;
  onAddCustomCategory: (nameAr: string, nameEn: string) => boolean;
  onDeleteCustomCategory: (categoryId: string) => void;
  onClearImportedCatalog: () => Promise<void>;
  onResetCatalog: () => Promise<void>;
  ownerInvites: OwnerInviteRecord[];
  isFirebaseOwnerSignedIn: boolean;
  onOwnerInvitesChange: (next: OwnerInviteRecord[]) => void;
}

type DashboardSubTab = 'sessions' | 'review' | 'catalog' | 'users' | 'exports';

export function OwnerDashboard({
  strings,
  locale,
  users,
  currentOwner,
  sessions,
  activeSession,
  categories,
  onCreateSession,
  onUpdateActiveSessionSettings,
  onOpenSession,
  onDeleteSession,
  onFinishAndArchiveSession,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onOwnerUpdateItem,
  onOwnerDeleteItem,
  onApplyConsolidatedToActive,
  catalog,
  onImportCatalogEntries,
  onUpdateCatalogEntryCategory,
  onUpdateCatalogEntriesShelf,
  onAddCustomCategory,
  onDeleteCustomCategory,
  onClearImportedCatalog,
  onResetCatalog,
  ownerInvites,
  isFirebaseOwnerSignedIn,
  onOwnerInvitesChange,
}: OwnerDashboardProps) {
  const [subTab, setSubTab] = useState<DashboardSubTab>('sessions');

  // --- Sessions, Expiry, Unknown Item Mode & Default Category State ---
  const [newClientName, setNewClientName] = useState('');
  const [newRequireExpiry, setNewRequireExpiry] = useState(false);
  const [newUnknownItemMode, setNewUnknownItemMode] =
    useState<UnknownItemMode>('skip-name');
  const [newDefaultCategory, setNewDefaultCategory] = useState('medications');

  const [editClientName, setEditClientName] = useState(
    activeSession?.clientName ?? ''
  );
  const [editRequireExpiry, setEditRequireExpiry] = useState(
    activeSession?.requireExpiryDate ?? false
  );
  const [editUnknownItemMode, setEditUnknownItemMode] =
    useState<UnknownItemMode>(activeSession?.unknownItemMode ?? 'skip-name');
  const [editDefaultCategory, setEditDefaultCategory] = useState(
    activeSession?.defaultCategory ?? 'medications'
  );
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [lastSyncedSessionId, setLastSyncedSessionId] = useState<string | null>(
    activeSession?.id ?? null
  );
  if ((activeSession?.id ?? null) !== lastSyncedSessionId) {
    setLastSyncedSessionId(activeSession?.id ?? null);
    setEditClientName(activeSession?.clientName ?? '');
    setEditRequireExpiry(activeSession?.requireExpiryDate ?? false);
    setEditUnknownItemMode(activeSession?.unknownItemMode ?? 'skip-name');
    setEditDefaultCategory(activeSession?.defaultCategory ?? 'medications');
    setSettingsSavedMsg('');
  }

  // --- Review & Fix Errors State ---
  const [reviewUserFilter, setReviewUserFilter] = useState('all');
  const [reviewCategoryFilter, setReviewCategoryFilter] = useState('all');
  const [reviewSearch, setReviewSearch] = useState('');
  const [reviewShelfDrafts, setReviewShelfDrafts] = useState<Record<string, string>>({});

  // --- Users & Passwords State ---
  const [newOwnerSecret, setNewOwnerSecret] = useState('');
  const [showNewOwnerSecret, setShowNewOwnerSecret] = useState(false);
  const [revealOwnerSecret, setRevealOwnerSecret] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('counter');
  const [newUserPin, setNewUserPin] = useState('');
  const [showNewUserPin, setShowNewUserPin] = useState(false);
  const [userEdits, setUserEdits] = useState<
    Record<string, { name: string; pin: string }>
  >({});
  const [revealedPins, setRevealedPins] = useState<Record<string, boolean>>({});
  const [userError, setUserError] = useState('');
  const [userFeedback, setUserFeedback] = useState('');

  // --- Co-Owner Email Invites State ---
  const [coOwnerEmail, setCoOwnerEmail] = useState('');
  const [coOwnerName, setCoOwnerName] = useState('');
  const [coOwnerPassword, setCoOwnerPassword] = useState('');
  const [showCoOwnerPassword, setShowCoOwnerPassword] = useState(false);
  const [coOwnerSubmitting, setCoOwnerSubmitting] = useState(false);
  const [resettingEmail, setResettingEmail] = useState<string | null>(null);

  // --- External Merge State ---
  const [uploadedRows, setUploadedRows] = useState<ConsolidatedExternalRow[]>([]);
  const [uploadedFileCount, setUploadedFileCount] = useState(0);
  const [exportFeedback, setExportFeedback] = useState('');
  const [exportError, setExportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- Catalog Database & Category Manager State ---
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('all');
  const [catalogShelfFilter, setCatalogShelfFilter] = useState('all');
  const [selectedCatalogBarcodes, setSelectedCatalogBarcodes] = useState<Set<string>>(
    () => new Set()
  );
  const [bulkShelfInput, setBulkShelfInput] = useState('');
  const [shelfDrafts, setShelfDrafts] = useState<Record<string, string>>({});
  const [catalogFeedback, setCatalogFeedback] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [catalogImporting, setCatalogImporting] = useState(false);
  const [catalogImportProgress, setCatalogImportProgress] = useState<{
    saved: number;
    total: number;
  } | null>(null);
  const catalogFileInputRef = useRef<HTMLInputElement | null>(null);

  const [newCatAr, setNewCatAr] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [catMsg, setCatMsg] = useState('');
  const [catErr, setCatErr] = useState('');

  const catalogEntries = useMemo(() => Object.values(catalog), [catalog]);
  const catalogIndex = useMemo(() => buildCatalogSearchIndex(catalog), [catalog]);
  const catalogStats = useMemo(() => {
    let builtin = 0;
    let imported = 0;
    let learned = 0;
    for (const entry of catalogEntries) {
      if (entry.source === 'builtin') builtin += 1;
      else if (entry.source === 'imported') imported += 1;
      else learned += 1;
    }
    return {
      total: catalogEntries.length,
      builtin,
      imported,
      learned,
    };
  }, [catalogEntries]);

  const distinctCatalogShelves = useMemo(() => {
    const shelfSet = new Set<string>();
    for (const entry of catalogEntries) {
      const s = entry.shelf?.trim();
      if (s) shelfSet.add(s);
    }
    return Array.from(shelfSet).sort((a, b) =>
      a.localeCompare(b, locale === 'ar' ? 'ar' : 'en', { numeric: true })
    );
  }, [catalogEntries, locale]);

  const catalogSearchResults = useMemo(() => {
    const matchesShelfFilter = (entry: CatalogEntry) => {
      if (catalogShelfFilter === 'all') return true;
      if (catalogShelfFilter === 'no-shelf') return !entry.shelf?.trim();
      return (entry.shelf?.trim() ?? '') === catalogShelfFilter;
    };

    const q = catalogSearch.trim();
    if (!q) {
      if (catalogCategoryFilter === 'all' && catalogShelfFilter === 'all') {
        return catalogEntries.slice(0, 50);
      }
      const filtered: CatalogEntry[] = [];
      for (let i = 0; i < catalogEntries.length; i += 1) {
        const entry = catalogEntries[i];
        if (
          catalogCategoryFilter !== 'all' &&
          resolveCategoryId(entry.category, categories) !== catalogCategoryFilter
        ) {
          continue;
        }
        if (!matchesShelfFilter(entry)) continue;
        filtered.push(entry);
        if (filtered.length >= 50) break;
      }
      return filtered;
    }

    if (catalogCategoryFilter === 'all' && catalogShelfFilter === 'all') {
      return searchCatalogIndex(catalogIndex, q, 50);
    }
    return searchCatalogIndex(catalogIndex, q, 400)
      .filter((entry) => {
        if (
          catalogCategoryFilter !== 'all' &&
          resolveCategoryId(entry.category, categories) !== catalogCategoryFilter
        ) {
          return false;
        }
        return matchesShelfFilter(entry);
      })
      .slice(0, 50);
  }, [
    catalogSearch,
    catalogCategoryFilter,
    catalogShelfFilter,
    catalogEntries,
    catalogIndex,
    categories,
  ]);

  const selectedVisibleCount = useMemo(
    () =>
      catalogSearchResults.filter((entry) => selectedCatalogBarcodes.has(entry.barcode))
        .length,
    [catalogSearchResults, selectedCatalogBarcodes]
  );

  const allVisibleSelected =
    catalogSearchResults.length > 0 &&
    selectedVisibleCount === catalogSearchResults.length;

  const toggleSelectCatalogBarcode = (barcode: string) => {
    setSelectedCatalogBarcodes((prev) => {
      const next = new Set(prev);
      if (next.has(barcode)) next.delete(barcode);
      else next.add(barcode);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedCatalogBarcodes((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const entry of catalogSearchResults) {
          next.delete(entry.barcode);
        }
      } else {
        for (const entry of catalogSearchResults) {
          next.add(entry.barcode);
        }
      }
      return next;
    });
  };

  const commitInlineShelf = (entry: CatalogEntry) => {
    const draftVal = shelfDrafts[entry.barcode];
    if (draftVal === undefined) return;
    const cleanShelf = draftVal.trim().slice(0, 80);
    setShelfDrafts((prev) => {
      const next = { ...prev };
      delete next[entry.barcode];
      return next;
    });
    if ((entry.shelf ?? '') === cleanShelf) return;
    onUpdateCatalogEntriesShelf([entry.barcode], cleanShelf);
    setCatalogError('');
    setCatalogFeedback(strings.catalog.shelfUpdatedMsg);
  };

  const handleApplyBulkShelf = (targetBarcodes: string[], rawShelf: string) => {
    const cleanShelf = rawShelf.trim().slice(0, 80);
    setCatalogError('');
    setCatalogFeedback('');
    if (!cleanShelf) {
      setCatalogError(strings.catalog.bulkShelfRequiredErr);
      return;
    }
    if (targetBarcodes.length === 0) return;
    onUpdateCatalogEntriesShelf(targetBarcodes, cleanShelf);
    setShelfDrafts((prev) => {
      const next = { ...prev };
      for (const code of targetBarcodes) {
        delete next[code];
      }
      return next;
    });
    setCatalogFeedback(
      strings.catalog.bulkShelfAppliedMsg(targetBarcodes.length, cleanShelf)
    );
  };

  const handleClearBulkShelf = () => {
    const targetBarcodes = Array.from(selectedCatalogBarcodes);
    setCatalogError('');
    setCatalogFeedback('');
    if (targetBarcodes.length === 0) return;
    onUpdateCatalogEntriesShelf(targetBarcodes, '');
    setShelfDrafts((prev) => {
      const next = { ...prev };
      for (const code of targetBarcodes) {
        delete next[code];
      }
      return next;
    });
    setCatalogFeedback(strings.catalog.bulkShelfClearedMsg(targetBarcodes.length));
  };

  const handleImportCatalogFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setCatalogError('');
    setCatalogFeedback('');
    setCatalogImporting(true);
    setCatalogImportProgress(null);
    try {
      const parsed = await parseCatalogImportFile(file);
      if (parsed.length === 0) {
        setCatalogError(strings.catalog.importError);
        return;
      }
      setCatalogImportProgress({ saved: 0, total: parsed.length });
      await onImportCatalogEntries(parsed, (saved, total) => {
        setCatalogImportProgress({ saved, total });
      });
      setCatalogFeedback(strings.catalog.importSuccess(parsed.length));
    } catch {
      setCatalogError(strings.catalog.importError);
    } finally {
      setCatalogImporting(false);
      setCatalogImportProgress(null);
    }
  };

  const handleClearImportedCatalogClick = async () => {
    setCatalogError('');
    setCatalogFeedback('');
    await onClearImportedCatalog();
    setCatalogFeedback(strings.catalog.clearedImportedSuccess);
  };

  const handleResetCatalogClick = async () => {
    setCatalogError('');
    setCatalogFeedback('');
    await onResetCatalog();
    setCatalogFeedback(strings.catalog.resetCatalogSuccess);
  };

  const activeItems = activeSession?.items ?? [];

  // Users who have counted items in the active session
  const userSummaryList = useMemo(() => {
    const map = new Map<string, { skus: number; units: number }>();
    for (const item of activeItems) {
      const entries = Object.entries(item.userBreakdown).filter(([, q]) => q > 0);
      if (entries.length === 0) {
        const cur = map.get(item.countedByName) ?? { skus: 0, units: 0 };
        map.set(item.countedByName, {
          skus: cur.skus + 1,
          units: cur.units + item.quantity,
        });
      } else {
        for (const [uName, uQty] of entries) {
          const cur = map.get(uName) ?? { skus: 0, units: 0 };
          map.set(uName, {
            skus: cur.skus + 1,
            units: cur.units + uQty,
          });
        }
      }
    }
    return Array.from(map.entries()).map(([userName, counts]) => ({
      userName,
      ...counts,
    }));
  }, [activeItems]);

  const handleAddCategorySubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanAr = newCatAr.trim();
    const cleanEn = newCatEn.trim();
    setCatErr('');
    setCatMsg('');
    if (!cleanAr && !cleanEn) {
      setCatErr(strings.catalog.categoryRequiredErr);
      return;
    }
    const added = onAddCustomCategory(cleanAr || cleanEn, cleanEn || cleanAr);
    if (!added) {
      setCatErr(strings.catalog.categoryDuplicateErr);
      return;
    }
    setNewCatAr('');
    setNewCatEn('');
    setCatMsg(strings.catalog.categoryAddedMsg);
  };

  const filteredReviewItems = useMemo(() => {
    const query = reviewSearch.trim().toLowerCase();
    return activeItems.filter((item) => {
      if (reviewUserFilter !== 'all') {
        const hasBreakdown = (item.userBreakdown[reviewUserFilter] ?? 0) > 0;
        if (!hasBreakdown && item.countedByName !== reviewUserFilter) {
          return false;
        }
      }
      if (
        reviewCategoryFilter !== 'all' &&
        resolveCategoryId(item.category, categories) !== reviewCategoryFilter
      ) {
        return false;
      }
      if (!query) return true;
      const resolvedShelf =
        item.shelf?.trim() || lookupCatalogEntry(catalog, item.barcode)?.shelf?.trim() || '';
      return (
        item.barcode.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        resolvedShelf.toLowerCase().includes(query) ||
        item.countedByName.toLowerCase().includes(query) ||
        item.expiryDate.toLowerCase().includes(query)
      );
    });
  }, [
    activeItems,
    reviewUserFilter,
    reviewCategoryFilter,
    reviewSearch,
    categories,
    catalog,
  ]);

  const handleCreateSessionSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newClientName.trim();
    if (!trimmed) return;
    onCreateSession(
      trimmed,
      newRequireExpiry,
      newUnknownItemMode,
      newDefaultCategory
    );
    setNewClientName('');
  };

  const handleSaveActiveSettings = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = editClientName.trim();
    if (!trimmed || !activeSession) return;
    onUpdateActiveSessionSettings(
      trimmed,
      editRequireExpiry,
      editUnknownItemMode,
      editDefaultCategory
    );
    setSettingsSavedMsg(strings.sessions.savedSettingsToast);
  };

  const handleUpdateOwnerCode = (event: FormEvent) => {
    event.preventDefault();
    const clean = newOwnerSecret.trim();
    if (!clean) {
      setUserError(strings.users.validationPassword);
      return;
    }
    onUpdateUser(currentOwner.id, { pin: clean });
    setNewOwnerSecret('');
    setUserError('');
    setUserFeedback(strings.users.ownerCodeUpdated);
  };

  const handleResetOwnerCodeToDefault = () => {
    onUpdateUser(currentOwner.id, { pin: '0000' });
    setNewOwnerSecret('');
    setUserError('');
    setUserFeedback(strings.users.resetOwnerCodeSuccess);
  };

  const handleResetOwnerEmailPassword = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    setUserError('');
    setUserFeedback('');
    setResettingEmail(cleanEmail);
    try {
      await resetPasswordByEmail(cleanEmail);
      setUserFeedback(strings.users.resetPasswordSentMsg(cleanEmail));
    } catch {
      setUserError(strings.users.resetPasswordErrorMsg);
    } finally {
      setResettingEmail(null);
    }
  };

  const handleAddCoOwnerSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleanEmail = coOwnerEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setUserError(strings.users.coOwnerValidationEmail);
      return;
    }
    if (coOwnerPassword.trim() && coOwnerPassword.trim().length < 6) {
      setUserError(strings.users.validationPassword);
      return;
    }

    setUserError('');
    setUserFeedback('');
    setCoOwnerSubmitting(true);
    try {
      const result = await addCoOwnerEmail({
        email: cleanEmail,
        displayName: coOwnerName.trim(),
        initialPassword: coOwnerPassword.trim() || undefined,
      });

      const nextList = [
        result.invite,
        ...ownerInvites.filter((item) => item.inviteId !== result.invite.inviteId),
      ];
      onOwnerInvitesChange(nextList);

      setCoOwnerEmail('');
      setCoOwnerName('');
      setCoOwnerPassword('');

      if (!result.syncedToCloud) {
        setUserFeedback(strings.users.coOwnerAddedLocalWarning);
      } else if (result.authAccountStatus === 'created-and-verified-sent') {
        setUserFeedback(strings.users.coOwnerAddedWithPassMsg(cleanEmail));
      } else if (result.authAccountStatus === 'already-exists') {
        setUserFeedback(strings.users.coOwnerAddedAlreadyRegisteredMsg(cleanEmail));
      } else {
        setUserFeedback(strings.users.coOwnerAddedGoogleOnlyMsg(cleanEmail));
      }
    } catch (err) {
      setUserError(err instanceof Error ? err.message : strings.users.coOwnerValidationEmail);
    } finally {
      setCoOwnerSubmitting(false);
    }
  };

  const handleToggleCoOwner = async (invite: OwnerInviteRecord) => {
    const nextActive = !invite.isActive;
    await toggleCoOwnerInviteStatus(invite.inviteId, nextActive);
    onOwnerInvitesChange(
      ownerInvites.map((item) =>
        item.inviteId === invite.inviteId ? { ...item, isActive: nextActive } : item
      )
    );
  };

  const handleRemoveCoOwner = async (inviteId: string) => {
    await removeCoOwnerInvite(inviteId);
    onOwnerInvitesChange(ownerInvites.filter((item) => item.inviteId !== inviteId));
  };

  const handleAddUserSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = newUserName.trim();
    const cleanPin = newUserPin.trim();
    if (!cleanName) {
      setUserError(strings.users.validationName);
      return;
    }
    if (!cleanPin) {
      setUserError(strings.users.validationPassword);
      return;
    }
    if (users.some((u) => u.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      setUserError(strings.users.validationDuplicate);
      return;
    }

    onAddUser(cleanName, newUserRole, cleanPin);
    setNewUserName('');
    setNewUserPin('');
    setNewUserRole('counter');
    setUserError('');
    setUserFeedback(strings.users.savedMessage);
  };

  const handleSaveUserRow = (user: AppUser) => {
    const draft = userEdits[user.id];
    if (!draft) return;
    const cleanName = draft.name.trim();
    const cleanPin = draft.pin.trim();
    if (!cleanName) {
      setUserError(strings.users.validationName);
      return;
    }
    if (!cleanPin) {
      setUserError(strings.users.validationPassword);
      return;
    }
    if (
      users.some(
        (u) =>
          u.id !== user.id &&
          u.name.trim().toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      setUserError(strings.users.validationDuplicate);
      return;
    }
    onUpdateUser(user.id, { name: cleanName, pin: cleanPin });
    setUserEdits((prev) => {
      const next = { ...prev };
      delete next[user.id];
      return next;
    });
    setUserError('');
    setUserFeedback(strings.users.savedMessage);
  };

  const handleUploadExternalFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setExportError('');
    setExportFeedback('');

    const merged = new Map<string, ConsolidatedExternalRow>();
    let validFileCount = 0;

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const baseName = file.name.replace(/\.(xlsx|xls|csv|tsv|txt)$/i, '');
      const guessedUser = baseName.includes('_')
        ? baseName.split('_').slice(-1)[0]
        : baseName;
      const rows = await parseUserCountFile(file, guessedUser || `Device ${i + 1}`);
      if (rows.length > 0) validFileCount += 1;

      for (const row of rows) {
        const key = row.expiryDate
          ? `${row.barcode}::${row.expiryDate}`
          : row.barcode;
        const existing = merged.get(key);
        if (!existing) {
          merged.set(key, {
            barcode: row.barcode,
            name: row.name,
            shelf: row.shelf || undefined,
            category: row.category || undefined,
            expiryDate: row.expiryDate,
            totalQty: row.quantity,
            userBreakdown: { [row.userName]: row.quantity },
          });
        } else {
          existing.totalQty += row.quantity;
          if (!existing.name && row.name) existing.name = row.name;
          if (!existing.shelf && row.shelf) existing.shelf = row.shelf;
          if (!existing.category && row.category) existing.category = row.category;
          existing.userBreakdown[row.userName] =
            (existing.userBreakdown[row.userName] ?? 0) + row.quantity;
        }
      }
    }

    event.target.value = '';
    const result = Array.from(merged.values());
    if (result.length === 0) {
      setExportError(strings.exports.filesError);
      return;
    }
    setUploadedRows(result);
    setUploadedFileCount(validFileCount);
  };

  const uploadedTotalUnits = uploadedRows.reduce((sum, r) => sum + r.totalQty, 0);

  return (
    <div className="space-y-6">
      {/* Owner Dashboard Intro + Sub-Tabs */}
      <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F75D08]/10 border border-[#F75D08]/25 flex items-center justify-center shrink-0">
            <ShieldCheck
              className="w-6 h-6 text-[#C84600] dark:text-[#FE8F45]"
              aria-hidden="true"
            />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white">
              {strings.title}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
              {strings.subtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-1.5 p-1.5 rounded-xl bg-neutral-100 dark:bg-[#0A0A0A] border border-neutral-200 dark:border-neutral-800">
          {(
            [
              { id: 'sessions', label: strings.subTabs.sessions, icon: Building2 },
              { id: 'review', label: strings.subTabs.review, icon: Wrench },
              { id: 'catalog', label: strings.subTabs.catalog, icon: Database },
              { id: 'users', label: strings.subTabs.users, icon: Users },
              { id: 'exports', label: strings.subTabs.exports, icon: FileSpreadsheet },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const selected = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`min-h-[44px] px-3 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  selected
                    ? 'bg-white dark:bg-[#F75D08] text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: SESSIONS & EXPIRY DATE SETTINGS */}
      {subTab === 'sessions' && (
        <div className="space-y-6">
          {/* Active Session Settings Editor */}
          {activeSession ? (
            <form
              onSubmit={handleSaveActiveSettings}
              className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                  {strings.sessions.activeSessionSettingsTitle}
                </h3>
                <button
                  type="button"
                  onClick={onFinishAndArchiveSession}
                  className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.sessions.finishArchiveBtn}</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  {strings.sessions.clientLabel}
                </label>
                <input
                  type="text"
                  value={editClientName}
                  onChange={(e) => setEditClientName(e.target.value)}
                  className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  {strings.sessions.expiryModeLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEditRequireExpiry(true)}
                    className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      editRequireExpiry
                        ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                      <Calendar className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                      <span>{strings.sessions.withExpiryOption}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      {strings.sessions.withExpiryHint}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditRequireExpiry(false)}
                    className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      !editRequireExpiry
                        ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                      <Check className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                      <span>{strings.sessions.withoutExpiryOption}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      {strings.sessions.withoutExpiryHint}
                    </p>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  {strings.sessions.unknownItemModeLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditUnknownItemMode('skip-name');
                      setSettingsSavedMsg('');
                    }}
                    className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      editUnknownItemMode === 'skip-name'
                        ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                      <Zap className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                      <span>{strings.sessions.skipNameOption}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      {strings.sessions.skipNameHint}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditUnknownItemMode('prompt-name');
                      setSettingsSavedMsg('');
                    }}
                    className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      editUnknownItemMode === 'prompt-name'
                        ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                      <Tag className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                      <span>{strings.sessions.promptNameOption}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      {strings.sessions.promptNameHint}
                    </p>
                  </button>
                </div>
              </div>

              {/* Default Business Activity / Auto Category for Active Session */}
              <div className="space-y-2.5">
                <div className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                  {strings.sessions.defaultCategoryLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditDefaultCategory('medications');
                      setSettingsSavedMsg('');
                    }}
                    className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      editDefaultCategory === 'medications'
                        ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                      <Pill className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                      <span>{strings.sessions.pharmacyPresetLabel}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      {strings.sessions.pharmacyPresetHint}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditDefaultCategory('supermarket');
                      setSettingsSavedMsg('');
                    }}
                    className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      editDefaultCategory === 'supermarket'
                        ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                      <ShoppingBag className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                      <span>{strings.sessions.supermarketPresetLabel}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      {strings.sessions.supermarketPresetHint}
                    </p>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-0.5">
                  <label
                    htmlFor="edit-default-category"
                    className="text-xs font-medium text-neutral-600 dark:text-neutral-400 shrink-0"
                  >
                    {strings.sessions.customDefaultCategoryLabel}
                  </label>
                  <select
                    id="edit-default-category"
                    value={editDefaultCategory}
                    onChange={(e) => {
                      setEditDefaultCategory(e.target.value);
                      setSettingsSavedMsg('');
                    }}
                    className="sm:w-72 h-10 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {locale === 'ar' ? cat.nameAr : cat.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {settingsSavedMsg && (
                <div
                  role="status"
                  className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200"
                >
                  {settingsSavedMsg}
                </div>
              )}

              <button
                type="submit"
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{strings.sessions.saveSessionSettings}</span>
              </button>
            </form>
          ) : (
            <div className="p-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-sm font-medium text-amber-900 dark:text-amber-200">
              {strings.sessions.noActiveWarning}
            </div>
          )}

          {/* Create New Client Session */}
          <form
            onSubmit={handleCreateSessionSubmit}
            className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
              {strings.sessions.createTitle}
            </h3>

            <div>
              <label className="block text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200 mb-1.5">
                {strings.sessions.clientLabel}
              </label>
              <input
                type="text"
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder={strings.sessions.clientPlaceholder}
                className="w-full h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                {strings.sessions.expiryModeLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setNewRequireExpiry(true)}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    newRequireExpiry
                      ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="text-sm font-bold text-neutral-950 dark:text-white">
                    {strings.sessions.withExpiryOption}
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                    {strings.sessions.withExpiryHint}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setNewRequireExpiry(false)}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    !newRequireExpiry
                      ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="text-sm font-bold text-neutral-950 dark:text-white">
                    {strings.sessions.withoutExpiryOption}
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">
                    {strings.sessions.withoutExpiryHint}
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                {strings.sessions.unknownItemModeLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setNewUnknownItemMode('skip-name')}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    newUnknownItemMode === 'skip-name'
                      ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                    <Zap className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                    <span>{strings.sessions.skipNameOption}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                    {strings.sessions.skipNameHint}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setNewUnknownItemMode('prompt-name')}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    newUnknownItemMode === 'prompt-name'
                      ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                    <Tag className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                    <span>{strings.sessions.promptNameOption}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                    {strings.sessions.promptNameHint}
                  </p>
                </button>
              </div>
            </div>

            {/* Default Business Activity / Auto Category for New Session */}
            <div className="space-y-2.5">
              <div className="text-xs sm:text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                {strings.sessions.defaultCategoryLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setNewDefaultCategory('medications')}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    newDefaultCategory === 'medications'
                      ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                    <Pill className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                    <span>{strings.sessions.pharmacyPresetLabel}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                    {strings.sessions.pharmacyPresetHint}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setNewDefaultCategory('supermarket')}
                  className={`p-3.5 rounded-xl border text-start transition-colors cursor-pointer ${
                    newDefaultCategory === 'supermarket'
                      ? 'border-[#D94B02] dark:border-[#F75D08] bg-[#F75D08]/10'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-neutral-950 dark:text-white">
                    <ShoppingBag className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                    <span>{strings.sessions.supermarketPresetLabel}</span>
                  </div>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                    {strings.sessions.supermarketPresetHint}
                  </p>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-0.5">
                <label
                  htmlFor="new-default-category"
                  className="text-xs font-medium text-neutral-600 dark:text-neutral-400 shrink-0"
                >
                  {strings.sessions.customDefaultCategoryLabel}
                </label>
                <select
                  id="new-default-category"
                  value={newDefaultCategory}
                  onChange={(e) => setNewDefaultCategory(e.target.value)}
                  className="sm:w-72 h-10 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {locale === 'ar' ? cat.nameAr : cat.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-white dark:text-neutral-950 bg-neutral-950 dark:bg-white hover:opacity-90 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{strings.sessions.createButton}</span>
            </button>
          </form>

          {/* All Sessions & 7-Day Archive */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
              {strings.sessions.allSessionsTitle}
            </h3>

            {sessions.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-neutral-400 py-4 text-center">
                {strings.sessions.emptySessions}
              </p>
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => {
                  const isCurrent = session.id === activeSession?.id;
                  const units = session.items.reduce((s, i) => s + i.quantity, 0);
                  return (
                    <div
                      key={session.id}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isCurrent
                          ? 'border-[#F75D08] bg-[#F75D08]/[0.05]'
                          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                              {session.clientName}
                            </h4>
                            <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                              ·{' '}
                              {session.status === 'active'
                                ? strings.sessions.activeBadge
                                : strings.sessions.archivedBadge}
                              {' · '}
                              {formatCategoryLabel(session.defaultCategory, categories, locale)}
                              {' · '}
                              {session.requireExpiryDate
                                ? strings.sessions.withExpiryOption
                                : strings.sessions.withoutExpiryOption}
                              {' · '}
                              {session.unknownItemMode === 'prompt-name'
                                ? strings.sessions.promptNameOption
                                : strings.sessions.skipNameOption}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                            <span>
                              {new Date(session.createdAt).toLocaleDateString(
                                locale === 'ar' ? 'ar-JO' : 'en-US'
                              )}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {strings.sessions.skuCountLabel(session.items.length)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {strings.sessions.unitsCountLabel(units)}
                            </span>
                          </div>

                          {session.status === 'archived' && session.expiresAt && (
                            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {formatRemainingCountdown(session.expiresAt, locale)}
                              </span>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteSession(session.id)}
                          aria-label={`${strings.sessions.deleteSessionAria} ${session.clientName}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => onOpenSession(session.id)}
                          className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{strings.sessions.openSessionBtn}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: REVIEW ALL USER COUNTS & FIX MISTAKES */}
      {subTab === 'review' && (
        <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-neutral-950 dark:text-white">
              {strings.review.title}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1">
              {strings.review.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={reviewUserFilter}
              onChange={(e) => setReviewUserFilter(e.target.value)}
              aria-label={strings.review.filterByUserLabel}
              className="sm:w-56 h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
            >
              <option value="all">{strings.review.allUsersOption}</option>
              {users.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={reviewSearch}
                onChange={(e) => setReviewSearch(e.target.value)}
                placeholder={strings.review.searchPlaceholder}
                className="w-full h-11 ps-10 pe-4 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
              />
            </div>
          </div>

          {/* Review Category Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setReviewCategoryFilter('all')}
              className={`min-h-[36px] px-3 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                reviewCategoryFilter === 'all'
                  ? 'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
              }`}
            >
              {strings.review.allCategoriesFilter}
            </button>
            {categories.map((cat) => {
              const selected = reviewCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setReviewCategoryFilter(cat.id)}
                  className={`min-h-[36px] px-3 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
                  }`}
                >
                  {locale === 'ar' ? cat.nameAr : cat.nameEn}
                </button>
              );
            })}
          </div>

          {activeItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl">
              {strings.review.emptyItems}
            </div>
          ) : filteredReviewItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl">
              {strings.review.noMatches}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviewItems.map((item) => {
                const resolvedItemShelf =
                  item.shelf?.trim() ||
                  lookupCatalogEntry(catalog, item.barcode)?.shelf?.trim() ||
                  '';
                const draftShelfVal = reviewShelfDrafts[item.id];
                const currentReviewShelf =
                  draftShelfVal !== undefined ? draftShelfVal : resolvedItemShelf;
                const isReviewShelfDirty =
                  draftShelfVal !== undefined && draftShelfVal.trim() !== resolvedItemShelf;

                const commitReviewShelf = () => {
                  const draft = reviewShelfDrafts[item.id];
                  if (draft === undefined) return;
                  const cleaned = draft.trim().slice(0, 80);
                  setReviewShelfDrafts((prev) => {
                    const next = { ...prev };
                    delete next[item.id];
                    return next;
                  });
                  if (cleaned !== resolvedItemShelf) {
                    onOwnerUpdateItem(item.id, { shelf: cleaned });
                  }
                };

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] space-y-3"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                      <div
                        className={`${
                          activeSession?.requireExpiryDate
                            ? 'md:col-span-5'
                            : 'md:col-span-6'
                        } space-y-1.5`}
                      >
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            onOwnerUpdateItem(item.id, { name: e.target.value })
                          }
                          className="w-full h-10 px-3 text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                        />
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-2">
                          <span dir="ltr" className="font-mono tabular-nums">
                            {item.barcode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {strings.review.countedByLabel}:{' '}
                            {formatUserBreakdown(
                              item.userBreakdown,
                              item.countedByName,
                              item.quantity
                            )}
                          </span>
                          {resolvedItemShelf && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700 font-bold text-amber-900 dark:text-amber-200">
                              <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>
                                {strings.review.shelfLabel}: {resolvedItemShelf}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                          {strings.review.categoryLabel}
                        </label>
                        <select
                          value={resolveCategoryId(item.category, categories)}
                          onChange={(e) =>
                            onOwnerUpdateItem(item.id, { category: e.target.value })
                          }
                          className="w-full h-10 px-2.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {locale === 'ar' ? cat.nameAr : cat.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div
                        className={
                          activeSession?.requireExpiryDate
                            ? 'md:col-span-2'
                            : 'md:col-span-3'
                        }
                      >
                        <label className="block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                          {strings.review.shelfLabel}
                        </label>
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            maxLength={80}
                            value={currentReviewShelf}
                            onChange={(e) => {
                              const val = e.target.value;
                              setReviewShelfDrafts((prev) => ({
                                ...prev,
                                [item.id]: val,
                              }));
                            }}
                            onBlur={commitReviewShelf}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitReviewShelf();
                                e.currentTarget.blur();
                              }
                            }}
                            placeholder={strings.review.shelfPlaceholder}
                            className="w-full h-10 px-2.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                          />
                          {isReviewShelfDirty && (
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                commitReviewShelf();
                              }}
                              aria-label={strings.review.shelfLabel}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 cursor-pointer shrink-0"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {activeSession?.requireExpiryDate && (
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 mb-1">
                            {strings.review.expiryLabel}
                          </label>
                          <input
                            type="date"
                            dir="ltr"
                            value={item.expiryDate}
                            onChange={(e) =>
                              onOwnerUpdateItem(item.id, {
                                expiryDate: e.target.value,
                              })
                            }
                            className="w-full h-10 px-2 text-xs font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-200/70 dark:border-neutral-800/70">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOwnerUpdateItem(item.id, {
                              quantity: Math.max(1, item.quantity - 1),
                            })
                          }
                          disabled={item.quantity <= 1}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-100 disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>

                        <input
                          type="number"
                          min={1}
                          dir="ltr"
                          value={item.quantity}
                          onChange={(e) => {
                            const v = Number.parseInt(e.target.value, 10);
                            if (!Number.isNaN(v) && v >= 1) {
                              onOwnerUpdateItem(item.id, { quantity: v });
                            }
                          }}
                          className="w-20 h-10 text-center text-sm font-bold font-mono tabular-nums rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            onOwnerUpdateItem(item.id, {
                              quantity: item.quantity + 1,
                            })
                          }
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-100 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOwnerDeleteItem(item.id)}
                        className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-bold rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{strings.review.deleteItemBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2B: CATALOG DATABASE & EXCEL IMPORT */}
      {subTab === 'catalog' && (
        <div className="space-y-6">
          {catalogError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
            >
              {catalogError}
            </div>
          )}

          {catalogFeedback && !catalogError && (
            <div
              role="status"
              className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200"
            >
              {catalogFeedback}
            </div>
          )}

          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.catalog.title}</span>
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
                {strings.catalog.subtitle}
              </p>
            </div>

            {/* Catalog Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-xs font-bold text-neutral-950 dark:text-white">
                {strings.catalog.totalCountLabel(catalogStats.total)}
              </div>
              <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                {strings.catalog.builtinCountLabel(catalogStats.builtin)}
              </div>
              <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-xs font-semibold text-[#C84600] dark:text-[#FE8F45]">
                {strings.catalog.importedCountLabel(catalogStats.imported)}
              </div>
              <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {strings.catalog.learnedCountLabel(catalogStats.learned)}
              </div>
            </div>

            {/* Bulk Import & Template Actions */}
            <input
              ref={catalogFileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.tsv,.txt"
              onChange={handleImportCatalogFile}
              className="hidden"
            />

            {catalogImporting && catalogImportProgress && (
              <div
                role="status"
                className="p-4 rounded-xl border border-[#F75D08]/35 bg-[#F75D08]/10 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#C84600] dark:text-[#FE8F45]">
                  <span>
                    {strings.catalog.importProgressMsg(
                      catalogImportProgress.saved,
                      catalogImportProgress.total
                    )}
                  </span>
                  <span dir="ltr" className="font-mono tabular-nums">
                    {catalogImportProgress.total > 0
                      ? `${Math.min(
                          100,
                          Math.round(
                            (catalogImportProgress.saved /
                              catalogImportProgress.total) *
                              100
                          )
                        )}%`
                      : '0%'}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full bg-[#D94B02] dark:bg-[#F75D08] transition-all duration-150"
                    style={{
                      width: `${
                        catalogImportProgress.total > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (catalogImportProgress.saved /
                                  catalogImportProgress.total) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={catalogImporting}
                onClick={() => catalogFileInputRef.current?.click()}
                className="min-h-[46px] px-5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 disabled:opacity-60 cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{strings.catalog.importBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadSampleCatalogCsv(locale)}
                className="min-h-[46px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.catalog.downloadTemplateBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => exportFullCatalogCsv(catalog, locale, categories)}
                disabled={catalogEntries.length === 0}
                className="min-h-[46px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] disabled:opacity-45 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.catalog.exportCatalogBtn}</span>
              </button>

              {catalogStats.imported > 0 && (
                <button
                  type="button"
                  disabled={catalogImporting}
                  onClick={handleClearImportedCatalogClick}
                  className="min-h-[46px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{strings.catalog.clearImportedBtn}</span>
                </button>
              )}

              {(catalogStats.imported > 0 || catalogStats.learned > 0) && (
                <button
                  type="button"
                  disabled={catalogImporting}
                  onClick={handleResetCatalogClick}
                  className="min-h-[46px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-800 dark:text-neutral-200 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{strings.catalog.resetCatalogBtn}</span>
                </button>
              )}
            </div>

            {/* Catalog Search, Category & Shelf Filter + Bulk Shelf Toolbar */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={strings.catalog.searchPlaceholder}
                    className="w-full h-11 ps-10 pe-4 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>

                <div className="relative sm:w-56">
                  <MapPin
                    className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <select
                    value={catalogShelfFilter}
                    onChange={(e) => setCatalogShelfFilter(e.target.value)}
                    aria-label={strings.catalog.colShelf}
                    className="w-full h-11 ps-9 pe-3 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  >
                    <option value="all">{strings.catalog.allShelvesFilter}</option>
                    <option value="no-shelf">{strings.catalog.noShelfFilterOption}</option>
                    {distinctCatalogShelves.map((shelfName) => (
                      <option key={shelfName} value={shelfName}>
                        {shelfName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCatalogCategoryFilter('all')}
                  className={`min-h-[36px] px-3 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    catalogCategoryFilter === 'all'
                      ? 'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
                  }`}
                >
                  {strings.catalog.allCategoriesFilter}
                </button>
                {categories.map((cat) => {
                  const selected = catalogCategoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCatalogCategoryFilter(cat.id)}
                      className={`min-h-[36px] px-3 text-xs font-bold rounded-xl border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-neutral-950 dark:bg-[#F75D08] text-white dark:text-neutral-950 border-transparent'
                          : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-700 dark:text-neutral-300 hover:border-[#F75D08]'
                      }`}
                    >
                      {locale === 'ar' ? cat.nameAr : cat.nameEn}
                    </button>
                  );
                })}
              </div>

              {/* Bulk Shelf Assignment Toolbar */}
              <div className="p-3.5 sm:p-4 rounded-2xl border border-[#F75D08]/30 bg-[#F75D08]/[0.05] space-y-2.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-neutral-950 dark:text-white">
                  <MapPin
                    className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{strings.catalog.bulkShelfTitle}</span>
                </div>
                <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                  <input
                    type="text"
                    maxLength={80}
                    value={bulkShelfInput}
                    onChange={(e) => {
                      setBulkShelfInput(e.target.value);
                      setCatalogError('');
                    }}
                    placeholder={strings.catalog.bulkShelfPlaceholder}
                    className="flex-1 h-10 px-3 text-xs sm:text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={selectedCatalogBarcodes.size === 0}
                      onClick={() =>
                        handleApplyBulkShelf(
                          Array.from(selectedCatalogBarcodes),
                          bulkShelfInput
                        )
                      }
                      className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 hover:opacity-90 disabled:opacity-45 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {strings.catalog.applyShelfSelectedBtn(
                          selectedCatalogBarcodes.size
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={catalogSearchResults.length === 0}
                      onClick={() =>
                        handleApplyBulkShelf(
                          catalogSearchResults.map((e) => e.barcode),
                          bulkShelfInput
                        )
                      }
                      className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 disabled:opacity-45 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {strings.catalog.applyShelfFilteredBtn(
                          catalogSearchResults.length
                        )}
                      </span>
                    </button>

                    {selectedCatalogBarcodes.size > 0 && (
                      <button
                        type="button"
                        onClick={handleClearBulkShelf}
                        className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{strings.catalog.clearShelfSelectedBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {catalogSearchResults.length === 0 ? (
                <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl">
                  {strings.catalog.tableEmpty}
                </div>
              ) : (
                <>
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    {strings.catalog.showingLimitNote(
                      catalogSearchResults.length,
                      catalogStats.total
                    )}
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800">
                    <table className="w-full text-start border-collapse text-xs sm:text-sm">
                      <thead className="bg-neutral-50 dark:bg-[#0A0A0A] border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">
                        <tr>
                          <th className="p-3 text-center w-10">
                            <input
                              type="checkbox"
                              checked={allVisibleSelected}
                              onChange={toggleSelectAllVisible}
                              aria-label={strings.catalog.selectAllVisibleAria}
                              className="w-4 h-4 accent-[#F75D08] rounded cursor-pointer"
                            />
                          </th>
                          <th className="p-3 text-start font-bold">{strings.catalog.colBarcode}</th>
                          <th className="p-3 text-start font-bold">{strings.catalog.colArabicName}</th>
                          <th className="p-3 text-start font-bold">{strings.catalog.colEnglishName}</th>
                          <th className="p-3 text-start font-bold">{strings.catalog.colShelf}</th>
                          <th className="p-3 text-start font-bold">{strings.catalog.colCategory}</th>
                          <th className="p-3 text-start font-bold">{strings.catalog.colSource}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {catalogSearchResults.map((entry) => {
                          const isChecked = selectedCatalogBarcodes.has(entry.barcode);
                          const draftValue = shelfDrafts[entry.barcode];
                          const currentShelfInput =
                            draftValue !== undefined ? draftValue : (entry.shelf ?? '');
                          const isShelfDirty =
                            draftValue !== undefined &&
                            draftValue.trim() !== (entry.shelf ?? '');

                          return (
                            <tr
                              key={entry.barcode}
                              className={`hover:bg-neutral-50/70 dark:hover:bg-neutral-900/50 ${
                                isChecked ? 'bg-[#F75D08]/[0.06]' : ''
                              }`}
                            >
                              <td className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleSelectCatalogBarcode(entry.barcode)}
                                  aria-label={`${strings.catalog.selectRowAria} ${entry.barcode}`}
                                  className="w-4 h-4 accent-[#F75D08] rounded cursor-pointer"
                                />
                              </td>
                              <td dir="ltr" className="p-3 font-mono tabular-nums font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                                {entry.barcode}
                              </td>
                              <td className="p-3 font-bold text-neutral-950 dark:text-white">
                                {entry.nameAr || '—'}
                              </td>
                              <td dir="ltr" className="p-3 text-neutral-700 dark:text-neutral-300 text-start">
                                {entry.nameEn || '—'}
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <div className="flex items-center gap-1 min-w-[140px]">
                                  <input
                                    type="text"
                                    maxLength={80}
                                    value={currentShelfInput}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setShelfDrafts((prev) => ({
                                        ...prev,
                                        [entry.barcode]: val,
                                      }));
                                    }}
                                    onBlur={() => commitInlineShelf(entry)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        commitInlineShelf(entry);
                                        e.currentTarget.blur();
                                      }
                                    }}
                                    placeholder={strings.catalog.shelfPlaceholder}
                                    aria-label={strings.catalog.colShelf}
                                    className="w-32 h-9 px-2.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                                  />
                                  {isShelfDirty && (
                                    <button
                                      type="button"
                                      onMouseDown={(e) => {
                                        e.preventDefault();
                                        commitInlineShelf(entry);
                                      }}
                                      aria-label={strings.catalog.saveShelfAria}
                                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <select
                                  value={resolveCategoryId(entry.category, categories)}
                                  onChange={(e) =>
                                    onUpdateCatalogEntryCategory(entry.barcode, e.target.value)
                                  }
                                  aria-label={strings.catalog.colCategory}
                                  className="h-9 px-2.5 text-xs font-semibold rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                                >
                                  {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                      {locale === 'ar' ? cat.nameAr : cat.nameEn}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                                  {entry.source === 'builtin'
                                    ? strings.catalog.sourceBuiltin
                                    : entry.source === 'imported'
                                      ? strings.catalog.sourceImported
                                      : strings.catalog.sourceLearned}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Product Category Manager (6 Core + Custom Categories) */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                <Tags className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.catalog.categoryManagerTitle}</span>
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                {strings.catalog.categoryManagerSubtitle}
              </p>
            </div>

            {catErr && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
              >
                {catErr}
              </div>
            )}

            {catMsg && !catErr && (
              <div
                role="status"
                className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200"
              >
                {catMsg}
              </div>
            )}

            <form
              onSubmit={handleAddCategorySubmit}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={newCatAr}
                onChange={(e) => {
                  setNewCatAr(e.target.value);
                  setCatErr('');
                  setCatMsg('');
                }}
                placeholder={strings.catalog.newCategoryArPlaceholder}
                className="flex-1 h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
              />
              <input
                type="text"
                dir="ltr"
                value={newCatEn}
                onChange={(e) => {
                  setNewCatEn(e.target.value);
                  setCatErr('');
                  setCatMsg('');
                }}
                placeholder={strings.catalog.newCategoryEnPlaceholder}
                className="flex-1 h-11 px-3.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
              />
              <button
                type="submit"
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{strings.catalog.addCategoryBtn}</span>
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-neutral-950 dark:text-white truncate">
                      {cat.nameAr}
                    </div>
                    <div
                      dir="ltr"
                      className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate text-start"
                    >
                      {cat.nameEn}
                    </div>
                  </div>
                  {cat.isBuiltin ? (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-200/70 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 shrink-0">
                      {strings.catalog.builtinCategoryTag}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomCategory(cat.id)}
                      aria-label={`${strings.catalog.deleteCategoryAria} ${cat.nameAr}`}
                      className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: USERS & PASSWORDS */}
      {subTab === 'users' && (
        <div className="space-y-6">
          {userError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
            >
              {userError}
            </div>
          )}

          {userFeedback && !userError && (
            <div
              role="status"
              className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200"
            >
              {userFeedback}
            </div>
          )}

          {/* Change Owner Secret Code + Current Code Display */}
          <form
            onSubmit={handleUpdateOwnerCode}
            className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                  {strings.users.ownerCodeTitle}
                </h3>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-[#0A0A0A] border border-neutral-200 dark:border-neutral-800">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {strings.users.currentOwnerCodeLabel}:
                </span>
                <span dir="ltr" className="text-xs sm:text-sm font-bold font-mono text-neutral-950 dark:text-white">
                  {revealOwnerSecret ? currentOwner.pin : '••••'}
                </span>
                <button
                  type="button"
                  onClick={() => setRevealOwnerSecret((prev) => !prev)}
                  aria-label="Toggle current Owner code"
                  className="text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                >
                  {revealOwnerSecret ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {strings.users.ownerCodeSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type={showNewOwnerSecret ? 'text' : 'password'}
                  dir="ltr"
                  value={newOwnerSecret}
                  onChange={(e) => {
                    setNewOwnerSecret(e.target.value);
                    setUserError('');
                  }}
                  placeholder={strings.users.newOwnerCodePlaceholder}
                  className="w-full h-11 px-11 text-sm font-mono rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewOwnerSecret((prev) => !prev)}
                  aria-label={strings.users.togglePasswordAria}
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                >
                  {showNewOwnerSecret ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 text-xs sm:text-sm font-bold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90 cursor-pointer"
              >
                {strings.users.saveOwnerCodeBtn}
              </button>
              <button
                type="button"
                onClick={handleResetOwnerCodeToDefault}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-800 dark:text-neutral-200 hover:border-[#F75D08] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{strings.users.resetOwnerCodeBtn}</span>
              </button>
            </div>
          </form>

          {/* Authorize Another Owner by Email */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.users.coOwnerTitle}</span>
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {strings.users.coOwnerSubtitle}
              </p>
            </div>

            {!isFirebaseOwnerSignedIn && (
              <div className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-xs font-medium text-amber-900 dark:text-amber-200 leading-relaxed">
                {strings.users.coOwnerAddedLocalWarning}
              </div>
            )}

            <form onSubmit={handleAddCoOwnerSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {strings.users.coOwnerEmailLabel}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={coOwnerEmail}
                    onChange={(e) => {
                      setCoOwnerEmail(e.target.value);
                      setUserError('');
                    }}
                    placeholder={strings.users.coOwnerEmailPlaceholder}
                    className="w-full h-11 px-3 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {strings.users.coOwnerNameLabel}
                  </label>
                  <input
                    type="text"
                    value={coOwnerName}
                    onChange={(e) => setCoOwnerName(e.target.value)}
                    placeholder={strings.users.coOwnerNamePlaceholder}
                    className="w-full h-11 px-3 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {strings.users.coOwnerPassLabel}
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" aria-hidden="true" />
                    <input
                      type={showCoOwnerPassword ? 'text' : 'password'}
                      dir="ltr"
                      value={coOwnerPassword}
                      onChange={(e) => {
                        setCoOwnerPassword(e.target.value);
                        setUserError('');
                      }}
                      placeholder={strings.users.coOwnerPassPlaceholder}
                      className="w-full h-11 px-11 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCoOwnerPassword((prev) => !prev)}
                      aria-label={strings.users.togglePasswordAria}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                    >
                      {showCoOwnerPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={coOwnerSubmitting}
                className="min-h-[44px] px-5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-xl disabled:opacity-60 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{strings.users.coOwnerAddBtn}</span>
              </button>
            </form>

            {/* Authorized Owner Emails Directory */}
            <div className="pt-2 space-y-2.5">
              <div className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                {strings.users.coOwnerListTitle}
              </div>

              {/* Bootstrapped Primary Owner */}
              <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShieldCheck className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                  <span dir="ltr" className="text-xs sm:text-sm font-bold text-neutral-950 dark:text-white truncate">
                    {BOOTSTRAPPED_OWNER_EMAIL}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#F75D08]/10 text-[#C84600] dark:text-[#FE8F45]">
                    {strings.users.coOwnerPrimaryLabel}
                  </span>
                  <button
                    type="button"
                    disabled={resettingEmail === BOOTSTRAPPED_OWNER_EMAIL}
                    onClick={() => void handleResetOwnerEmailPassword(BOOTSTRAPPED_OWNER_EMAIL)}
                    className="min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-200 hover:border-[#F75D08] disabled:opacity-60 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {resettingEmail === BOOTSTRAPPED_OWNER_EMAIL
                        ? strings.users.resettingPasswordBtn
                        : strings.users.resetPasswordBtn}
                    </span>
                  </button>
                </div>
              </div>

              {ownerInvites.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {strings.users.coOwnerEmpty}
                </p>
              ) : (
                <div className="space-y-2">
                  {ownerInvites.map((invite) => (
                    <div
                      key={invite.inviteId}
                      className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span dir="ltr" className="text-xs sm:text-sm font-bold text-neutral-950 dark:text-white truncate">
                            {invite.email}
                          </span>
                          {invite.displayName && (
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">
                              · {invite.displayName}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
                          <span
                            className={
                              invite.isActive
                                ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                : 'font-semibold text-rose-600 dark:text-rose-400'
                            }
                          >
                            {invite.isActive
                              ? strings.users.statusActive
                              : strings.users.statusSuspended}
                          </span>
                          {invite.syncedToCloud === false && (
                            <span className="text-amber-700 dark:text-amber-400 font-medium">
                              · {strings.users.coOwnerPendingSyncBadge}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={resettingEmail === invite.email.toLowerCase()}
                          onClick={() => void handleResetOwnerEmailPassword(invite.email)}
                          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-200 hover:border-[#F75D08] disabled:opacity-60 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {resettingEmail === invite.email.toLowerCase()
                              ? strings.users.resettingPasswordBtn
                              : strings.users.resetPasswordBtn}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleCoOwner(invite)}
                          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-200 hover:border-[#F75D08] cursor-pointer"
                        >
                          {invite.isActive ? (
                            <>
                              <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{strings.users.suspendBtn}</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{strings.users.activateBtn}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveCoOwner(invite.inviteId)}
                          aria-label={`${strings.users.coOwnerRemoveAria} ${invite.email}`}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Add New User */}
          <form
            onSubmit={handleAddUserSubmit}
            className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4"
          >
            <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
              {strings.users.addTitle}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {strings.users.nameLabel}
                </label>
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder={strings.users.namePlaceholder}
                  className="w-full h-11 px-3 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {strings.users.roleLabel}
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full h-11 px-3 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                >
                  <option value="counter">{strings.users.roleCounter}</option>
                  <option value="owner">{strings.users.roleOwner}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {strings.users.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    type={showNewUserPin ? 'text' : 'password'}
                    dir="ltr"
                    value={newUserPin}
                    onChange={(e) => setNewUserPin(e.target.value)}
                    placeholder={strings.users.passwordPlaceholder}
                    className="w-full h-11 px-11 text-sm font-mono rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F75D08]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewUserPin((prev) => !prev)}
                    aria-label={strings.users.togglePasswordAria}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    {showNewUserPin ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white dark:text-neutral-950 bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{strings.users.addButton}</span>
            </button>
          </form>

          {/* Existing Users Directory */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
              {strings.users.existingTitle}
            </h3>

            <div className="space-y-3">
              {users.map((user) => {
                const draft = userEdits[user.id];
                const nameVal = draft ? draft.name : user.name;
                const pinVal = draft ? draft.pin : user.pin;
                const isRevealed = Boolean(revealedPins[user.id]);
                const isSelf = user.id === currentOwner.id;

                return (
                  <div
                    key={user.id}
                    className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                      <input
                        type="text"
                        value={nameVal}
                        onChange={(e) => {
                          setUserFeedback('');
                          setUserEdits((prev) => ({
                            ...prev,
                            [user.id]: {
                              name: e.target.value,
                              pin: prev[user.id]?.pin ?? user.pin,
                            },
                          }));
                        }}
                        className="sm:w-48 h-10 px-3 text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white"
                      />

                      <div className="flex items-center gap-1.5">
                        <input
                          type={isRevealed || Boolean(draft) ? 'text' : 'password'}
                          dir="ltr"
                          value={pinVal}
                          onChange={(e) => {
                            setUserFeedback('');
                            setUserEdits((prev) => ({
                              ...prev,
                              [user.id]: {
                                name: prev[user.id]?.name ?? user.name,
                                pin: e.target.value,
                              },
                            }));
                          }}
                          className="w-28 h-10 px-3 text-center text-sm font-mono rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-950 dark:text-white"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setRevealedPins((prev) => ({
                              ...prev,
                              [user.id]: !prev[user.id],
                            }))
                          }
                          aria-label="Toggle password visibility"
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-neutral-600 dark:text-neutral-300 cursor-pointer"
                        >
                          {isRevealed ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      <span className="text-xs text-neutral-500 dark:text-neutral-400">
                        {user.role === 'owner'
                          ? strings.users.roleOwner
                          : strings.users.roleCounter}
                        {' · '}
                        <span
                          className={
                            user.isActive
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-rose-600 dark:text-rose-400 font-semibold'
                          }
                        >
                          {user.isActive
                            ? strings.users.statusActive
                            : strings.users.statusSuspended}
                        </span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {draft && (
                        <button
                          type="button"
                          onClick={() => handleSaveUserRow(user)}
                          className="min-h-[40px] px-3 inline-flex items-center gap-1 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{strings.users.saveChangesBtn}</span>
                        </button>
                      )}

                      {!isSelf && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateUser(user.id, { isActive: !user.isActive })
                            }
                            className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-neutral-800 dark:text-neutral-200 hover:border-[#F75D08] cursor-pointer"
                          >
                            {user.isActive ? (
                              <>
                                <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{strings.users.suspendBtn}</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{strings.users.activateBtn}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteUser(user.id)}
                            aria-label={`${strings.users.deleteUserAria} ${user.name}`}
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: EXCEL EXPORTS & MULTI-USER CONSOLIDATION */}
      {subTab === 'exports' && (
        <div className="space-y-6">
          {exportError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-xs sm:text-sm font-medium text-rose-800 dark:text-rose-200"
            >
              {exportError}
            </div>
          )}

          {exportFeedback && !exportError && (
            <div
              role="status"
              className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200"
            >
              {exportFeedback}
            </div>
          )}

          {/* Master Consolidated Client File */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.exports.masterTitle}</span>
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                {strings.exports.masterSubtitle}
              </p>
            </div>

            <button
              type="button"
              disabled={!activeSession || activeItems.length === 0}
              onClick={() => {
                if (!activeSession) return;
                exportConsolidatedSessionCsv(
                  activeSession.items,
                  activeSession.clientName,
                  locale,
                  activeSession.requireExpiryDate,
                  categories,
                  catalog
                );
              }}
              className="min-h-[48px] px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{strings.exports.downloadMasterBtn}</span>
            </button>
          </div>

          {/* Individual Per-User Exports */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                {strings.exports.perUserTitle}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                {strings.exports.perUserSubtitle}
              </p>
            </div>

            {userSummaryList.length === 0 ? (
              <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 py-4 text-center border border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl">
                {strings.exports.noUsersCounted}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {userSummaryList.map((entry) => (
                  <div
                    key={entry.userName}
                    className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-neutral-950 dark:text-white">
                        {entry.userName}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                        {strings.sessions.skuCountLabel(entry.skus)} ·{' '}
                        {strings.sessions.unitsCountLabel(entry.units)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!activeSession}
                      onClick={() => {
                        if (!activeSession) return;
                        exportUserCsv(
                          activeSession.items,
                          activeSession.clientName,
                          entry.userName,
                          locale,
                          activeSession.requireExpiryDate,
                          categories,
                          catalog
                        );
                      }}
                      className="min-h-[42px] px-3.5 inline-flex items-center gap-1.5 text-xs font-bold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-neutral-900 dark:text-neutral-100 hover:border-[#F75D08] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                      <span>{strings.exports.downloadUserBtn}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upload & Merge External CSV Files */}
          <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white">
                {strings.exports.filesMergeTitle}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                {strings.exports.filesMergeSubtitle}
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleUploadExternalFiles}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-bold rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-900 dark:text-white hover:border-[#F75D08] cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#C84600] dark:text-[#FE8F45]" aria-hidden="true" />
                <span>{strings.exports.uploadFilesBtn}</span>
              </button>

              {uploadedRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setUploadedRows([]);
                    setUploadedFileCount(0);
                  }}
                  className="min-h-[44px] px-3.5 text-xs font-semibold rounded-xl text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60 cursor-pointer"
                >
                  {strings.exports.clearFilesBtn}
                </button>
              )}
            </div>

            {uploadedRows.length > 0 && (
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {strings.exports.loadedFilesCount(
                    uploadedFileCount,
                    uploadedRows.length,
                    uploadedTotalUnits
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      exportMergedExternalCsv(
                        uploadedRows,
                        activeSession?.clientName ?? 'Client',
                        locale,
                        categories
                      );
                      setExportFeedback(strings.exports.mergedSuccess);
                    }}
                    className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-bold rounded-xl bg-[#D94B02] dark:bg-[#F75D08] text-white dark:text-neutral-950 cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>{strings.exports.exportMergedBtn}</span>
                  </button>

                  {activeSession && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyConsolidatedToActive(uploadedRows);
                        setExportFeedback(strings.exports.appliedSuccess);
                      }}
                      className="min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 cursor-pointer"
                    >
                      <span>{strings.exports.applyToActiveBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
