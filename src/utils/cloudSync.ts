import {
  Unsubscribe,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AppUser,
  CatalogEntry,
  CategoryOption,
  CountedItem,
  StocktakeSession,
  SystemItem,
  UnknownItemMode,
} from '../types/stocktaking';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  toFirestoreDocId,
} from './firebase';
import {
  PendingSyncOp,
  SerializedSessionMeta,
  listPendingSyncOps,
  removePendingSyncOps,
} from './syncOutbox';

export type CloudSyncState =
  | 'synced'
  | 'syncing'
  | 'pending'
  | 'offline'
  | 'local-only'
  | 'error';

export interface CloudCatalogUpdate {
  entries: CatalogEntry[];
  hasPendingWrites: boolean;
}

function sanitizeBreakdown(raw: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  const entries = Object.entries(raw);
  for (let i = 0; i < entries.length && i < 50; i += 1) {
    const [k, v] = entries[i];
    const cleanKey = k.trim().slice(0, 80);
    if (cleanKey && typeof v === 'number' && Number.isFinite(v)) {
      out[cleanKey] = Math.max(0, v);
    }
  }
  return out;
}

function isNetworkOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return true;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  );
}

async function applySingleOp(
  op: PendingSyncOp,
  uid: string
): Promise<'done' | 'retry'> {
  try {
    switch (op.type) {
      case 'upsert_session': {
        const ref = doc(db, 'sessions', op.sessionId);
        const snap = await getDoc(ref);
        const p = op.payload;
        if (snap.exists()) {
          await updateDoc(ref, {
            clientName: p.clientName.slice(0, 140),
            requireExpiryDate: Boolean(p.requireExpiryDate),
            unknownItemMode: p.unknownItemMode,
            defaultCategory: p.defaultCategory.slice(0, 80) || 'other',
            status: p.status,
            finishedAtMs: p.finishedAtMs,
            expiresAtMs: p.expiresAtMs,
            systemFileName: (p.systemFileName || '').slice(0, 200),
            clientUpdatedAt: p.clientUpdatedAt,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: op.sessionId,
            clientName: p.clientName.slice(0, 140),
            requireExpiryDate: Boolean(p.requireExpiryDate),
            unknownItemMode: p.unknownItemMode,
            defaultCategory: p.defaultCategory.slice(0, 80) || 'other',
            status: p.status,
            finishedAtMs: p.finishedAtMs,
            expiresAtMs: p.expiresAtMs,
            ownerId: uid,
            createdByName: (p.createdByName || 'Owner').slice(0, 100),
            systemFileName: (p.systemFileName || '').slice(0, 200),
            clientCreatedAt: p.clientCreatedAt,
            clientUpdatedAt: p.clientUpdatedAt,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return 'done';
      }

      case 'delete_session': {
        const ref = doc(db, 'sessions', op.sessionId);
        await deleteDoc(ref);
        return 'done';
      }

      case 'upsert_system_stock': {
        const ref = doc(db, 'sessions', op.sessionId, 'system', 'stock');
        const itemsJson = JSON.stringify(op.items).slice(0, 795000);
        await setDoc(ref, {
          sessionId: op.sessionId,
          systemFileName: (op.systemFileName || '').slice(0, 200),
          itemsJson,
          updatedByUid: uid,
          updatedAt: serverTimestamp(),
        });
        return 'done';
      }

      case 'upsert_item': {
        const ref = doc(db, 'sessions', op.sessionId, 'items', op.itemDocId);
        const snap = await getDoc(ref);
        const item = op.payload;
        const cleanShelf = typeof item.shelf === 'string' ? item.shelf.trim().slice(0, 80) : '';
        const baseFields = {
          name: (item.name || '').slice(0, 200),
          category: (item.category || 'other').slice(0, 80),
          ...(item.batchNumber ? { batchNumber: item.batchNumber.slice(0, 80) } : {}),
          quantity: Math.max(1, Math.min(1000000, Math.round(item.quantity))),
          countedById: (item.countedById || uid).slice(0, 128),
          countedByName: (item.countedByName || 'User').slice(0, 100),
          deviceUid: uid,
          userBreakdown: sanitizeBreakdown(item.userBreakdown),
          clientUpdatedAt: item.updatedAt,
          updatedAt: serverTimestamp(),
        };

        if (snap.exists()) {
          await updateDoc(ref, {
            ...baseFields,
            shelf: cleanShelf ? cleanShelf : deleteField(),
            expiryDate: (item.expiryDate || '').slice(0, 20),
          });
        } else {
          await setDoc(ref, {
            id: item.id.slice(0, 180),
            sessionId: op.sessionId,
            barcode: item.barcode.slice(0, 128),
            expiryDate: (item.expiryDate || '').slice(0, 20),
            ...(cleanShelf ? { shelf: cleanShelf } : {}),
            ...baseFields,
            createdAt: serverTimestamp(),
          });
        }
        return 'done';
      }

      case 'delete_item': {
        const ref = doc(db, 'sessions', op.sessionId, 'items', op.itemDocId);
        await deleteDoc(ref);
        return 'done';
      }

      case 'upsert_team_user': {
        const userId = toFirestoreDocId(op.userId);
        const ref = doc(db, 'teamAccounts', userId);
        const snap = await getDoc(ref);
        const u = op.payload;
        if (snap.exists()) {
          await updateDoc(ref, {
            name: u.name.slice(0, 100),
            role: u.role,
            pin: u.pin.slice(0, 64),
            isActive: Boolean(u.isActive),
            clientUpdatedAt: op.updatedAt,
            updatedByUid: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: userId,
            name: u.name.slice(0, 100),
            role: u.role,
            pin: u.pin.slice(0, 64),
            isActive: Boolean(u.isActive),
            clientCreatedAt: u.createdAt || op.updatedAt,
            clientUpdatedAt: op.updatedAt,
            updatedByUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return 'done';
      }

      case 'delete_team_user': {
        const userId = toFirestoreDocId(op.userId);
        await deleteDoc(doc(db, 'teamAccounts', userId));
        return 'done';
      }

      case 'upsert_category': {
        const ref = doc(db, 'categories', op.categoryDocId);
        const snap = await getDoc(ref);
        const c = op.payload;
        if (snap.exists()) {
          await updateDoc(ref, {
            nameAr: c.nameAr.slice(0, 100),
            nameEn: (c.nameEn || c.nameAr).slice(0, 100),
            isBuiltin: Boolean(c.isBuiltin),
            updatedByUid: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: c.id.slice(0, 128),
            nameAr: c.nameAr.slice(0, 100),
            nameEn: (c.nameEn || c.nameAr).slice(0, 100),
            isBuiltin: Boolean(c.isBuiltin),
            updatedByUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return 'done';
      }

      case 'delete_category': {
        await deleteDoc(doc(db, 'categories', op.categoryDocId));
        return 'done';
      }

      case 'clear_imported_catalog': {
        const q = query(
          collection(db, 'catalogItems'),
          where('source', '==', 'imported'),
          limit(500)
        );
        const snap = await getDocs(q);
        for (let start = 0; start < snap.docs.length; start += 400) {
          const batch = writeBatch(db);
          const slice = snap.docs.slice(start, start + 400);
          for (const d of slice) {
            batch.delete(d.ref);
          }
          await batch.commit();
        }
        return 'done';
      }

      case 'upsert_catalog_entry': {
        const ref = doc(db, 'catalogItems', op.catalogDocId);
        const e = op.payload;
        const nameAr = (e.nameAr || '').trim().slice(0, 200);
        const nameEn = (e.nameEn || '').trim().slice(0, 200);
        const shelf = typeof e.shelf === 'string' ? e.shelf.trim().slice(0, 80) : '';
        if (!nameAr && !nameEn) return 'done';
        await setDoc(ref, {
          barcode: e.barcode.slice(0, 128),
          ...(e.gtin14 ? { gtin14: e.gtin14.slice(0, 32) } : {}),
          nameAr,
          nameEn,
          ...(e.category ? { category: e.category.slice(0, 80) } : {}),
          ...(shelf ? { shelf } : {}),
          source: e.source === 'imported' ? 'imported' : 'learned',
          updatedByUid: uid,
          clientUpdatedAt: op.updatedAt,
          updatedAt: serverTimestamp(),
        });
        return 'done';
      }
    }
  } catch (err) {
    if (isNetworkOfflineError(err)) {
      return 'retry';
    }
    try {
      handleFirestoreError(err, OperationType.WRITE, op.opKey);
    } catch {
      return 'retry';
    }
  }
}

let activeFlushPromise: Promise<{ remainingCount: number; hadError: boolean }> | null =
  null;

export async function flushPendingSyncOps(
  isOwnerRole: boolean
): Promise<{ remainingCount: number; hadError: boolean }> {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    const ops = await listPendingSyncOps();
    return { remainingCount: ops.length, hadError: false };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const ops = await listPendingSyncOps();
    return { remainingCount: ops.length, hadError: false };
  }

  if (activeFlushPromise) {
    return activeFlushPromise;
  }

  activeFlushPromise = (async () => {
    const uid = fbUser.uid;
    const allOps = await listPendingSyncOps();
    if (allOps.length === 0) {
      return { remainingCount: 0, hadError: false };
    }

    const ownerOnlyTypes = new Set([
      'upsert_session',
      'delete_session',
      'upsert_system_stock',
      'delete_item',
      'upsert_team_user',
      'delete_team_user',
      'upsert_category',
      'delete_category',
      'clear_imported_catalog',
    ]);

    const eligibleOps = allOps.filter((op) => {
      if (isOwnerRole) return true;
      if (ownerOnlyTypes.has(op.type)) return false;
      if (op.type === 'upsert_catalog_entry' && op.payload.source === 'imported') {
        return false;
      }
      return true;
    });

    const completedKeys: string[] = [];
    let hadError = false;

    const phase1 = eligibleOps.filter(
      (op) =>
        op.type === 'upsert_session' ||
        op.type === 'upsert_team_user' ||
        op.type === 'upsert_category'
    );
    const catalogOps = eligibleOps.filter(
      (op): op is Extract<PendingSyncOp, { type: 'upsert_catalog_entry' }> =>
        op.type === 'upsert_catalog_entry'
    );
    const phase3 = eligibleOps.filter(
      (op) =>
        op.type === 'upsert_item' ||
        op.type === 'delete_item' ||
        op.type === 'upsert_system_stock' ||
        op.type === 'clear_imported_catalog'
    );
    const phase4 = eligibleOps.filter(
      (op) =>
        op.type === 'delete_team_user' ||
        op.type === 'delete_category' ||
        op.type === 'delete_session'
    );

    // Phase 1: Parent sessions, team roster & categories
    for (const op of phase1) {
      const res = await applySingleOp(op, uid);
      if (res === 'done') {
        completedKeys.push(op.opKey);
      } else {
        hadError = true;
      }
    }

    // Phase 2: Batched catalog entries (fast bulk sync)
    for (let start = 0; start < catalogOps.length; start += 350) {
      const slice = catalogOps.slice(start, start + 350);
      try {
        const batch = writeBatch(db);
        const batchKeys: string[] = [];
        for (const op of slice) {
          const e = op.payload;
          const nameAr = (e.nameAr || '').trim().slice(0, 200);
          const nameEn = (e.nameEn || '').trim().slice(0, 200);
          const shelf = typeof e.shelf === 'string' ? e.shelf.trim().slice(0, 80) : '';
          if (!nameAr && !nameEn) {
            completedKeys.push(op.opKey);
            continue;
          }
          batch.set(doc(db, 'catalogItems', op.catalogDocId), {
            barcode: e.barcode.slice(0, 128),
            ...(e.gtin14 ? { gtin14: e.gtin14.slice(0, 32) } : {}),
            nameAr,
            nameEn,
            ...(e.category ? { category: e.category.slice(0, 80) } : {}),
            ...(shelf ? { shelf } : {}),
            source: e.source === 'imported' ? 'imported' : 'learned',
            updatedByUid: uid,
            clientUpdatedAt: op.updatedAt,
            updatedAt: serverTimestamp(),
          });
          batchKeys.push(op.opKey);
        }
        if (batchKeys.length > 0) {
          await batch.commit();
          await removePendingSyncOps(batchKeys);
        }
      } catch (err) {
        hadError = true;
        if (!isNetworkOfflineError(err)) {
          try {
            handleFirestoreError(err, OperationType.WRITE, 'catalogItems/batch');
          } catch {
            // Structured error emitted
          }
        }
        break;
      }
    }

    // Phase 3: Counted items & system comparison datasets
    for (const op of phase3) {
      const res = await applySingleOp(op, uid);
      if (res === 'done') {
        completedKeys.push(op.opKey);
      } else {
        hadError = true;
      }
    }

    // Phase 4: Deletes
    for (const op of phase4) {
      const res = await applySingleOp(op, uid);
      if (res === 'done') {
        completedKeys.push(op.opKey);
      } else {
        hadError = true;
      }
    }

    if (completedKeys.length > 0) {
      await removePendingSyncOps(completedKeys);
    }

    const remaining = await listPendingSyncOps();
    return { remainingCount: remaining.length, hadError };
  })().finally(() => {
    activeFlushPromise = null;
  });

  return activeFlushPromise;
}

export interface WorkspaceSubscriptionsCallbacks {
  onTeamUsers: (users: AppUser[], hasPendingWrites: boolean) => void;
  onCategories: (customCategories: CategoryOption[], hasPendingWrites: boolean) => void;
  onSessions: (sessions: SerializedSessionMeta[], hasPendingWrites: boolean) => void;
  onCatalogItems: (entries: CatalogEntry[], hasPendingWrites: boolean) => void;
  onError?: (err: unknown) => void;
}

export function subscribeToWorkspaceCollections(
  isOwnerRole: boolean,
  callbacks: WorkspaceSubscriptionsCallbacks
): () => void {
  const unsubscribers: Unsubscribe[] = [];

  // 1. Team Accounts (User 1, User 2, PINs, status)
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'teamAccounts'), limit(100)),
      { includeMetadataChanges: true },
      (snapshot) => {
        const list: AppUser[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            name: String(data.name ?? 'User'),
            role: data.role === 'owner' ? 'owner' : 'counter',
            pin: String(data.pin ?? ''),
            isActive: data.isActive !== false,
            createdAt:
              typeof data.clientCreatedAt === 'number' ? data.clientCreatedAt : Date.now(),
          };
        });
        callbacks.onTeamUsers(list, snapshot.metadata.hasPendingWrites);
      },
      (error) => {
        callbacks.onError?.(error);
        try {
          handleFirestoreError(error, OperationType.LIST, 'teamAccounts');
        } catch {
          // Structured error logged
        }
      }
    )
  );

  // 2. Custom Categories
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'categories'), limit(100)),
      { includeMetadataChanges: true },
      (snapshot) => {
        const list: CategoryOption[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            nameAr: String(data.nameAr ?? ''),
            nameEn: String(data.nameEn ?? data.nameAr ?? ''),
            isBuiltin: Boolean(data.isBuiltin),
          };
        });
        callbacks.onCategories(list, snapshot.metadata.hasPendingWrites);
      },
      (error) => {
        callbacks.onError?.(error);
        try {
          handleFirestoreError(error, OperationType.LIST, 'categories');
        } catch {
          // Structured error logged
        }
      }
    )
  );

  // 3. Sessions (Match status predicates allowed by security rules for request.auth != null)
  const sessionsQuery = isOwnerRole
    ? query(
        collection(db, 'sessions'),
        where('status', 'in', ['active', 'archived']),
        limit(50)
      )
    : query(
        collection(db, 'sessions'),
        where('status', '==', 'active'),
        limit(20)
      );

  unsubscribers.push(
    onSnapshot(
      sessionsQuery,
      { includeMetadataChanges: true },
      (snapshot) => {
        const list: SerializedSessionMeta[] = snapshot.docs.map((d) => {
          const data = d.data();
          const unknownMode: UnknownItemMode =
            data.unknownItemMode === 'prompt-name' ? 'prompt-name' : 'skip-name';
          return {
            id: String(data.id ?? d.id),
            clientName: String(data.clientName ?? ''),
            requireExpiryDate: Boolean(data.requireExpiryDate),
            unknownItemMode: unknownMode,
            defaultCategory: String(data.defaultCategory ?? 'medications'),
            status: data.status === 'archived' ? 'archived' : 'active',
            finishedAtMs:
              typeof data.finishedAtMs === 'number' ? data.finishedAtMs : null,
            expiresAtMs: typeof data.expiresAtMs === 'number' ? data.expiresAtMs : null,
            createdByName: String(data.createdByName ?? 'Owner'),
            systemFileName: String(data.systemFileName ?? ''),
            clientCreatedAt:
              typeof data.clientCreatedAt === 'number' ? data.clientCreatedAt : Date.now(),
            clientUpdatedAt:
              typeof data.clientUpdatedAt === 'number' ? data.clientUpdatedAt : Date.now(),
          };
        });
        callbacks.onSessions(list, snapshot.metadata.hasPendingWrites);
      },
      (error) => {
        callbacks.onError?.(error);
        try {
          handleFirestoreError(error, OperationType.LIST, 'sessions');
        } catch {
          // Structured error logged
        }
      }
    )
  );

  // 4. Shared Catalog (Imported & Learned SKUs)
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'catalogItems'), limit(2000)),
      { includeMetadataChanges: true },
      (snapshot) => {
        const entries: CatalogEntry[] = [];
        for (const d of snapshot.docs) {
          const data = d.data();
          const barcode = String(data.barcode ?? '').trim();
          const nameAr = String(data.nameAr ?? '').trim();
          const nameEn = String(data.nameEn ?? '').trim();
          if (!barcode || (!nameAr && !nameEn)) continue;
          const shelf =
            typeof data.shelf === 'string' && data.shelf.trim()
              ? data.shelf.trim().slice(0, 80)
              : undefined;
          entries.push({
            barcode,
            gtin14: typeof data.gtin14 === 'string' ? data.gtin14 : undefined,
            nameAr,
            nameEn,
            category: typeof data.category === 'string' ? data.category : undefined,
            ...(shelf ? { shelf } : {}),
            source: data.source === 'imported' ? 'imported' : 'learned',
          });
        }
        callbacks.onCatalogItems(entries, snapshot.metadata.hasPendingWrites);
      },
      (error) => {
        callbacks.onError?.(error);
        try {
          handleFirestoreError(error, OperationType.LIST, 'catalogItems');
        } catch {
          // Structured error logged
        }
      }
    )
  );

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}

