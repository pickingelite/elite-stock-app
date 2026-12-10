import {
  AppUser,
  CatalogEntry,
  CategoryOption,
  CountedItem,
  StocktakeSession,
  SystemItem,
} from '../types/stocktaking';
import { toFirestoreDocId } from './firebase';

const SYNC_DB_NAME = 'elite_stocktaking_sync_db';
const SYNC_DB_VERSION = 1;
const SYNC_STORE_NAME = 'pending_ops';
const FALLBACK_OUTBOX_KEY = 'elite_stocktaking_sync_outbox_v1';

export type SyncOpType =
  | 'upsert_session'
  | 'delete_session'
  | 'upsert_system_stock'
  | 'upsert_item'
  | 'delete_item'
  | 'upsert_team_user'
  | 'delete_team_user'
  | 'upsert_category'
  | 'delete_category'
  | 'upsert_catalog_entry'
  | 'clear_imported_catalog';

export interface SerializedSessionMeta {
  id: string;
  clientName: string;
  requireExpiryDate: boolean;
  unknownItemMode: 'skip-name' | 'prompt-name';
  defaultCategory: string;
  status: 'active' | 'archived';
  finishedAtMs: number | null;
  expiresAtMs: number | null;
  createdByName: string;
  systemFileName: string;
  clientCreatedAt: number;
  clientUpdatedAt: number;
}

export type PendingSyncOp =
  | {
      opKey: string;
      type: 'upsert_session';
      sessionId: string;
      payload: SerializedSessionMeta;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'delete_session';
      sessionId: string;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'upsert_system_stock';
      sessionId: string;
      systemFileName: string;
      items: SystemItem[];
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'upsert_item';
      sessionId: string;
      itemId: string;
      itemDocId: string;
      payload: CountedItem;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'delete_item';
      sessionId: string;
      itemId: string;
      itemDocId: string;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'upsert_team_user';
      userId: string;
      payload: AppUser;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'delete_team_user';
      userId: string;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'upsert_category';
      categoryId: string;
      categoryDocId: string;
      payload: CategoryOption;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'delete_category';
      categoryId: string;
      categoryDocId: string;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'upsert_catalog_entry';
      catalogDocId: string;
      payload: CatalogEntry;
      updatedAt: number;
    }
  | {
      opKey: string;
      type: 'clear_imported_catalog';
      updatedAt: number;
    };

export function toSessionMeta(session: StocktakeSession): SerializedSessionMeta {
  return {
    id: session.id,
    clientName: session.clientName,
    requireExpiryDate: session.requireExpiryDate,
    unknownItemMode: session.unknownItemMode,
    defaultCategory: session.defaultCategory,
    status: session.status,
    finishedAtMs: session.finishedAt,
    expiresAtMs: session.expiresAt,
    createdByName: session.createdByName,
    systemFileName: session.systemFileName,
    clientCreatedAt: session.createdAt,
    clientUpdatedAt: session.updatedAt,
  };
}

export function makeSessionOp(session: StocktakeSession): PendingSyncOp {
  return {
    opKey: `sess:${session.id}`,
    type: 'upsert_session',
    sessionId: session.id,
    payload: toSessionMeta(session),
    updatedAt: Date.now(),
  };
}

export function makeDeleteSessionOp(sessionId: string): PendingSyncOp {
  return {
    opKey: `sess:${sessionId}`,
    type: 'delete_session',
    sessionId,
    updatedAt: Date.now(),
  };
}

export function makeSystemStockOp(
  sessionId: string,
  systemFileName: string,
  items: SystemItem[]
): PendingSyncOp {
  return {
    opKey: `sys:${sessionId}`,
    type: 'upsert_system_stock',
    sessionId,
    systemFileName,
    items,
    updatedAt: Date.now(),
  };
}

export function makeItemUpsertOp(sessionId: string, item: CountedItem): PendingSyncOp {
  return {
    opKey: `item:${sessionId}:${item.id}`,
    type: 'upsert_item',
    sessionId,
    itemId: item.id,
    itemDocId: toFirestoreDocId(item.id),
    payload: item,
    updatedAt: Date.now(),
  };
}

