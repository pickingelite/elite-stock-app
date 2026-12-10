import {
  AppTab,
  AppUser,
  CountedItem,
  Locale,
  StocktakeSession,
  SystemItem,
  ThemeMode,
} from '../types/stocktaking';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const KEYS = {
  users: 'elite_stocktaking_users_v3',
  currentUserId: 'elite_stocktaking_current_user_v3',
  activeTab: 'elite_stocktaking_active_tab_v1',
  quickCountDraft: 'elite_stocktaking_quickcount_draft_v1',
  sessions: 'elite_stocktaking_sessions_v3',
  activeSessionId: 'elite_stocktaking_active_session_v3',
  catalog: 'elite_stocktaking_catalog_v1',
  lang: 'elite_stock_lang',
  theme: 'elite_stock_theme',
} as const;

export const DEFAULT_OWNER_ID = 'owner-1';

export const DEFAULT_USERS: AppUser[] = [
  {
    id: DEFAULT_OWNER_ID,
    name: 'Owner',
    role: 'owner',
    pin: '0000',
    isActive: true,
    createdAt: 1700000000000,
  },
  {
    id: 'user-1',
    name: 'User 1',
    role: 'counter',
    pin: '1111',
    isActive: true,
    createdAt: 1700000000001,
  },
  {
    id: 'user-2',
    name: 'User 2',
    role: 'counter',
    pin: '2222',
    isActive: true,
    createdAt: 1700000000002,
  },
  {
    id: 'user-3',
    name: 'User 3',
    role: 'counter',
    pin: '3333',
    isActive: true,
    createdAt: 1700000000003,
  },
];

export function makeCountedItemId(
  barcode: string,
  expiryDate: string,
  userId?: string
): string {
  const cleanExp = expiryDate.trim();
  const base = cleanExp ? `${barcode}::${cleanExp}` : barcode;
  const cleanUser = userId?.trim();
  if (!cleanUser) {
    return base;
  }
  const raw = `${base}::u_${cleanUser}`;
  if (raw.length <= 180) {
    return raw;
  }
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = `::u_${(hash >>> 0).toString(36)}`;
  return `${base.slice(0, 180 - suffix.length)}${suffix}`;
}

export function loadUsers(): AppUser[] {
  try {
    const raw = localStorage.getItem(KEYS.users);
    if (!raw) {
      saveUsers(DEFAULT_USERS);
      return DEFAULT_USERS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_USERS;
    }
    const valid = parsed
      .filter(
        (u): u is Partial<AppUser> & { id: string; name: string; pin: string } =>
          typeof u === 'object' &&
          u !== null &&
          typeof u.id === 'string' &&
          typeof u.name === 'string' &&
          typeof u.pin === 'string'
      )
      .map((u) => ({
        id: u.id,
        name: u.name,
        role: (u.role === 'owner' ? 'owner' : 'counter') as AppUser['role'],
        pin: u.pin,
        isActive: u.isActive !== false,
        createdAt: typeof u.createdAt === 'number' ? u.createdAt : Date.now(),
      }));

    if (!valid.some((u) => u.role === 'owner')) {
      return [DEFAULT_USERS[0], ...valid];
    }
    return valid;
  } catch {
    return DEFAULT_USERS;
  }
}