export function subscribeToSessionDetails(
  sessionId: string,
  callbacks: {
    onItems: (items: CountedItem[], hasPendingWrites: boolean) => void;
    onSystemStock: (
      systemItems: SystemItem[],
      systemFileName: string,
      hasPendingWrites: boolean
    ) => void;
    onError?: (err: unknown) => void;
  }
): () => void {
  const unsubItems = onSnapshot(
    query(collection(db, 'sessions', sessionId, 'items'), limit(1500)),
    { includeMetadataChanges: true },
    (snapshot) => {
      const items: CountedItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rawBreakdown =
          data.userBreakdown && typeof data.userBreakdown === 'object'
            ? (data.userBreakdown as Record<string, unknown>)
            : {};
        const userBreakdown: Record<string, number> = {};
        for (const [k, v] of Object.entries(rawBreakdown)) {
          if (typeof v === 'number' && Number.isFinite(v)) {
            userBreakdown[k] = v;
          }
        }
        const batchNumber =
          typeof data.batchNumber === 'string' && data.batchNumber.trim()
            ? data.batchNumber.trim()
            : undefined;
        const shelf =
          typeof data.shelf === 'string' && data.shelf.trim()
            ? data.shelf.trim().slice(0, 80)
            : undefined;
        return {
          id: String(data.id ?? d.id),
          barcode: String(data.barcode ?? ''),
          name: String(data.name ?? ''),
          category: String(data.category ?? 'other'),
          ...(shelf ? { shelf } : {}),
          expiryDate: String(data.expiryDate ?? ''),
          ...(batchNumber ? { batchNumber } : {}),
          quantity: typeof data.quantity === 'number' ? Math.max(1, data.quantity) : 1,
          updatedAt:
            typeof data.clientUpdatedAt === 'number' ? data.clientUpdatedAt : Date.now(),
          countedById: String(data.countedById ?? ''),
          countedByName: String(data.countedByName ?? 'User'),
          userBreakdown,
        };
      });
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      callbacks.onItems(items, snapshot.metadata.hasPendingWrites);
    },
    (error) => {
      callbacks.onError?.(error);
      try {
        handleFirestoreError(error, OperationType.LIST, `sessions/${sessionId}/items`);
      } catch {
        // Structured error logged
      }
    }
  );

  const unsubSystem = onSnapshot(
    doc(db, 'sessions', sessionId, 'system', 'stock'),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      let parsed: SystemItem[] = [];
      try {
        const raw = JSON.parse(String(data.itemsJson ?? '[]'));
        if (Array.isArray(raw)) {
          parsed = raw.filter(
            (x): x is SystemItem =>
              typeof x === 'object' &&
              x !== null &&
              typeof x.barcode === 'string' &&
              typeof x.systemQty === 'number'
          );
        }
      } catch {
        parsed = [];
      }
      callbacks.onSystemStock(
        parsed,
        String(data.systemFileName ?? ''),
        snapshot.metadata.hasPendingWrites
      );
    },
    (error) => {
      callbacks.onError?.(error);
      try {
        handleFirestoreError(error, OperationType.GET, `sessions/${sessionId}/system/stock`);
      } catch {
        // Structured error logged
      }
    }
  );

  return () => {
    unsubItems();
    unsubSystem();
  };
}