export function makeItemDeleteOp(sessionId: string, itemId: string): PendingSyncOp {
  return {
    opKey: `item:${sessionId}:${itemId}`,
    type: 'delete_item',
    sessionId,
    itemId,
    itemDocId: toFirestoreDocId(itemId),
    updatedAt: Date.now(),
  };
}

export function makeTeamUserUpsertOp(user: AppUser): PendingSyncOp {
  return {
    opKey: `user:${user.id}`,
    type: 'upsert_team_user',
    userId: user.id,
    payload: user,
    updatedAt: Date.now(),
  };
}

export function makeTeamUserDeleteOp(userId: string): PendingSyncOp {
  return {
    opKey: `user:${userId}`,
    type: 'delete_team_user',
    userId,
    updatedAt: Date.now(),
  };
}

export function makeCategoryUpsertOp(category: CategoryOption): PendingSyncOp {
  return {
    opKey: `cat:${category.id}`,
    type: 'upsert_category',
    categoryId: category.id,
    categoryDocId: toFirestoreDocId(category.id),
    payload: category,
    updatedAt: Date.now(),
  };
}

export function makeCategoryDeleteOp(categoryId: string): PendingSyncOp {
  return {
    opKey: `cat:${categoryId}`,
    type: 'delete_category',
    categoryId,
    categoryDocId: toFirestoreDocId(categoryId),
    updatedAt: Date.now(),
  };
}

export function makeCatalogUpsertOp(entry: CatalogEntry): PendingSyncOp {
  return {
    opKey: `catalog:${entry.barcode}`,
    type: 'upsert_catalog_entry',
    catalogDocId: toFirestoreDocId(entry.barcode),
    payload: {
      ...entry,
      source: entry.source === 'imported' ? 'imported' : 'learned',
    },
    updatedAt: Date.now(),
  };
}

export function makeClearImportedCatalogOp(): PendingSyncOp {
  return {
    opKey: 'catalog_clear_imported',
    type: 'clear_imported_catalog',
    updatedAt: Date.now(),
  };
}

function openSyncDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(SYNC_DB_NAME, SYNC_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SYNC_STORE_NAME)) {
        db.createObjectStore(SYNC_STORE_NAME, { keyPath: 'opKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open sync IndexedDB'));
  });
}

function readFallbackOutbox(): PendingSyncOp[] {
  try {
    const raw = localStorage.getItem(FALLBACK_OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingSyncOp[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackOutbox(ops: PendingSyncOp[]): void {
  try {
    localStorage.setItem(FALLBACK_OUTBOX_KEY, JSON.stringify(ops));
  } catch {
    // Ignore storage quota restrictions
  }
}

export async function enqueueSyncOps(ops: PendingSyncOp[]): Promise<void> {
  if (ops.length === 0) return;

  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
      const store = tx.objectStore(SYNC_STORE_NAME);
      for (let i = 0; i < ops.length; i += 1) {
        store.put(ops[i]);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const map = new Map<string, PendingSyncOp>(
      readFallbackOutbox().map((op) => [op.opKey, op])
    );
    for (const op of ops) {
      map.set(op.opKey, op);
    }
    writeFallbackOutbox(Array.from(map.values()));
  }
}

export async function enqueueSyncOp(op: PendingSyncOp): Promise<void> {
  return enqueueSyncOps([op]);
}

export async function listPendingSyncOps(): Promise<PendingSyncOp[]> {
  try {
    const db = await openSyncDb();
    const ops = await new Promise<PendingSyncOp[]>((resolve, reject) => {
      const tx = db.transaction(SYNC_STORE_NAME, 'readonly');
      const store = tx.objectStore(SYNC_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as PendingSyncOp[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return ops.sort((a, b) => a.updatedAt - b.updatedAt);
  } catch {
    return readFallbackOutbox().sort((a, b) => a.updatedAt - b.updatedAt);
  }
}

export async function removePendingSyncOps(opKeys: string[]): Promise<void> {
  if (opKeys.length === 0) return;

  try {
    const db = await openSyncDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
      const store = tx.objectStore(SYNC_STORE_NAME);
      for (const key of opKeys) {
        store.delete(key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    const keySet = new Set(opKeys);
    writeFallbackOutbox(readFallbackOutbox().filter((op) => !keySet.has(op.opKey)));
  }
}

export async function getPendingSyncCount(): Promise<number> {
  const ops = await listPendingSyncOps();
  return ops.length;
}
