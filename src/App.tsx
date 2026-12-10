import { useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  Building2,
  Calendar,
  Cloud,
  FileSpreadsheet,
  Hash,
  MailCheck,
  RefreshCw,
  ScanBarcode,
  ShieldCheck,
  Tag,
  Tags,
  UserCheck,
  Zap,
} from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { ComparisonTab } from './components/ComparisonTab';
import { LoginScreen } from './components/LoginScreen';
import { OwnerDashboard } from './components/OwnerDashboard';
import { QuickCountTab } from './components/QuickCountTab';
import {
  CORE_CATEGORIES,
  createCustomCategoryId,
  formatCategoryLabel,
  loadCategories,
  resolveCategoryId,
  saveCustomCategories,
} from './data/categories';
import { STOCKTAKING_STRINGS } from './data/stocktakingStrings';
import {
  AppTab,
  AppUser,
  CatalogEntry,
  CategoryOption,
  CountedItem,
  DuplicatePromptState,
  ItemCatalog,
  Locale,
  StocktakeSession,
  SystemItem,
  ThemeMode,
  UnknownItemMode,
  UserRole,
} from './types/stocktaking';
import { playDuplicateBeep, playScanBeep } from './utils/audio';
import {
  clearImportedCatalogEntries,
  getInitialBuiltinCatalog,
  loadPersistentCatalog,
  resetCatalogToBuiltin,
  upsertCatalogEntries,
} from './utils/catalogDb';
import {
  formatCatalogDisplayName,
  lookupCatalogEntry,
} from './utils/catalogSearch';
import {
  CloudSyncState,
  flushPendingSyncOps,
  pushInitialWorkspaceIfNeeded,
  subscribeToSessionDetails,
  subscribeToWorkspaceCollections,
} from './utils/cloudSync';
import { ConsolidatedExternalRow } from './utils/csv';
import {
  OwnerInviteRecord,
  UnauthorizedPrivateAccessError,
  auth,
  ensureAnonymousFirebaseAuth,
  listOwnerInvites,
  loadLocalOwnerInvites,
  resendVerificationForUser,
  signOutFirebase,
  syncFirebaseUserProfile,
} from './utils/firebase';
import {
  SEVEN_DAYS_MS,
  getInitialLocale,
  getInitialTheme,
  loadActiveSessionId,
  loadActiveTab,
  loadCurrentUserId,
  loadSessions,
  loadUsers,
  makeCountedItemId,
  purgeExpiredSessions,
  saveActiveSessionId,
  saveActiveTab,
  saveCurrentUserId,
  saveLocale,
  saveSessions,
  saveTheme,
  saveUsers,
} from './utils/storage';
import {
  PendingSyncOp,
  enqueueSyncOps,
  getPendingSyncCount,
  listPendingSyncOps,
  makeCatalogUpsertOp,
  makeCategoryDeleteOp,
  makeCategoryUpsertOp,
  makeClearImportedCatalogOp,
  makeDeleteSessionOp,
  makeItemDeleteOp,
  makeItemUpsertOp,
  makeSessionOp,
  makeSystemStockOp,
  makeTeamUserDeleteOp,
  makeTeamUserUpsertOp,
} from './utils/syncOutbox';

function createSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function isCountedItemOwnedByUser(entry: CountedItem, user: AppUser): boolean {
  if (entry.countedById === user.id) {
    const hasOtherUsers = Object.entries(entry.userBreakdown).some(
      ([uName, qty]) => uName !== user.name && qty > 0
    );
    return !hasOtherUsers;
  }
  return false;
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  const [users, setUsers] = useState<AppUser[]>(loadUsers);
  const [currentUserId, setCurrentUserId] = useState<string | null>(loadCurrentUserId);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseProfile, setFirebaseProfile] = useState<{
    role: UserRole;
    isActive: boolean;
    displayName: string;
  } | null>(null);
  const [deviceCloudLock, setDeviceCloudLock] = useState<boolean>(() => {
    try {
      return localStorage.getItem('elite_stocktaking_cloud_lock') === '1';
    } catch {
      return false;
    }
  });
  const [verificationFeedback, setVerificationFeedback] = useState('');
  const [privateAuthReason, setPrivateAuthReason] = useState<
    'not-invited' | 'suspended' | null
  >(null);
  const [ownerInvites, setOwnerInvites] = useState<OwnerInviteRecord[]>(
    loadLocalOwnerInvites
  );
  const [, setVerifyTick] = useState(0);

  // Hybrid Offline-First + Cloud Sync telemetry state
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingOutboxCount, setPendingOutboxCount] = useState<number>(0);
  const [isFlushingSync, setIsFlushingSync] = useState<boolean>(false);
  const [cloudPendingWrites, setCloudPendingWrites] = useState<boolean>(false);
  const pendingWritesRef = useRef<Record<string, boolean>>({});
  const updateCloudPendingFlag = useCallback((key: string, pending: boolean) => {
    pendingWritesRef.current[key] = pending;
    setCloudPendingWrites(Object.values(pendingWritesRef.current).some(Boolean));
  }, []);
  const [cloudSyncError, setCloudSyncError] = useState<boolean>(false);
  const [syncToast, setSyncToast] = useState<string>('');

  const [sessions, setSessions] = useState<StocktakeSession[]>(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    loadActiveSessionId
  );

  const localUser =
    users.find((u) => u.id === currentUserId && u.isActive) ?? null;

  const [cloudSessionIds, setCloudSessionIds] = useState<Set<string>>(() => new Set());
  const firebaseProfileRef = useRef(firebaseProfile);
  firebaseProfileRef.current = firebaseProfile;

  const isVerifiedCloudAccount = Boolean(
    firebaseUser &&
      !firebaseUser.isAnonymous &&
      firebaseUser.emailVerified &&
      firebaseProfile &&
      firebaseProfile.isActive
  );
  const isCloudConnected = Boolean(
    firebaseUser?.isAnonymous || isVerifiedCloudAccount
  );
  const isFirebaseVerifiedOwner = Boolean(
    isVerifiedCloudAccount && firebaseProfile?.role === 'owner'
  );
  const isCloudOwner = Boolean(
    isCloudConnected &&
      (firebaseProfile?.role === 'owner' || localUser?.role === 'owner')
  );

  const ownerPinRecord = users.find((u) => u.role === 'owner');
  const firebaseAppUser: AppUser | null =
    isVerifiedCloudAccount && firebaseUser && firebaseProfile && !deviceCloudLock
      ? {
          id: firebaseUser.uid,
          name: firebaseProfile.displayName,
          role: firebaseProfile.role,
          pin: ownerPinRecord?.pin ?? '0000',
          isActive: firebaseProfile.isActive,
          createdAt: Date.now(),
        }
      : null;

  const currentUser = localUser ?? firebaseAppUser;
  const isOwner = currentUser?.role === 'owner';

  const syncState: CloudSyncState = (() => {
    if (isFlushingSync) return 'syncing';
    if (!isOnline) return 'offline';
    if (!isCloudConnected) return 'local-only';
    if (cloudSyncError) return 'error';
    if (pendingOutboxCount > 0 || cloudPendingWrites) return 'pending';
    return 'synced';
  })();

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const saved = loadActiveTab();
    if (saved) {
      if (
        (saved === 'owner-dashboard' || saved === 'comparison') &&
        currentUser?.role !== 'owner'
      ) {
        return 'quick-count';
      }
      return saved;
    }
    return currentUser?.role === 'owner' ? 'owner-dashboard' : 'quick-count';
  });

  const [catalog, setCatalog] = useState<ItemCatalog>(getInitialBuiltinCatalog);
  const [categories, setCategories] = useState<CategoryOption[]>(loadCategories);
  const [duplicatePrompt, setDuplicatePrompt] =
    useState<DuplicatePromptState | null>(null);

  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const usersRef = useRef(users);
  usersRef.current = users;
  const categoriesRef = useRef(categories);
  categoriesRef.current = categories;
  const catalogRef = useRef(catalog);
  catalogRef.current = catalog;

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ??
    sessions.find((s) => s.status === 'active') ??
    null;

  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = locale === 'ar' ? 'rtl' : 'ltr';
    saveLocale(locale);
  }, [locale]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveUsers(users);
  }, [users]);

  useEffect(() => {
    saveCurrentUserId(currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveActiveSessionId(activeSessionId);
  }, [activeSessionId]);

  useEffect(() => {
    saveActiveTab(activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (currentUser && currentUser.role !== 'owner' && activeTab !== 'quick-count') {
      setActiveTab('quick-count');
    }
  }, [currentUser, activeTab]);

  useEffect(() => {
    saveCustomCategories(categories);
  }, [categories]);

  // Load persistent IndexedDB catalog (thousands of imported + learned items) on mount
  useEffect(() => {
    let cancelled = false;
    loadPersistentCatalog().then((loaded) => {
      if (!cancelled) {
        setCatalog(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Periodically purge archived sessions past 7 days
  useEffect(() => {
    const runPurge = () => {
      setSessions((prev) => {
        const cleaned = purgeExpiredSessions(prev);
        return cleaned.length !== prev.length ? cleaned : prev;
      });
    };
    const timer = window.setInterval(runPurge, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const strings = STOCKTAKING_STRINGS[locale];

  const updateActiveSession = (
    updater: (session: StocktakeSession) => StocktakeSession
  ) => {
    const targetId = activeSession?.id;
    if (!targetId) return;
    const nextSessions = sessionsRef.current.map((session) =>
      session.id === targetId
        ? { ...updater(session), updatedAt: Date.now() }
        : session
    );
    sessionsRef.current = nextSessions;
    saveSessions(nextSessions);
    setSessions(nextSessions);
  };

  // Track online/offline network transitions & load initial outbox count
  const triggerSyncFlush = useCallback(
    async (showSuccessToast = false, overrideOwnerRole?: boolean) => {
      const count = await getPendingSyncCount();
      setPendingOutboxCount(count);

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        return;
      }

      let activeFbUser = auth.currentUser;
      if (!activeFbUser) {
        activeFbUser = await ensureAnonymousFirebaseAuth();
        if (activeFbUser) {
          setFirebaseUser(activeFbUser);
        }
      }
      if (!activeFbUser) {
        return;
      }
      if (
        !activeFbUser.isAnonymous &&
        (!activeFbUser.emailVerified || !firebaseProfileRef.current?.isActive)
      ) {
        return;
      }

      const effectiveOwner = overrideOwnerRole ?? isCloudOwner;
      setIsFlushingSync(true);
      setCloudSyncError(false);
      try {
        const result = await flushPendingSyncOps(effectiveOwner);
        setPendingOutboxCount(result.remainingCount);
        setCloudSyncError(result.hadError);
        if (showSuccessToast && !result.hadError) {
          setSyncToast(STOCKTAKING_STRINGS[locale].header.sync.syncedToast);
          window.setTimeout(() => setSyncToast(''), 3000);
        }
      } catch {
        setCloudSyncError(true);
      } finally {
        setIsFlushingSync(false);
      }
    },
    [isCloudOwner, locale]
  );

  const queueSyncOps = useCallback(
    async (ops: PendingSyncOp[]) => {
      if (ops.length === 0) return;
      await enqueueSyncOps(ops);
      const count = await getPendingSyncCount();
      setPendingOutboxCount(count);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        void triggerSyncFlush(false);
      }
    },
    [triggerSyncFlush]
  );

  useEffect(() => {
    try {
      if (deviceCloudLock) {
        localStorage.setItem('elite_stocktaking_cloud_lock', '1');
      } else {
        localStorage.removeItem('elite_stocktaking_cloud_lock');
      }
    } catch {
      // Ignore storage errors
    }
  }, [deviceCloudLock]);

  useEffect(() => {
    void getPendingSyncCount().then(setPendingOutboxCount);

    const handleOnline = () => {
      setIsOnline(true);
      if (!auth.currentUser) {
        void ensureAnonymousFirebaseAuth();
      }
      void triggerSyncFlush(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [triggerSyncFlush]);

  // Subscribe to Firebase Authentication state & auto-establish Anonymous device sync when needed
  useEffect(() => {
    let ensuredAnonOnce = false;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setVerificationFeedback('');
      if (!fbUser) {
        setFirebaseProfile(null);
        setDeviceCloudLock(false);
        if (!ensuredAnonOnce) {
          ensuredAnonOnce = true;
          void ensureAnonymousFirebaseAuth();
        }
        return;
      }
      if (fbUser.isAnonymous) {
        setPrivateAuthReason(null);
        setFirebaseProfile(null);
        return;
      }
      if (!fbUser.emailVerified) {
        setFirebaseProfile(null);
        return;
      }
      try {
        const profile = await syncFirebaseUserProfile(fbUser);
        setPrivateAuthReason(null);
        setFirebaseProfile(profile);
        if (!loadCurrentUserId()) {
          setDeviceCloudLock(false);
          const savedTab = loadActiveTab();
          if (savedTab && (savedTab !== 'owner-dashboard' || profile.role === 'owner')) {
            setActiveTab(savedTab);
          } else {
            setActiveTab(profile.role === 'owner' ? 'owner-dashboard' : 'quick-count');
          }
        }
        if (profile.role === 'owner') {
          listOwnerInvites()
            .then((invites) => setOwnerInvites(invites))
            .catch(() => {});
        }
      } catch (err) {
        if (err instanceof UnauthorizedPrivateAccessError) {
          setPrivateAuthReason(err.reason);
          setFirebaseUser(null);
          setFirebaseProfile(null);
        } else {
          setFirebaseProfile(null);
          console.error('Failed to sync Firebase user profile:', err);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time cloud workspace synchronization (when online + verified)
  useEffect(() => {
    if (!isCloudConnected) {
      setCloudPendingWrites(false);
      setCloudSessionIds(new Set());
      return;
    }

    let cancelled = false;
    void (async () => {
      if (isCloudOwner) {
        try {
          await pushInitialWorkspaceIfNeeded(
            sessionsRef.current,
            usersRef.current,
            categoriesRef.current
          );
        } catch {
          // Offline or deferred
        }
      }
      if (!cancelled) {
        void triggerSyncFlush(false);
      }
    })();

    const unsubWorkspace = subscribeToWorkspaceCollections(isCloudOwner, {
      onTeamUsers: async (cloudUsers, hasPendingWrites) => {
        updateCloudPendingFlag('team', hasPendingWrites);
        if (cloudUsers.length === 0) return;

        const pending = await listPendingSyncOps();
        const pendingUserDeletes = new Set(
          pending.filter((op) => op.type === 'delete_team_user').map((op) => op.userId)
        );
        const pendingUserUpserts = new Map<string, AppUser>();
        for (const op of pending) {
          if (op.type === 'upsert_team_user') {
            pendingUserUpserts.set(op.userId, op.payload);
          }
        }

        const mergedMap = new Map<string, AppUser>();
        for (const cu of cloudUsers) {
          if (!pendingUserDeletes.has(cu.id)) {
            mergedMap.set(cu.id, pendingUserUpserts.get(cu.id) ?? cu);
          }
        }
        for (const [id, pu] of pendingUserUpserts.entries()) {
          if (!mergedMap.has(id)) {
            mergedMap.set(id, pu);
          }
        }
        const mergedList = Array.from(mergedMap.values());
        if (mergedList.length > 0) {
          setUsers(mergedList);
        }
      },
      onCategories: async (cloudCustomCats, hasPendingWrites) => {
        updateCloudPendingFlag('categories', hasPendingWrites);
        const pending = await listPendingSyncOps();
        const pendingCatDeletes = new Set(
          pending
            .filter((op) => op.type === 'delete_category')
            .map((op) => op.categoryId)
        );
        const pendingCatUpserts = new Map<string, CategoryOption>();
        for (const op of pending) {
          if (op.type === 'upsert_category') {
            pendingCatUpserts.set(op.categoryId, op.payload);
          }
        }

        const coreIds = new Set(CORE_CATEGORIES.map((c) => c.id));
        const customMap = new Map<string, CategoryOption>();
        for (const cat of cloudCustomCats) {
          if (!coreIds.has(cat.id) && !pendingCatDeletes.has(cat.id)) {
            customMap.set(cat.id, pendingCatUpserts.get(cat.id) ?? { ...cat, isBuiltin: false });
          }
        }
        for (const [id, pc] of pendingCatUpserts.entries()) {
          if (!coreIds.has(id)) {
            customMap.set(id, { ...pc, isBuiltin: false });
          }
        }
        setCategories([...CORE_CATEGORIES, ...Array.from(customMap.values())]);
      },
      onSessions: async (cloudMetas, hasPendingWrites) => {
        updateCloudPendingFlag('sessions', hasPendingWrites);
        setCloudSessionIds(new Set(cloudMetas.map((m) => m.id)));
        const pending = await listPendingSyncOps();
        const pendingSessDeletes = new Set(
          pending.filter((op) => op.type === 'delete_session').map((op) => op.sessionId)
        );
        const pendingSessUpserts = new Map<string, StocktakeSession>();
        for (const op of pending) {
          if (op.type === 'upsert_session') {
            const p = op.payload;
            const existingLocal = sessionsRef.current.find((s) => s.id === p.id);
            pendingSessUpserts.set(p.id, {
              id: p.id,
              clientName: p.clientName,
              requireExpiryDate: p.requireExpiryDate,
              unknownItemMode: p.unknownItemMode,
              defaultCategory: p.defaultCategory,
              createdAt: p.clientCreatedAt,
              updatedAt: p.clientUpdatedAt,
              status: p.status,
              finishedAt: p.finishedAtMs,
              expiresAt: p.expiresAtMs,
              createdByName: p.createdByName,
              items: existingLocal?.items ?? [],
              systemItems: existingLocal?.systemItems ?? [],
              systemFileName: p.systemFileName,
            });
          }
        }

        setSessions((prevLocal) => {
          const prevById = new Map(prevLocal.map((s) => [s.id, s]));
          const nextMap = new Map<string, StocktakeSession>();

          for (const meta of cloudMetas) {
            if (pendingSessDeletes.has(meta.id)) continue;
            const pendingOverride = pendingSessUpserts.get(meta.id);
            if (pendingOverride) {
              nextMap.set(meta.id, pendingOverride);
              continue;
            }
            const existingLocal = prevById.get(meta.id);
            nextMap.set(meta.id, {
              id: meta.id,
              clientName: meta.clientName,
              requireExpiryDate: meta.requireExpiryDate,
              unknownItemMode: meta.unknownItemMode,
              defaultCategory: meta.defaultCategory,
              createdAt: meta.clientCreatedAt,
              updatedAt: meta.clientUpdatedAt,
              status: meta.status,
              finishedAt: meta.finishedAtMs,
              expiresAt: meta.expiresAtMs,
              createdByName: meta.createdByName,
              items: existingLocal?.items ?? [],
              systemItems: existingLocal?.systemItems ?? [],
              systemFileName: meta.systemFileName,
            });
          }

          for (const [id, pendingSess] of pendingSessUpserts.entries()) {
            if (!nextMap.has(id)) {
              nextMap.set(id, pendingSess);
            }
          }

          const merged = purgeExpiredSessions(Array.from(nextMap.values())).sort(
            (a, b) => b.createdAt - a.createdAt
          );
          return merged;
        });
      },
      onCatalogItems: (cloudEntries, hasPendingWrites) => {
        updateCloudPendingFlag('catalog', hasPendingWrites);
        if (cloudEntries.length === 0) return;
        const current = catalogRef.current;
        const changed: CatalogEntry[] = [];
        for (const entry of cloudEntries) {
          const existing = current[entry.barcode];
          if (
            !existing ||
            existing.nameAr !== entry.nameAr ||
            existing.nameEn !== entry.nameEn ||
            existing.category !== entry.category ||
            (existing.shelf ?? '') !== (entry.shelf ?? '') ||
            existing.source !== entry.source
          ) {
            changed.push(entry);
          }
        }
        if (changed.length > 0) {
          void upsertCatalogEntries(changed);
          setCatalog((prev) => {
            const next = { ...prev };
            for (const entry of changed) {
              next[entry.barcode] = entry;
            }
            return next;
          });
        }
      },
      onError: () => {
        setCloudSyncError(true);
      },
    });

    return () => {
      cancelled = true;
      unsubWorkspace();
      pendingWritesRef.current = {};
      setCloudPendingWrites(false);
    };
  }, [isCloudConnected, isCloudOwner, triggerSyncFlush, updateCloudPendingFlag]);

  // Live items & system stock listener for currently active session
  useEffect(() => {
    const targetSessionId = activeSession?.id;
    if (!isCloudConnected || !targetSessionId) return;
    if (!isFirebaseVerifiedOwner && !cloudSessionIds.has(targetSessionId)) return;

    const unsubDetails = subscribeToSessionDetails(targetSessionId, {
      onItems: async (cloudItems, hasPendingWrites) => {
        updateCloudPendingFlag('items', hasPendingWrites);
        const pending = await listPendingSyncOps();
        const pendingDeletes = new Set(
          pending
            .filter(
              (op): op is Extract<PendingSyncOp, { type: 'delete_item' }> =>
                op.type === 'delete_item' && op.sessionId === targetSessionId
            )
            .map((op) => op.itemId)
        );
        const pendingUpserts = new Map<string, CountedItem>();
        for (const op of pending) {
          if (op.type === 'upsert_item' && op.sessionId === targetSessionId) {
            pendingUpserts.set(op.itemId, op.payload);
          }
        }

        const mergedMap = new Map<string, CountedItem>();
        for (const cItem of cloudItems) {
          if (pendingDeletes.has(cItem.id)) continue;
          const pItem = pendingUpserts.get(cItem.id);
          mergedMap.set(
            cItem.id,
            pItem && pItem.updatedAt >= cItem.updatedAt ? pItem : cItem
          );
        }
        for (const [id, pItem] of pendingUpserts.entries()) {
          if (!mergedMap.has(id)) {
            mergedMap.set(id, pItem);
          }
        }

        const mergedItems = Array.from(mergedMap.values()).sort(
          (a, b) => b.updatedAt - a.updatedAt
        );
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId ? { ...s, items: mergedItems } : s
          )
        );
      },
      onSystemStock: (systemItems, systemFileName, hasPendingWrites) => {
        updateCloudPendingFlag('system', hasPendingWrites);
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? { ...s, systemItems, systemFileName }
              : s
          )
        );
      },
      onError: () => {
        setCloudSyncError(true);
      },
    });

    return () => {
      unsubDetails();
      updateCloudPendingFlag('items', false);
      updateCloudPendingFlag('system', false);
    };
  }, [
    isCloudConnected,
    isFirebaseVerifiedOwner,
    cloudSessionIds,
    activeSession?.id,
    updateCloudPendingFlag,
  ]);

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    try {
      await resendVerificationForUser(firebaseUser);
      setVerificationFeedback(strings.login.verificationResentMsg);
    } catch (err) {
      console.error('Resend verification error:', err);
    }
  };

  const handleRefreshVerification = async () => {
    if (!firebaseUser) return;
    try {
      await firebaseUser.reload();
      const refreshed = auth.currentUser;
      setVerifyTick((t) => t + 1);
      if (refreshed?.emailVerified) {
        const profile = await syncFirebaseUserProfile(refreshed);
        setPrivateAuthReason(null);
        setFirebaseProfile(profile);
        setCurrentUserId(null);
        setDeviceCloudLock(false);
        setActiveTab(profile.role === 'owner' ? 'owner-dashboard' : 'quick-count');
        if (profile.role === 'owner') {
          listOwnerInvites()
            .then((invites) => setOwnerInvites(invites))
            .catch(() => {});
        }
      }
    } catch (err) {
      if (err instanceof UnauthorizedPrivateAccessError) {
        setPrivateAuthReason(err.reason);
        setFirebaseUser(null);
        setFirebaseProfile(null);
      } else {
        console.error('Verification refresh error:', err);
      }
    }
  };

  // --- Auth & User Management ---
  const handleLogin = (user: AppUser) => {
    setPrivateAuthReason(null);
    saveCurrentUserId(user.id);
    setCurrentUserId(user.id);
    const nextTab: AppTab =
      user.role === 'owner' ? 'owner-dashboard' : 'quick-count';
    saveActiveTab(nextTab);
    setActiveTab(nextTab);
    setDuplicatePrompt(null);
    void triggerSyncFlush(false, user.role === 'owner');
  };

  const handleSwitchUser = () => {
    setDuplicatePrompt(null);
    // Keep background cloud auth alive for Username + PIN switching on warehouse devices
    if (
      localUser &&
      (firebaseUser?.isAnonymous || (localUser.role === 'counter' && isCloudConnected))
    ) {
      if (!firebaseUser?.isAnonymous && isCloudConnected) {
        setDeviceCloudLock(true);
      }
      saveCurrentUserId(null);
      setCurrentUserId(null);
      return;
    }
    saveCurrentUserId(null);
    setCurrentUserId(null);
    setFirebaseProfile(null);
    setDeviceCloudLock(false);
    void signOutFirebase();
  };

  const handleUnlinkCloud = () => {
    saveCurrentUserId(null);
    setCurrentUserId(null);
    setFirebaseProfile(null);
    setDeviceCloudLock(false);
    void signOutFirebase();
  };

  const handleAddUser = (name: string, role: UserRole, pin: string) => {
    if (!isOwner) return;
    const newUser: AppUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      role,
      pin,
      isActive: true,
      createdAt: Date.now(),
    };
    setUsers((prev) => [...prev, newUser]);
    void queueSyncOps([makeTeamUserUpsertOp(newUser)]);
  };

  const handleUpdateUser = (
    userId: string,
    updates: { name?: string; pin?: string; isActive?: boolean }
  ) => {
    if (!isOwner) return;
    // If the signed-in Firebase owner changes the Owner secret code, sync to local owner record
    const targetOwnerId =
      firebaseAppUser && userId === firebaseAppUser.id
        ? ownerPinRecord?.id ?? 'owner-1'
        : userId;

    const oldUser = users.find((u) => u.id === targetOwnerId);
    const updatedUserObj = oldUser ? { ...oldUser, ...updates } : null;
    setUsers((prev) =>
      prev.map((u) => (u.id === targetOwnerId ? { ...u, ...updates } : u))
    );

    const opsToQueue: PendingSyncOp[] = [];
    if (updatedUserObj) {
      opsToQueue.push(makeTeamUserUpsertOp(updatedUserObj));
    }

    if (oldUser && updates.name && updates.name !== oldUser.name) {
      const oldName = oldUser.name;
      const nextName = updates.name;
      const currentSessions = sessionsRef.current;
      const updatedSessions = currentSessions.map((session) => {
        let sessionModified = false;
        const nextItems = session.items.map((item) => {
          const nextBreakdown = { ...item.userBreakdown };
          let itemChanged = false;
          if (nextBreakdown[oldName] !== undefined) {
            nextBreakdown[nextName] =
              (nextBreakdown[nextName] ?? 0) + nextBreakdown[oldName];
            delete nextBreakdown[oldName];
            itemChanged = true;
          }
          if (item.countedByName === oldName) {
            itemChanged = true;
          }
          if (!itemChanged) return item;
          sessionModified = true;
          const nextItem: CountedItem = {
            ...item,
            countedByName:
              item.countedByName === oldName ? nextName : item.countedByName,
            userBreakdown: nextBreakdown,
          };
          opsToQueue.push(makeItemUpsertOp(session.id, nextItem));
          return nextItem;
        });
        const nextCreatedBy =
          session.createdByName === oldName ? nextName : session.createdByName;
        if (nextCreatedBy !== session.createdByName || sessionModified) {
          return {
            ...session,
            createdByName: nextCreatedBy,
            items: nextItems,
          };
        }
        return session;
      });
      setSessions(updatedSessions);
    }

    if (opsToQueue.length > 0) {
      void queueSyncOps(opsToQueue);
    }
  };

  const handleDeleteUser = (userId: string) => {
    if (!isOwner || userId === currentUserId) return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    void queueSyncOps([makeTeamUserDeleteOp(userId)]);
  };

  // --- Session Management (Owner Only) ---
  const handleCreateSession = (
    clientName: string,
    requireExpiryDate: boolean,
    unknownItemMode: UnknownItemMode,
    defaultCategory: string
  ) => {
    if (!isOwner || !currentUser) return;
    const now = Date.now();
    const newSession: StocktakeSession = {
      id: createSessionId(),
      clientName,
      requireExpiryDate,
      unknownItemMode,
      defaultCategory: resolveCategoryId(defaultCategory, categories),
      createdAt: now,
      updatedAt: now,
      status: 'active',
      finishedAt: null,
      expiresAt: null,
      createdByName: currentUser.name,
      items: [],
      systemItems: [],
      systemFileName: '',
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    void queueSyncOps([makeSessionOp(newSession)]);
  };

  const handleUpdateActiveSessionSettings = (
    clientName: string,
    requireExpiryDate: boolean,
    unknownItemMode: UnknownItemMode,
    defaultCategory: string
  ) => {
    if (!isOwner || !activeSession) return;
    const updated: StocktakeSession = {
      ...activeSession,
      clientName,
      requireExpiryDate,
      unknownItemMode,
      defaultCategory: resolveCategoryId(defaultCategory, categories),
      updatedAt: Date.now(),
    };
    setSessions((prev) =>
      prev.map((session) => (session.id === updated.id ? updated : session))
    );
    void queueSyncOps([makeSessionOp(updated)]);
  };

  const handleOpenSession = (sessionId: string) => {
    if (!isOwner) return;
    const target = sessionsRef.current.find((s) => s.id === sessionId);
    const updatedTarget = target
      ? {
          ...target,
          status: 'active' as const,
          finishedAt: null,
          expiresAt: null,
          updatedAt: Date.now(),
        }
      : null;
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId && updatedTarget ? updatedTarget : s))
    );
    setActiveSessionId(sessionId);
    if (updatedTarget) {
      void queueSyncOps([makeSessionOp(updatedTarget)]);
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    if (!isOwner) return;
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
    void queueSyncOps([makeDeleteSessionOp(sessionId)]);
  };

  const handleFinishAndArchiveSession = () => {
    if (!isOwner || !activeSession) return;
    const now = Date.now();
    const archivedSession: StocktakeSession = {
      ...activeSession,
      status: 'archived',
      finishedAt: now,
      expiresAt: now + SEVEN_DAYS_MS,
      updatedAt: now,
    };
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? archivedSession : s))
    );
    setActiveSessionId(null);
    setDuplicatePrompt(null);
    void queueSyncOps([makeSessionOp(archivedSession)]);
  };

  const handleAddCustomCategory = (nameAr: string, nameEn: string): boolean => {
    if (!isOwner) return false;
    const cleanAr = nameAr.trim();
    const cleanEn = nameEn.trim() || cleanAr;
    if (!cleanAr) return false;

    const duplicate = categories.some(
      (cat) =>
        cat.nameAr.trim().toLowerCase() === cleanAr.toLowerCase() ||
        cat.nameEn.trim().toLowerCase() === cleanEn.toLowerCase()
    );
    if (duplicate) return false;

    const nextOption: CategoryOption = {
      id: createCustomCategoryId(cleanAr),
      nameAr: cleanAr,
      nameEn: cleanEn,
      isBuiltin: false,
    };
    setCategories((prev) => [...prev, nextOption]);
    void queueSyncOps([makeCategoryUpsertOp(nextOption)]);
    return true;
  };

  const handleDeleteCustomCategory = (categoryId: string) => {
    if (!isOwner) return;
    const target = categories.find((c) => c.id === categoryId);
    if (!target || target.isBuiltin) return;
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    void queueSyncOps([makeCategoryDeleteOp(categoryId)]);
  };

  const handleUpdateCatalogEntryCategory = (barcode: string, nextCategory: string) => {
    if (!isOwner) return;
    const existing = lookupCatalogEntry(catalog, barcode);
    if (!existing) return;
    const cleanCategory = resolveCategoryId(nextCategory, categories);
    const updated: CatalogEntry = {
      ...existing,
      category: cleanCategory,
      source: existing.source === 'imported' ? 'imported' : 'learned',
    };
    setCatalog((prev) => ({
      ...prev,
      [existing.barcode]: updated,
    }));
    void upsertCatalogEntries([updated]);
    void queueSyncOps([makeCatalogUpsertOp(updated)]);
  };

  const handleUpdateCatalogEntriesShelf = (
    barcodes: string[],
    nextShelf: string
  ) => {
    if (!isOwner || barcodes.length === 0) return;
    const cleanShelf = nextShelf.trim().slice(0, 80);
    const currentCatalog = catalogRef.current;
    const nextMap = { ...currentCatalog };
    const updatedEntries: CatalogEntry[] = [];
    const seen = new Set<string>();

    for (const rawCode of barcodes) {
      const existing = nextMap[rawCode] ?? lookupCatalogEntry(nextMap, rawCode);
      if (!existing || seen.has(existing.barcode)) continue;
      seen.add(existing.barcode);
      if ((existing.shelf ?? '') === cleanShelf) continue;

      const updated: CatalogEntry = {
        ...existing,
        source: existing.source === 'imported' ? 'imported' : 'learned',
      };
      if (cleanShelf) {
        updated.shelf = cleanShelf;
      } else {
        delete updated.shelf;
      }
      nextMap[existing.barcode] = updated;
      updatedEntries.push(updated);
    }

    if (updatedEntries.length === 0) return;

    setCatalog(nextMap);
    void upsertCatalogEntries(updatedEntries);
    void queueSyncOps(
      updatedEntries.slice(0, 2000).map((entry) => makeCatalogUpsertOp(entry))
    );
  };

  const learnCatalogItem = (
    barcode: string,
    rawName: string,
    categoryInput?: string,
    shelfInput?: string
  ) => {
    const trimmedRaw = rawName.trim();
    const cleanName =
      trimmedRaw === 'صنف غير مسجل' ||
      trimmedRaw === 'Unregistered Item' ||
      trimmedRaw === 'Unregistered item'
        ? ''
        : trimmedRaw;
    const cleanShelf =
      shelfInput !== undefined ? shelfInput.trim().slice(0, 80) : undefined;

    if (!barcode || (!cleanName && !cleanShelf)) {
      return;
    }
    const existing = lookupCatalogEntry(catalog, barcode);
    const resolvedCategory = categoryInput
      ? resolveCategoryId(categoryInput, categories)
      : existing?.category;
    const resolvedShelf =
      cleanShelf !== undefined
        ? cleanShelf || undefined
        : existing?.shelf?.trim() || undefined;

    if (
      existing &&
      (!cleanName || formatCatalogDisplayName(existing, locale) === cleanName) &&
      (!resolvedCategory || existing.category === resolvedCategory) &&
      (cleanShelf === undefined || (existing.shelf ?? '') === (resolvedShelf ?? ''))
    ) {
      return;
    }
    const hasArabic = /[\u0600-\u06FF]/.test(cleanName);
    const nextEntry: CatalogEntry = {
      barcode,
      gtin14: /^\d{13}$/.test(barcode) ? `0${barcode}` : existing?.gtin14,
      nameAr: cleanName && hasArabic ? cleanName : existing?.nameAr ?? '',
      nameEn: cleanName && !hasArabic ? cleanName : existing?.nameEn ?? '',
      category: resolvedCategory,
      ...(resolvedShelf ? { shelf: resolvedShelf } : {}),
      source: existing?.source === 'imported' ? 'imported' : 'learned',
    };
    setCatalog((prev) => ({
      ...prev,
      [barcode]: nextEntry,
    }));
    void upsertCatalogEntries([nextEntry]);
    void queueSyncOps([makeCatalogUpsertOp(nextEntry)]);
  };

  const handleImportCatalogEntries = async (
    entries: CatalogEntry[],
    onProgress?: (saved: number, total: number) => void
  ) => {
    if (!isOwner || entries.length === 0) return;

    // Auto-discover any custom categories present in the imported Excel/CSV
    const discovered = new Map<string, CategoryOption>();
    const knownLower = new Set<string>();
    for (const c of categories) {
      knownLower.add(c.id.toLowerCase());
      knownLower.add(c.nameAr.trim().toLowerCase());
      knownLower.add(c.nameEn.trim().toLowerCase());
    }

    const normalizedEntries: CatalogEntry[] = entries.map((entry) => {
      const rawCat = entry.category?.trim();
      if (!rawCat) return entry;
      const resolved = resolveCategoryId(rawCat, categories);
      if (CORE_CATEGORIES.some((c) => c.id === resolved)) {
        return { ...entry, category: resolved };
      }
      const lower = resolved.toLowerCase();
      if (knownLower.has(lower)) {
        const matched = categories.find(
          (c) =>
            c.id.toLowerCase() === lower ||
            c.nameAr.trim().toLowerCase() === lower ||
            c.nameEn.trim().toLowerCase() === lower
        );
        return { ...entry, category: matched ? matched.id : resolved };
      }
      const existingDiscovered = discovered.get(lower);
      if (existingDiscovered) {
        return { ...entry, category: existingDiscovered.id };
      }
      const newCat: CategoryOption = {
        id: createCustomCategoryId(rawCat),
        nameAr: rawCat,
        nameEn: rawCat,
        isBuiltin: false,
      };
      discovered.set(lower, newCat);
      knownLower.add(lower);
      return { ...entry, category: newCat.id };
    });

    const discoveredList = Array.from(discovered.values());
    if (discoveredList.length > 0) {
      setCategories((prev) => [...prev, ...discoveredList]);
    }

    await upsertCatalogEntries(normalizedEntries, onProgress);
    setCatalog((prev) => {
      const next = { ...prev };
      for (let i = 0; i < normalizedEntries.length; i += 1) {
        const entry = normalizedEntries[i];
        next[entry.barcode] = entry;
      }
      return next;
    });

    // Queue discovered categories + up to 2000 catalog items for cloud sync
    const syncOps: PendingSyncOp[] = [
      ...discoveredList.map((cat) => makeCategoryUpsertOp(cat)),
      ...normalizedEntries.slice(0, 2000).map((entry) => makeCatalogUpsertOp(entry)),
    ];
    void queueSyncOps(syncOps);
  };

  const handleClearImportedCatalog = async () => {
    if (!isOwner) return;
    const cleaned = await clearImportedCatalogEntries();
    setCatalog(cleaned);
    void queueSyncOps([makeClearImportedCatalogOp()]);
  };

  const handleResetCatalog = async () => {
    if (!isOwner) return;
    const base = await resetCatalogToBuiltin();
    setCatalog(base);
    void queueSyncOps([makeClearImportedCatalogOp()]);
  };

  // --- Counting & Smart Duplicate Interception ---
  const handleAttemptAddItem = (
    rawBarcode: string,
    rawNameInput: string,
    qtyToAdd: number,
    rawExpiryDate: string,
    rawBatchNumber?: string,
    rawCategoryInput?: string,
    rawShelfInput?: string
  ): { status: 'added'; item: CountedItem } | { status: 'duplicate' } => {
    if (!currentUser || !activeSession) {
      return { status: 'duplicate' };
    }

    const barcode = rawBarcode.trim();
    const typedName = rawNameInput.trim();
    const expiryDate = activeSession.requireExpiryDate ? rawExpiryDate.trim() : '';
    const batchNumber = rawBatchNumber?.trim() || undefined;
    const itemId = makeCountedItemId(barcode, expiryDate, currentUser.id);
    const catalogMatch = lookupCatalogEntry(catalog, barcode);
    const knownName = formatCatalogDisplayName(catalogMatch, locale);
    const resolvedName = typedName || knownName;
    const resolvedCategory = resolveCategoryId(
      rawCategoryInput ||
        catalogMatch?.category ||
        activeSession.defaultCategory ||
        'other',
      categories
    );
    const resolvedShelf =
      rawShelfInput?.trim().slice(0, 80) || catalogMatch?.shelf?.trim() || '';

    // 1. Check duplicate barcode for THIS user (matching itemId = barcode + expiry + userId)
    const existingById = activeSession.items.find((entry) => entry.id === itemId);
    if (existingById) {
      playDuplicateBeep();
      setDuplicatePrompt({
        type: 'barcode',
        itemId,
        barcode,
        expiryDate,
        batchNumber,
        existingItem: existingById,
        pendingQty: qtyToAdd,
        pendingName: typedName,
        pendingCategory: resolvedCategory,
        pendingShelf: resolvedShelf || undefined,
      });
      return { status: 'duplicate' };
    }

    // 2. Check duplicate item name under a different barcode within THIS user's counts
    if (resolvedName) {
      const normalizedNewName = resolvedName.toLowerCase();
      const existingByName = activeSession.items.find(
        (entry) =>
          isCountedItemOwnedByUser(entry, currentUser) &&
          entry.barcode !== barcode &&
          entry.name.trim().toLowerCase() === normalizedNewName
      );
      if (existingByName) {
        playDuplicateBeep();
        setDuplicatePrompt({
          type: 'name',
          barcode,
          name: resolvedName,
          category: resolvedCategory,
          shelf: resolvedShelf || undefined,
          expiryDate,
          batchNumber,
          qty: qtyToAdd,
          existingItem: existingByName,
        });
        return { status: 'duplicate' };
      }
    }

    setDuplicatePrompt(null);

    if (typedName || resolvedShelf) {
      learnCatalogItem(barcode, typedName, resolvedCategory, resolvedShelf || undefined);
    }

    const newItem: CountedItem = {
      id: itemId,
      barcode,
      name: resolvedName,
      category: resolvedCategory,
      ...(resolvedShelf ? { shelf: resolvedShelf } : {}),
      expiryDate,
      ...(batchNumber ? { batchNumber } : {}),
      quantity: qtyToAdd,
      updatedAt: Date.now(),
      countedById: currentUser.id,
      countedByName: currentUser.name,
      userBreakdown: { [currentUser.name]: qtyToAdd },
    };

    updateActiveSession((session) => ({
      ...session,
      items: [newItem, ...session.items],
    }));
    void queueSyncOps([makeItemUpsertOp(activeSession.id, newItem)]);

    playScanBeep();
    return { status: 'added', item: newItem };
  };

  // Duplicate Prompt Actions
  const handleIncrementDuplicateBarcode = () => {
    if (
      !duplicatePrompt ||
      duplicatePrompt.type !== 'barcode' ||
      !currentUser ||
      !activeSession
    ) {
      return;
    }

    const {
      itemId,
      barcode,
      pendingQty,
      pendingName,
      pendingCategory,
      pendingShelf,
      batchNumber,
    } = duplicatePrompt;
    if (pendingName || pendingShelf) {
      learnCatalogItem(barcode, pendingName, pendingCategory, pendingShelf);
    }

    const catalogEntry = lookupCatalogEntry(catalog, barcode);
    const catalogFallback = formatCatalogDisplayName(catalogEntry, locale);

    const idx = activeSession.items.findIndex((i) => i.id === itemId);
    if (idx !== -1) {
      const existing = activeSession.items[idx];
      const nextBreakdown = {
        ...existing.userBreakdown,
        [currentUser.name]:
          (existing.userBreakdown[currentUser.name] ?? 0) + pendingQty,
      };
      const resolvedShelf =
        pendingShelf?.trim() ||
        existing.shelf?.trim() ||
        catalogEntry?.shelf?.trim() ||
        '';
      const updatedItem: CountedItem = {
        ...existing,
        name: pendingName || existing.name || catalogFallback,
        category:
          existing.category && existing.category !== 'other'
            ? existing.category
            : pendingCategory || existing.category || activeSession.defaultCategory || 'other',
        ...(resolvedShelf ? { shelf: resolvedShelf } : {}),
        ...(batchNumber && !existing.batchNumber ? { batchNumber } : {}),
        quantity: existing.quantity + pendingQty,
        updatedAt: Date.now(),
        countedById: currentUser.id,
        countedByName: currentUser.name,
        userBreakdown: nextBreakdown,
      };
      const nextItems = [...activeSession.items];
      nextItems.splice(idx, 1);
      updateActiveSession((session) => ({
        ...session,
        items: [updatedItem, ...nextItems],
      }));
      void queueSyncOps([makeItemUpsertOp(activeSession.id, updatedItem)]);
    }

    playScanBeep();
    setDuplicatePrompt(null);
  };

  const handleSaveManualDuplicateQty = (nextTotalQty: number) => {
    if (
      !duplicatePrompt ||
      duplicatePrompt.type !== 'barcode' ||
      !currentUser ||
      !activeSession
    ) {
      return;
    }

    const {
      itemId,
      barcode,
      pendingName,
      pendingCategory,
      pendingShelf,
      existingItem,
      batchNumber,
    } = duplicatePrompt;
    const hasOtherUsers = Object.entries(existingItem.userBreakdown).some(
      ([uName, qty]) => uName !== currentUser.name && qty > 0
    );
    if (!isOwner && hasOtherUsers) {
      return;
    }

    const clampedTotal = Math.max(1, nextTotalQty);
    if (pendingName || pendingShelf) {
      learnCatalogItem(barcode, pendingName, pendingCategory, pendingShelf);
    }

    const catalogEntry = lookupCatalogEntry(catalog, barcode);
    const catalogFallback = formatCatalogDisplayName(catalogEntry, locale);

    const idx = activeSession.items.findIndex((i) => i.id === itemId);
    if (idx !== -1) {
      const existing = activeSession.items[idx];
      const otherUsersQty = Object.entries(existing.userBreakdown).reduce(
        (sum, [uName, q]) => (uName === currentUser.name ? sum : sum + q),
        0
      );

      let nextBreakdown: Record<string, number>;
      if (clampedTotal >= otherUsersQty) {
        const myShare = clampedTotal - otherUsersQty;
        nextBreakdown = { ...existing.userBreakdown };
        if (myShare > 0) {
          nextBreakdown[currentUser.name] = myShare;
        } else {
          delete nextBreakdown[currentUser.name];
        }
      } else {
        nextBreakdown = { [currentUser.name]: clampedTotal };
      }

      const resolvedShelf =
        pendingShelf?.trim() ||
        existing.shelf?.trim() ||
        catalogEntry?.shelf?.trim() ||
        '';
      const updatedItem: CountedItem = {
        ...existing,
        name: pendingName || existing.name || catalogFallback,
        category:
          existing.category && existing.category !== 'other'
            ? existing.category
            : pendingCategory || existing.category || activeSession.defaultCategory || 'other',
        ...(resolvedShelf ? { shelf: resolvedShelf } : {}),
        ...(batchNumber && !existing.batchNumber ? { batchNumber } : {}),
        quantity: clampedTotal,
        updatedAt: Date.now(),
        countedById: currentUser.id,
        countedByName: currentUser.name,
        userBreakdown: nextBreakdown,
      };
      const nextItems = [...activeSession.items];
      nextItems.splice(idx, 1);
      updateActiveSession((session) => ({
        ...session,
        items: [updatedItem, ...nextItems],
      }));
      void queueSyncOps([makeItemUpsertOp(activeSession.id, updatedItem)]);
    }

    playScanBeep();
    setDuplicatePrompt(null);
  };

  const handleMergeByName = () => {
    if (
      !duplicatePrompt ||
      duplicatePrompt.type !== 'name' ||
      !currentUser ||
      !activeSession
    ) {
      return;
    }

    const { existingItem, qty } = duplicatePrompt;
    const idx = activeSession.items.findIndex((i) => i.id === existingItem.id);
    if (idx !== -1) {
      const existing = activeSession.items[idx];
      const nextBreakdown = {
        ...existing.userBreakdown,
        [currentUser.name]: (existing.userBreakdown[currentUser.name] ?? 0) + qty,
      };
      const updated: CountedItem = {
        ...existing,
        quantity: existing.quantity + qty,
        updatedAt: Date.now(),
        countedById: currentUser.id,
        countedByName: currentUser.name,
        userBreakdown: nextBreakdown,
      };
      const nextItems = [...activeSession.items];
      nextItems.splice(idx, 1);
      updateActiveSession((session) => ({
        ...session,
        items: [updated, ...nextItems],
      }));
      void queueSyncOps([makeItemUpsertOp(activeSession.id, updated)]);
    }

    playScanBeep();
    setDuplicatePrompt(null);
  };

  const handleSaveSeparateByName = () => {
    if (
      !duplicatePrompt ||
      duplicatePrompt.type !== 'name' ||
      !currentUser ||
      !activeSession
    ) {
      return;
    }

    const { barcode, name, category, shelf, expiryDate, qty, batchNumber } =
      duplicatePrompt;
    const cleanShelf = shelf?.trim().slice(0, 80) || '';
    if (name || cleanShelf) {
      learnCatalogItem(barcode, name, category, cleanShelf || undefined);
    }

    const separateItem: CountedItem = {
      id: makeCountedItemId(barcode, expiryDate, currentUser.id),
      barcode,
      name,
      category,
      ...(cleanShelf ? { shelf: cleanShelf } : {}),
      expiryDate,
      ...(batchNumber ? { batchNumber } : {}),
      quantity: qty,
      updatedAt: Date.now(),
      countedById: currentUser.id,
      countedByName: currentUser.name,
      userBreakdown: { [currentUser.name]: qty },
    };

    updateActiveSession((session) => ({
      ...session,
      items: [separateItem, ...session.items],
    }));
    void queueSyncOps([makeItemUpsertOp(activeSession.id, separateItem)]);

    playScanBeep();
    setDuplicatePrompt(null);
  };

  // --- Item Card Mutations (Role-Protected) ---
  const handleUpdateItemQty = (itemId: string, nextQty: number) => {
    if (!currentUser || !activeSession) return;
    const target = activeSession.items.find((i) => i.id === itemId);
    if (!target) return;

    if (!isOwner && !isCountedItemOwnedByUser(target, currentUser)) return;

    const clamped = Math.max(1, nextQty);
    const delta = clamped - target.quantity;
    const nextBreakdown = { ...target.userBreakdown };
    let finalBreakdown: Record<string, number> = nextBreakdown;
    if (delta >= 0) {
      nextBreakdown[currentUser.name] =
        (nextBreakdown[currentUser.name] ?? 0) + delta;
    } else {
      const otherUsersQty = Object.entries(nextBreakdown).reduce(
        (sum, [uName, q]) => (uName === currentUser.name ? sum : sum + q),
        0
      );
      if (clamped >= otherUsersQty) {
        const myShare = clamped - otherUsersQty;
        if (myShare > 0) nextBreakdown[currentUser.name] = myShare;
        else delete nextBreakdown[currentUser.name];
      } else {
        finalBreakdown = { [currentUser.name]: clamped };
      }
    }

    const updatedItem: CountedItem = {
      ...target,
      quantity: clamped,
      updatedAt: Date.now(),
      countedById: currentUser.id,
      countedByName: currentUser.name,
      userBreakdown: finalBreakdown,
    };

    updateActiveSession((session) => ({
      ...session,
      items: session.items.map((item) =>
        item.id === itemId ? updatedItem : item
      ),
    }));
    void queueSyncOps([makeItemUpsertOp(activeSession.id, updatedItem)]);
  };

  const handleUpdateItemName = (itemId: string, nextName: string) => {
    if (!currentUser || !activeSession) return;
    const target = activeSession.items.find((i) => i.id === itemId);
    if (!target) return;

    if (!isOwner && !isCountedItemOwnedByUser(target, currentUser)) return;

    const updatedItem: CountedItem = {
      ...target,
      name: nextName,
      updatedAt: Date.now(),
      countedById: currentUser.id,
      countedByName: currentUser.name,
    };

    updateActiveSession((session) => ({
      ...session,
      items: session.items.map((item) =>
        item.id === itemId ? updatedItem : item
      ),
    }));
    void queueSyncOps([makeItemUpsertOp(activeSession.id, updatedItem)]);

    const trimmed = nextName.trim();
    if (trimmed) {
      learnCatalogItem(target.barcode, trimmed, target.category);
    }
  };

  const handleUpdateItemCategory = (itemId: string, nextCategory: string) => {
    if (!currentUser || !activeSession) return;
    const target = activeSession.items.find((i) => i.id === itemId);
    if (!target) return;

    if (!isOwner && !isCountedItemOwnedByUser(target, currentUser)) return;

    const cleanCategory = resolveCategoryId(nextCategory, categories);
    const updatedItem: CountedItem = {
      ...target,
      category: cleanCategory,
      updatedAt: Date.now(),
      countedById: currentUser.id,
      countedByName: currentUser.name,
    };

    updateActiveSession((session) => ({
      ...session,
      items: session.items.map((item) =>
        item.id === itemId ? updatedItem : item
      ),
    }));

    const opsToQueue: PendingSyncOp[] = [
      makeItemUpsertOp(activeSession.id, updatedItem),
    ];

    const existingEntry = lookupCatalogEntry(catalog, target.barcode);
    if (existingEntry) {
      const updatedEntry: CatalogEntry = {
        ...existingEntry,
        category: cleanCategory,
        source: existingEntry.source === 'imported' ? 'imported' : 'learned',
      };
      setCatalog((prev) => ({
        ...prev,
        [existingEntry.barcode]: updatedEntry,
      }));
      void upsertCatalogEntries([updatedEntry]);
      opsToQueue.push(makeCatalogUpsertOp(updatedEntry));
    }

    void queueSyncOps(opsToQueue);
  };

  const handleUpdateItemShelf = (itemId: string, nextShelf: string) => {
    if (!currentUser || !activeSession) return;
    const target = activeSession.items.find((i) => i.id === itemId);
    if (!target) return;

    if (!isOwner && !isCountedItemOwnedByUser(target, currentUser)) return;

    const cleanShelf = nextShelf.trim().slice(0, 80);
    const updatedItem: CountedItem = {
      ...target,
      updatedAt: Date.now(),
      countedById: currentUser.id,
      countedByName: currentUser.name,
    };
    if (cleanShelf) {
      updatedItem.shelf = cleanShelf;
    } else {
      delete updatedItem.shelf;
    }

    updateActiveSession((session) => ({
      ...session,
      items: session.items.map((item) =>
        item.id === itemId ? updatedItem : item
      ),
    }));

    const opsToQueue: PendingSyncOp[] = [
      makeItemUpsertOp(activeSession.id, updatedItem),
    ];

    const existingEntry = lookupCatalogEntry(catalog, target.barcode);
    if (existingEntry && (existingEntry.shelf ?? '') !== cleanShelf) {
      const updatedEntry: CatalogEntry = {
        ...existingEntry,
        source: existingEntry.source === 'imported' ? 'imported' : 'learned',
      };
      if (cleanShelf) {
        updatedEntry.shelf = cleanShelf;
      } else {
        delete updatedEntry.shelf;
      }
      setCatalog((prev) => ({
        ...prev,
        [existingEntry.barcode]: updatedEntry,
      }));
      void upsertCatalogEntries([updatedEntry]);
      opsToQueue.push(makeCatalogUpsertOp(updatedEntry));
    }

    void queueSyncOps(opsToQueue);
  };

  const handleDeleteItem = (itemId: string) => {
    if (!isOwner || !activeSession) return;
    updateActiveSession((session) => ({
      ...session,
      items: session.items.filter((item) => item.id !== itemId),
    }));
    void queueSyncOps([makeItemDeleteOp(activeSession.id, itemId)]);
  };

  const handleClearAll = () => {
    if (!isOwner || !activeSession) return;
    const deletedIds = activeSession.items.map((item) => item.id);
    updateActiveSession((session) => ({
      ...session,
      items: [],
    }));
    if (deletedIds.length > 0) {
      void queueSyncOps(
        deletedIds.map((id) => makeItemDeleteOp(activeSession.id, id))
      );
    }
  };

  const handleOwnerUpdateItem = (
    itemId: string,
    updates: {
      name?: string;
      category?: string;
      shelf?: string;
      expiryDate?: string;
      quantity?: number;
    }
  ) => {
    if (!isOwner || !activeSession) return;
    const nextCategory =
      updates.category !== undefined
        ? resolveCategoryId(updates.category, categories)
        : undefined;
    const nextShelf =
      updates.shelf !== undefined ? updates.shelf.trim().slice(0, 80) : undefined;

    const opsToQueue: PendingSyncOp[] = [];
    const target = activeSession.items.find((i) => i.id === itemId);
    if (target && (nextCategory !== undefined || nextShelf !== undefined)) {
      const existingEntry = lookupCatalogEntry(catalog, target.barcode);
      if (existingEntry) {
        const updatedEntry: CatalogEntry = {
          ...existingEntry,
          category: nextCategory !== undefined ? nextCategory : existingEntry.category,
          source: existingEntry.source === 'imported' ? 'imported' : 'learned',
        };
        if (nextShelf !== undefined) {
          if (nextShelf) updatedEntry.shelf = nextShelf;
          else delete updatedEntry.shelf;
        }
        setCatalog((prev) => ({
          ...prev,
          [existingEntry.barcode]: updatedEntry,
        }));
        void upsertCatalogEntries([updatedEntry]);
        opsToQueue.push(makeCatalogUpsertOp(updatedEntry));
      }
    }

    if (target) {
      const nextQty =
        updates.quantity !== undefined ? Math.max(1, updates.quantity) : target.quantity;
      let nextBreakdown = target.userBreakdown;
      if (updates.quantity !== undefined && nextQty !== target.quantity) {
        const delta = nextQty - target.quantity;
        nextBreakdown = { ...target.userBreakdown };
        const ownerOrLastUser = target.countedByName || currentUser?.name || 'Owner';
        nextBreakdown[ownerOrLastUser] = Math.max(
          0,
          (nextBreakdown[ownerOrLastUser] ?? 0) + delta
        );
      }
      const updatedOwnerItem: CountedItem = {
        ...target,
        name: updates.name !== undefined ? updates.name : target.name,
        category: nextCategory !== undefined ? nextCategory : target.category,
        expiryDate:
          updates.expiryDate !== undefined ? updates.expiryDate : target.expiryDate,
        quantity: nextQty,
        userBreakdown: nextBreakdown,
        updatedAt: Date.now(),
      };
      if (nextShelf !== undefined) {
        if (nextShelf) updatedOwnerItem.shelf = nextShelf;
        else delete updatedOwnerItem.shelf;
      }

      updateActiveSession((session) => ({
        ...session,
        items: session.items.map((item) =>
          item.id === itemId ? updatedOwnerItem : item
        ),
      }));
      opsToQueue.push(makeItemUpsertOp(activeSession.id, updatedOwnerItem));
    }

    if (opsToQueue.length > 0) {
      void queueSyncOps(opsToQueue);
    }
  };

  const handleUploadSystemItems = (items: SystemItem[], fileName: string) => {
    if (!isOwner || !activeSession) return;
    const updatedSess: StocktakeSession = {
      ...activeSession,
      systemItems: items,
      systemFileName: fileName,
      updatedAt: Date.now(),
    };
    setSessions((prev) =>
      prev.map((session) => (session.id === updatedSess.id ? updatedSess : session))
    );

    const learned: CatalogEntry[] = [];
    setCatalog((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const sys of items) {
        if (sys.name && !next[sys.barcode]) {
          const hasArabic = /[\u0600-\u06FF]/.test(sys.name);
          const entry: CatalogEntry = {
            barcode: sys.barcode,
            gtin14: /^\d{13}$/.test(sys.barcode) ? `0${sys.barcode}` : undefined,
            nameAr: hasArabic ? sys.name : '',
            nameEn: !hasArabic ? sys.name : '',
            source: 'learned',
          };
          next[sys.barcode] = entry;
          learned.push(entry);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    if (learned.length > 0) {
      void upsertCatalogEntries(learned);
    }

    void queueSyncOps([
      makeSessionOp(updatedSess),
      makeSystemStockOp(updatedSess.id, fileName, items),
      ...learned.slice(0, 500).map((entry) => makeCatalogUpsertOp(entry)),
    ]);
  };

  const handleClearSystemItems = () => {
    if (!isOwner || !activeSession) return;
    const updatedSess: StocktakeSession = {
      ...activeSession,
      systemItems: [],
      systemFileName: '',
      updatedAt: Date.now(),
    };
    setSessions((prev) =>
      prev.map((session) => (session.id === updatedSess.id ? updatedSess : session))
    );
    void queueSyncOps([
      makeSessionOp(updatedSess),
      makeSystemStockOp(updatedSess.id, '', []),
    ]);
  };

  const handleApplyConsolidatedToActive = (rows: ConsolidatedExternalRow[]) => {
    if (!isOwner || !activeSession || !currentUser) return;

    const changedItems: CountedItem[] = [];
    const map = new Map<string, CountedItem>();
    for (const item of activeSession.items) {
      map.set(item.id, {
        ...item,
        userBreakdown: { ...item.userBreakdown },
      });
    }

    for (const row of rows) {
      const key = makeCountedItemId(row.barcode, row.expiryDate);
      const existing = map.get(key);
      const catalogMatch = lookupCatalogEntry(catalog, row.barcode);
      const fallbackName = formatCatalogDisplayName(catalogMatch, locale);
      const resolvedCat = resolveCategoryId(
        row.category ||
          catalogMatch?.category ||
          activeSession.defaultCategory ||
          'other',
        categories
      );

      const resolvedShelf = row.shelf?.trim() || catalogMatch?.shelf?.trim() || '';

      if (!existing) {
        const usersKeys = Object.keys(row.userBreakdown);
        const created: CountedItem = {
          id: key,
          barcode: row.barcode,
          name: row.name || fallbackName || '',
          category: resolvedCat,
          ...(resolvedShelf ? { shelf: resolvedShelf } : {}),
          expiryDate: row.expiryDate,
          quantity: row.totalQty,
          updatedAt: Date.now(),
          countedById: currentUser.id,
          countedByName: usersKeys[usersKeys.length - 1] ?? currentUser.name,
          userBreakdown: { ...row.userBreakdown },
        };
        map.set(key, created);
        changedItems.push(created);
      } else {
        const nextBreakdown = { ...existing.userBreakdown };
        for (const [uName, uQty] of Object.entries(row.userBreakdown)) {
          nextBreakdown[uName] = (nextBreakdown[uName] ?? 0) + uQty;
        }
        const usersKeys = Object.keys(row.userBreakdown);
        const finalShelf = existing.shelf?.trim() || resolvedShelf;
        const merged: CountedItem = {
          ...existing,
          name: existing.name || row.name || fallbackName || '',
          category:
            existing.category && existing.category !== 'other'
              ? existing.category
              : resolvedCat,
          ...(finalShelf ? { shelf: finalShelf } : {}),
          quantity: existing.quantity + row.totalQty,
          updatedAt: Date.now(),
          countedByName: usersKeys[usersKeys.length - 1] ?? existing.countedByName,
          userBreakdown: nextBreakdown,
        };
        map.set(key, merged);
        changedItems.push(merged);
      }
    }

    const nextItemsList = Array.from(map.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
    updateActiveSession((session) => ({
      ...session,
      items: nextItemsList,
    }));

    if (changedItems.length > 0) {
      void queueSyncOps(
        changedItems.map((item) => makeItemUpsertOp(activeSession.id, item))
      );
    }
  };

  const duplicateCanEditManual = (() => {
    if (!duplicatePrompt || duplicatePrompt.type !== 'barcode' || !currentUser) {
      return false;
    }
    if (isOwner) return true;
    return isCountedItemOwnedByUser(duplicatePrompt.existingItem, currentUser);
  })();

  const activeSessionNumber = (() => {
    if (!activeSession) return 1;
    const ordered = [...sessions].sort((a, b) => a.createdAt - b.createdAt);
    const idx = ordered.findIndex((s) => s.id === activeSession.id);
    return idx >= 0 ? idx + 1 : 1;
  })();

  const isolatedSessionItems =
    activeSession && currentUser
      ? isOwner
        ? activeSession.items
        : activeSession.items.filter((item) =>
            isCountedItemOwnedByUser(item, currentUser)
          )
      : [];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 dark:bg-[#0A0A0A] dark:text-neutral-100 transition-colors">
      <AppHeader
        strings={strings}
        theme={theme}
        currentUser={currentUser}
        syncState={syncState}
        pendingCount={pendingOutboxCount}
        onSyncNow={() => void triggerSyncFlush(true)}
        onToggleLocale={() => setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onSwitchUser={handleSwitchUser}
      />

      {syncToast && (
        <div
          role="status"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-6 z-50 max-w-sm ms-auto bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2 text-xs sm:text-sm font-bold"
        >
          <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{syncToast}</span>
        </div>
      )}

      {!currentUser &&
      firebaseUser &&
      !firebaseUser.isAnonymous &&
      !firebaseUser.emailVerified ? (
        <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F75D08]/10 border border-[#F75D08]/25 flex items-center justify-center mx-auto">
              <MailCheck
                className="w-6 h-6 text-[#C84600] dark:text-[#FE8F45]"
                aria-hidden="true"
              />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-neutral-950 dark:text-white">
                {strings.login.verifyEmailBannerTitle}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {strings.login.verifyEmailBannerBody(firebaseUser.email ?? '')}
              </p>
            </div>

            {verificationFeedback && (
              <div
                role="status"
                className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200"
              >
                {verificationFeedback}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleRefreshVerification}
                className="w-full min-h-[46px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D94B02] dark:bg-[#F75D08] hover:bg-[#BE4000] dark:hover:bg-[#FE8F45] text-white dark:text-neutral-950 text-sm font-bold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>{strings.login.verifyEmailRefreshBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleResendVerification}
                className="w-full min-h-[44px] px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0A0A0A] text-neutral-800 dark:text-neutral-200 text-xs sm:text-sm font-semibold hover:border-[#F75D08] cursor-pointer"
              >
                {strings.login.resendVerificationBtn}
              </button>

              <button
                type="button"
                onClick={handleSwitchUser}
                className="w-full min-h-[40px] text-xs font-semibold text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                {strings.login.backToLogin}
              </button>
            </div>
          </div>
        </div>
      ) : !currentUser ? (
        <LoginScreen
          strings={strings.login}
          appName={strings.appName}
          users={users}
          pairedCloudEmail={
            firebaseUser && !firebaseUser.isAnonymous && firebaseUser.emailVerified
              ? firebaseUser.email
              : null
          }
          onUnlinkCloud={handleUnlinkCloud}
          externalAuthError={
            privateAuthReason === 'suspended'
              ? strings.login.suspendedError
              : privateAuthReason === 'not-invited'
                ? strings.login.unauthorizedPrivateError
                : undefined
          }
          onClearExternalAuthError={() => setPrivateAuthReason(null)}
          onLogin={handleLogin}
        />
      ) : (
        <main className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-5">
          {/* Active Session Summary Cards (Session #, Date, Store, User) */}
          {activeSession && (
            <section
              aria-label={strings.header.activeClientLabel}
              className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200/80 dark:border-neutral-800 p-3 sm:p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F75D08]/12 border border-[#F75D08]/25 flex items-center justify-center shrink-0">
                    <Hash
                      className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {strings.header.sessionNumberLabel}
                    </div>
                    <div
                      dir="ltr"
                      className="text-base sm:text-lg font-bold font-mono tabular-nums text-neutral-950 dark:text-white truncate text-start"
                    >
                      #{activeSessionNumber}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200/80 dark:border-neutral-800 p-3 sm:p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F75D08]/12 border border-[#F75D08]/25 flex items-center justify-center shrink-0">
                    <Calendar
                      className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {strings.header.sessionDateLabel}
                    </div>
                    <div
                      dir="ltr"
                      className="text-sm sm:text-base font-bold font-mono tabular-nums text-neutral-950 dark:text-white truncate text-start"
                    >
                      {new Date(activeSession.createdAt).toLocaleDateString(
                        locale === 'ar' ? 'ar-JO' : 'en-US'
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200/80 dark:border-neutral-800 p-3 sm:p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F75D08]/12 border border-[#F75D08]/25 flex items-center justify-center shrink-0">
                    <Building2
                      className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {strings.header.sessionStoreLabel}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white truncate">
                      {activeSession.clientName}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-neutral-50 dark:bg-[#0A0A0A] border border-neutral-200/80 dark:border-neutral-800 p-3 sm:p-3.5 flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#F75D08]/12 border border-[#F75D08]/25 flex items-center justify-center shrink-0">
                    <UserCheck
                      className="w-5 h-5 text-[#C84600] dark:text-[#FE8F45]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {strings.header.sessionUserLabel}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-neutral-950 dark:text-white truncate">
                      {currentUser.name}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 px-0.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#C84600] dark:text-[#FE8F45]">
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {activeSession.requireExpiryDate
                      ? strings.header.expiryEnabledBadge
                      : strings.header.expiryDisabledBadge}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Tags className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                  <span>{formatCategoryLabel(activeSession.defaultCategory, categories, locale)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {activeSession.unknownItemMode === 'prompt-name' ? (
                    <Tag className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 text-[#C84600] dark:text-[#FE8F45] shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {activeSession.unknownItemMode === 'prompt-name'
                      ? strings.header.promptNameBadge
                      : strings.header.skipNameBadge}
                  </span>
                </span>
              </div>
            </section>
          )}

          {/* Role-Aware Navigation Tabs (Shown only for Owners — Counters go straight to Quick Count) */}
          {isOwner && (
            <div
              role="tablist"
              aria-label={strings.appName}
              className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-neutral-200/80 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'owner-dashboard'}
                onClick={() => setActiveTab('owner-dashboard')}
                className={`min-h-[48px] px-3 sm:px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-base font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
                  activeTab === 'owner-dashboard'
                    ? 'bg-white dark:bg-[#F75D08] text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 ${
                    activeTab === 'owner-dashboard'
                      ? 'text-[#C84600] dark:text-neutral-950'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{strings.tabs.ownerDashboard}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'quick-count'}
                onClick={() => setActiveTab('quick-count')}
                className={`min-h-[48px] px-3 sm:px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-base font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
                  activeTab === 'quick-count'
                    ? 'bg-white dark:bg-[#F75D08] text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <ScanBarcode
                  className={`w-5 h-5 shrink-0 ${
                    activeTab === 'quick-count'
                      ? 'text-[#C84600] dark:text-neutral-950'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{strings.tabs.quickCount}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'comparison'}
                onClick={() => setActiveTab('comparison')}
                className={`min-h-[48px] px-3 sm:px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-base font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F75D08] ${
                  activeTab === 'comparison'
                    ? 'bg-white dark:bg-[#F75D08] text-neutral-950 shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white'
                }`}
              >
                <FileSpreadsheet
                  className={`w-5 h-5 shrink-0 ${
                    activeTab === 'comparison'
                      ? 'text-[#C84600] dark:text-neutral-950'
                      : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{strings.tabs.comparison}</span>
              </button>
            </div>
          )}

          {/* Main Tab Content */}
          {isOwner && activeTab === 'owner-dashboard' ? (
            <OwnerDashboard
              strings={strings.ownerDashboard}
              locale={locale}
              users={users}
              currentOwner={currentUser}
              sessions={sessions}
              activeSession={activeSession}
              categories={categories}
              onCreateSession={handleCreateSession}
              onUpdateActiveSessionSettings={handleUpdateActiveSessionSettings}
              onOpenSession={handleOpenSession}
              onDeleteSession={handleDeleteSession}
              onFinishAndArchiveSession={handleFinishAndArchiveSession}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onOwnerUpdateItem={handleOwnerUpdateItem}
              onOwnerDeleteItem={handleDeleteItem}
              onApplyConsolidatedToActive={handleApplyConsolidatedToActive}
              catalog={catalog}
              onImportCatalogEntries={handleImportCatalogEntries}
              onUpdateCatalogEntryCategory={handleUpdateCatalogEntryCategory}
              onUpdateCatalogEntriesShelf={handleUpdateCatalogEntriesShelf}
              onAddCustomCategory={handleAddCustomCategory}
              onDeleteCustomCategory={handleDeleteCustomCategory}
              onClearImportedCatalog={handleClearImportedCatalog}
              onResetCatalog={handleResetCatalog}
              ownerInvites={ownerInvites}
              isFirebaseOwnerSignedIn={isCloudOwner}
              onOwnerInvitesChange={setOwnerInvites}
            />
          ) : !activeSession ? (
            <div className="bg-white dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 rounded-2xl p-10 text-center space-y-2">
              <h3 className="text-base sm:text-lg font-bold text-neutral-950 dark:text-white">
                {strings.counterNoSession.title}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
                {strings.counterNoSession.body}
              </p>
            </div>
          ) : isOwner && activeTab === 'comparison' ? (
            <ComparisonTab
              strings={strings.comparison}
              locale={locale}
              clientName={activeSession.clientName}
              isOwner={isOwner}
              countedItems={isolatedSessionItems}
              systemItems={activeSession.systemItems}
              systemFileName={activeSession.systemFileName}
              catalog={catalog}
              categories={categories}
              onUploadSystemItems={handleUploadSystemItems}
              onClearSystemItems={handleClearSystemItems}
            />
          ) : (
            <QuickCountTab
              key={`${activeSession.id}:${currentUser.id}`}
              strings={strings}
              locale={locale}
              sessionId={activeSession.id}
              clientName={activeSession.clientName}
              currentUserId={currentUser.id}
              currentUserName={currentUser.name}
              isOwner={isOwner}
              requireExpiryDate={activeSession.requireExpiryDate}
              unknownItemMode={activeSession.unknownItemMode}
              defaultCategory={activeSession.defaultCategory}
              categories={categories}
              items={isolatedSessionItems}
              catalog={catalog}
              duplicatePrompt={duplicatePrompt}
              duplicateCanEditManual={duplicateCanEditManual}
              onIncrementDuplicateBarcode={handleIncrementDuplicateBarcode}
              onSaveManualDuplicateQty={handleSaveManualDuplicateQty}
              onMergeDuplicateByName={handleMergeByName}
              onSaveSeparateDuplicateByName={handleSaveSeparateByName}
              onDismissDuplicatePrompt={() => setDuplicatePrompt(null)}
              onScanOrAdd={handleAttemptAddItem}
              onUpdateItemQty={handleUpdateItemQty}
              onUpdateItemName={handleUpdateItemName}
              onUpdateItemCategory={handleUpdateItemCategory}
              onUpdateItemShelf={handleUpdateItemShelf}
              onDeleteItem={handleDeleteItem}
              onClearAll={handleClearAll}
            />
          )}
        </main>
      )}
    </div>
  );
}