export async function pushInitialWorkspaceIfNeeded(
  localSessions: StocktakeSession[],
  localUsers: AppUser[],
  localCategories: CategoryOption[]
): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser) return false;

  const existingSess = await getDocs(
    query(
      collection(db, 'sessions'),
      where('status', 'in', ['active', 'archived']),
      limit(1)
    )
  );
  if (!existingSess.empty) return false;

  // Cloud workspace has no sessions yet — seed local sessions, users & custom categories
  const ops: PendingSyncOp[] = [];
  const now = Date.now();

  for (const u of localUsers) {
    ops.push({
      opKey: `user:${u.id}`,
      type: 'upsert_team_user',
      userId: u.id,
      payload: u,
      updatedAt: now,
    });
  }

  for (const c of localCategories) {
    if (!c.isBuiltin) {
      ops.push({
        opKey: `cat:${c.id}`,
        type: 'upsert_category',
        categoryId: c.id,
        categoryDocId: toFirestoreDocId(c.id),
        payload: c,
        updatedAt: now,
      });
    }
  }

  for (const s of localSessions) {
    ops.push({
      opKey: `sess:${s.id}`,
      type: 'upsert_session',
      sessionId: s.id,
      payload: {
        id: s.id,
        clientName: s.clientName,
        requireExpiryDate: s.requireExpiryDate,
        unknownItemMode: s.unknownItemMode,
        defaultCategory: s.defaultCategory,
        status: s.status,
        finishedAtMs: s.finishedAt,
        expiresAtMs: s.expiresAt,
        createdByName: s.createdByName,
        systemFileName: s.systemFileName,
        clientCreatedAt: s.createdAt,
        clientUpdatedAt: s.updatedAt,
      },
      updatedAt: now,
    });
    if (s.systemItems.length > 0) {
      ops.push({
        opKey: `sys:${s.id}`,
        type: 'upsert_system_stock',
        sessionId: s.id,
        systemFileName: s.systemFileName,
        items: s.systemItems,
        updatedAt: now,
      });
    }
    for (const item of s.items) {
      ops.push({
        opKey: `item:${s.id}:${item.id}`,
        type: 'upsert_item',
        sessionId: s.id,
        itemId: item.id,
        itemDocId: toFirestoreDocId(item.id),
        payload: item,
        updatedAt: now,
      });
    }
  }

  if (ops.length === 0) return false;

  const { enqueueSyncOps } = await import('./syncOutbox');
  await enqueueSyncOps(ops);
  return true;
}