export function saveUsers(users: AppUser[]): void {
  try {
    localStorage.setItem(KEYS.users, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCurrentUserId(): string | null {
  try {
    return localStorage.getItem(KEYS.currentUserId);
  } catch {
    return null;
  }
}

export function saveCurrentUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(KEYS.currentUserId, userId);
    } else {
      localStorage.removeItem(KEYS.currentUserId);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveTab(): AppTab | null {
  try {
    const raw = localStorage.getItem(KEYS.activeTab);
    if (
      raw === 'owner-dashboard' ||
      raw === 'quick-count' ||
      raw === 'comparison'
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveActiveTab(tab: AppTab | null): void {
  try {
    if (tab) {
      localStorage.setItem(KEYS.activeTab, tab);
    } else {
      localStorage.removeItem(KEYS.activeTab);
    }
  } catch {
    // Ignore storage errors
  }
}

export interface QuickCountDraft {
  sessionId: string;
  userId?: string;
  userName: string;
  barcodeInput: string;
  nameInput: string;
  categoryInput: string;
  categoryEditedManually: boolean;
  shelfInput: string;
  shelfEditedManually: boolean;
  expiryInput: string;
  batchInput: string;
  nameEditedManually: boolean;
  qtyInput: string;
  searchQuery: string;
  categoryFilter: string;
  pdaAutoAdd: boolean;
  updatedAt: number;
}

function getQuickCountDraftKey(sessionId: string, userId?: string): string {
  return userId ? `${KEYS.quickCountDraft}:${sessionId}:${userId}` : KEYS.quickCountDraft;
}

export function loadQuickCountDraft(
  sessionId: string,
  userName: string,
  userId?: string
): QuickCountDraft | null {
  try {
    const raw =
      localStorage.getItem(getQuickCountDraftKey(sessionId, userId)) ??
      localStorage.getItem(KEYS.quickCountDraft);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuickCountDraft> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.sessionId !== sessionId) {
      return null;
    }
    if (userId && parsed.userId) {
      if (parsed.userId !== userId) return null;
    } else if (parsed.userName !== userName) {
      return null;
    }
    return {
      sessionId,
      userId: parsed.userId ?? userId,
      userName,
      barcodeInput: typeof parsed.barcodeInput === 'string' ? parsed.barcodeInput : '',
      nameInput: typeof parsed.nameInput === 'string' ? parsed.nameInput : '',
      categoryInput: typeof parsed.categoryInput === 'string' ? parsed.categoryInput : '',
      categoryEditedManually: Boolean(parsed.categoryEditedManually),
      shelfInput: typeof parsed.shelfInput === 'string' ? parsed.shelfInput : '',
      shelfEditedManually: Boolean(parsed.shelfEditedManually),
      expiryInput: typeof parsed.expiryInput === 'string' ? parsed.expiryInput : '',
      batchInput: typeof parsed.batchInput === 'string' ? parsed.batchInput : '',
      nameEditedManually: Boolean(parsed.nameEditedManually),
      qtyInput:
        typeof parsed.qtyInput === 'string' && parsed.qtyInput.trim()
          ? parsed.qtyInput
          : '1',
      searchQuery: typeof parsed.searchQuery === 'string' ? parsed.searchQuery : '',
      categoryFilter:
        typeof parsed.categoryFilter === 'string' && parsed.categoryFilter
          ? parsed.categoryFilter
          : 'all',
      pdaAutoAdd: parsed.pdaAutoAdd !== false,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveQuickCountDraft(draft: QuickCountDraft): void {
  try {
    localStorage.setItem(
      getQuickCountDraftKey(draft.sessionId, draft.userId),
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeCountedItem(raw: Partial<CountedItem>): CountedItem | null {
  if (
    typeof raw !== 'object' ||
    raw === null ||
    typeof raw.barcode !== 'string' ||
    typeof raw.quantity !== 'number'
  ) {
    return null;
  }
  const countedByName =
    typeof raw.countedByName === 'string' && raw.countedByName
      ? raw.countedByName
      : 'User 1';
  const countedById =
    typeof raw.countedById === 'string' && raw.countedById
      ? raw.countedById
      : 'user-1';
  const expiryDate = typeof raw.expiryDate === 'string' ? raw.expiryDate : '';
  const shelf =
    typeof raw.shelf === 'string' && raw.shelf.trim()
      ? raw.shelf.trim().slice(0, 80)
      : undefined;
  const batchNumber =
    typeof raw.batchNumber === 'string' && raw.batchNumber.trim()
      ? raw.batchNumber.trim()
      : undefined;
  const breakdown: Record<string, number> =
    raw.userBreakdown && typeof raw.userBreakdown === 'object'
      ? { ...raw.userBreakdown }
      : { [countedByName]: raw.quantity };

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeCountedItemId(raw.barcode, expiryDate),
    barcode: raw.barcode,
    name: typeof raw.name === 'string' ? raw.name : '',
    category:
      typeof raw.category === 'string' && raw.category.trim()
        ? raw.category.trim()
        : 'other',
    ...(shelf ? { shelf } : {}),
    expiryDate,
    ...(batchNumber ? { batchNumber } : {}),
    quantity: Math.max(1, raw.quantity),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    countedById,
    countedByName,
    userBreakdown: breakdown,
  };
}

export function purgeExpiredSessions(sessions: StocktakeSession[]): StocktakeSession[] {
  const now = Date.now();
  return sessions.filter((session) => {
    if (session.status === 'archived' && session.expiresAt !== null) {
      return now < session.expiresAt;
    }
    return true;
  });
}

export function loadSessions(): StocktakeSession[] {
  try {
    const raw = localStorage.getItem(KEYS.sessions);
    if (!raw) {
      const starter: StocktakeSession = {
        id: 'sess_default_1',
        clientName: 'الجلسة الافتراضية',
        requireExpiryDate: false,
        unknownItemMode: 'skip-name',
        defaultCategory: 'medications',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: 'active',
        finishedAt: null,
        expiresAt: null,
        createdByName: 'Owner',
        items: [],
        systemItems: [],
        systemFileName: '',
      };
      saveSessions([starter]);
      saveActiveSessionId(starter.id);
      return [starter];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: StocktakeSession[] = [];
    for (const s of parsed) {
      if (
        typeof s === 'object' &&
        s !== null &&
        typeof s.id === 'string' &&
        typeof s.clientName === 'string'
      ) {
        const items = Array.isArray(s.items)
          ? s.items
              .map((item: Partial<CountedItem>) => normalizeCountedItem(item))
              .filter((x: CountedItem | null): x is CountedItem => x !== null)
          : [];
        const systemItems: SystemItem[] = Array.isArray(s.systemItems)
          ? s.systemItems.filter(
              (sys: Partial<SystemItem>): sys is SystemItem =>
                typeof sys === 'object' &&
                sys !== null &&
                typeof sys.barcode === 'string' &&
                typeof sys.systemQty === 'number'
            )
          : [];

        valid.push({
          id: s.id,
          clientName: s.clientName,
          requireExpiryDate: Boolean(s.requireExpiryDate),
          unknownItemMode: s.unknownItemMode === 'prompt-name' ? 'prompt-name' : 'skip-name',
          defaultCategory:
            typeof s.defaultCategory === 'string' && s.defaultCategory.trim()
              ? s.defaultCategory.trim()
              : 'medications',
          createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
          updatedAt: typeof s.updatedAt === 'number' ? s.updatedAt : Date.now(),
          status: s.status === 'archived' ? 'archived' : 'active',
          finishedAt: typeof s.finishedAt === 'number' ? s.finishedAt : null,
          expiresAt: typeof s.expiresAt === 'number' ? s.expiresAt : null,
          createdByName:
            typeof s.createdByName === 'string' ? s.createdByName : 'Owner',
          items,
          systemItems,
          systemFileName: typeof s.systemFileName === 'string' ? s.systemFileName : '',
        });
      }
    }
    const activeValid = purgeExpiredSessions(valid);
    if (activeValid.length !== valid.length) {
      saveSessions(activeValid);
    }
    return activeValid;
  } catch {
    return [];
  }
}

export function saveSessions(sessions: StocktakeSession[]): void {
  try {
    localStorage.setItem(KEYS.sessions, JSON.stringify(sessions));
  } catch {
    // Ignore quota/storage restrictions
  }
}

export function loadActiveSessionId(): string | null {
  try {
    return localStorage.getItem(KEYS.activeSessionId) ?? 'sess_default_1';
  } catch {
    return null;
  }
}

export function saveActiveSessionId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(KEYS.activeSessionId, id);
    } else {
      localStorage.removeItem(KEYS.activeSessionId);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(KEYS.lang);
    return saved === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(KEYS.lang, locale);
  } catch {
    // Ignore storage restrictions
  }
}

export function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(KEYS.theme);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage restrictions
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage restrictions
  }
}

export function formatRemainingCountdown(expiresAt: number, locale: Locale): string {
  const diff = Math.max(0, expiresAt - Date.now());
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;

  if (locale === 'ar') {
    if (days > 0) {
      return `متبقي ${days} ${days === 1 ? 'يوم' : days <= 10 ? 'أيام' : 'يوماً'} و ${hours} ساعة`;
    }
    const mins = Math.max(1, Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)));
    return hours > 0 ? `متبقي ${hours} ساعة و ${mins} دقيقة` : `متبقي ${mins} دقيقة`;
  }
  if (days > 0) {
    return `${days}d ${hours}h remaining`;
  }
  const mins = Math.max(1, Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)));
  return hours > 0 ? `${hours}h ${mins}m remaining` : `${mins}m remaining`;
}
