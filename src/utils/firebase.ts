import { deleteApp, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { UserRole } from '../types/stocktaking';

const app = initializeApp(firebaseConfig);

function createPersistentFirestore() {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createPersistentFirestore();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const BOOTSTRAPPED_OWNER_EMAIL = 'pickingelite@gmail.com';
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const LOCAL_OWNER_INVITES_KEY = 'elite_stocktaking_owner_invites_v1';

/**
 * Converts arbitrary IDs (barcodes with `::`, Arabic category IDs, etc.)
 * into Firestore document IDs matching `^[a-zA-Z0-9_-]{1,128}$`.
 */
export function toFirestoreDocId(raw: string): string {
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(trimmed)) {
    return trimmed;
  }
  let hash = 2166136261;
  for (let i = 0; i < trimmed.length; i += 1) {
    hash ^= trimmed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = `_h${(hash >>> 0).toString(36)}`;
  const ascii = trimmed
    .replace(/::/g, '__')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 128 - suffix.length);
  return `${ascii || 'doc'}${suffix}`;
}

export interface OwnerInviteRecord {
  inviteId: string;
  email: string;
  displayName: string;
  isActive: boolean;
  addedByUid: string;
  createdAt?: number;
  syncedToCloud?: boolean;
}

export class UnauthorizedPrivateAccessError extends Error {
  reason: 'not-invited' | 'suspended';
  email: string;

  constructor(reason: 'not-invited' | 'suspended', email: string) {
    super(
      reason === 'suspended'
        ? `Account suspended: ${email}`
        : `Unauthorized private access: ${email}`
    );
    this.name = 'UnauthorizedPrivateAccessError';
    this.reason = reason;
    this.email = email;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function emailToInviteId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 128);
}

export function loadLocalOwnerInvites(): OwnerInviteRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_OWNER_INVITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is OwnerInviteRecord =>
        Boolean(item) &&
        typeof item.inviteId === 'string' &&
        typeof item.email === 'string' &&
        typeof item.displayName === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalOwnerInvites(invites: OwnerInviteRecord[]): void {
  try {
    localStorage.setItem(LOCAL_OWNER_INVITES_KEY, JSON.stringify(invites));
  } catch {
    // Ignore storage errors
  }
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function resetPasswordByEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationForUser(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutFirebase(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

let pendingAnonymousAuthPromise: Promise<User | null> | null = null;

export async function ensureAnonymousFirebaseAuth(): Promise<User | null> {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }
  if (pendingAnonymousAuthPromise) {
    return pendingAnonymousAuthPromise;
  }
  pendingAnonymousAuthPromise = signInAnonymously(auth)
    .then((cred) => cred.user)
    .catch((err) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code !== 'auth/operation-not-allowed' &&
        code !== 'auth/admin-restricted-operation'
      ) {
        console.warn('Anonymous Firebase auth deferred:', code || err);
      }
      return null;
    })
    .finally(() => {
      pendingAnonymousAuthPromise = null;
    });

  return pendingAnonymousAuthPromise;
}

export async function syncFirebaseUserProfile(
  user: User
): Promise<{ role: UserRole; isActive: boolean; displayName: string }> {
  if (user.isAnonymous) {
    return {
      role: 'counter',
      isActive: true,
      displayName: 'Device',
    };
  }

  const emailLower = (user.email ?? '').trim().toLowerCase();
  const isBootstrappedOwner =
    user.emailVerified && emailLower === BOOTSTRAPPED_OWNER_EMAIL;
  const fallbackName =
    user.displayName?.trim() ||
    (emailLower ? emailLower.split('@')[0] : 'User');

  if (!user.emailVerified) {
    return {
      role: isBootstrappedOwner ? 'owner' : 'counter',
      isActive: true,
      displayName: fallbackName,
    };
  }

  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const inviteId = emailLower ? emailToInviteId(emailLower) : '';

  let invitedDisplayName = '';
  let hasActiveInvite = false;
  let hasInactiveInvite = false;

  if (inviteId && !isBootstrappedOwner) {
    try {
      const inviteSnap = await getDoc(doc(db, 'ownerInvites', inviteId));
      if (inviteSnap.exists()) {
        const inviteData = inviteSnap.data();
        if (inviteData.email === emailLower) {
          if (inviteData.isActive === true) {
            hasActiveInvite = true;
            if (typeof inviteData.displayName === 'string') {
              invitedDisplayName = inviteData.displayName.trim();
            }
          } else {
            hasInactiveInvite = true;
          }
        }
      }
    } catch {
      // If lookup fails due to absence or rules, treat as not invited
    }
  }

  let existingSnapExists = false;
  let existingData: Record<string, unknown> | null = null;

  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      existingSnapExists = true;
      existingData = snap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  // Enforce private access: no public self-creation without bootstrapped owner or active invite
  if (!isBootstrappedOwner && !existingSnapExists && !hasActiveInvite) {
    await signOutFirebase();
    throw new UnauthorizedPrivateAccessError('not-invited', emailLower);
  }

  if (
    !isBootstrappedOwner &&
    ((existingData && existingData.isActive === false) || hasInactiveInvite)
  ) {
    await signOutFirebase();
    throw new UnauthorizedPrivateAccessError('suspended', emailLower);
  }

  const role: UserRole = isBootstrappedOwner
    ? 'owner'
    : hasActiveInvite
      ? 'owner'
      : existingData?.role === 'owner'
        ? 'owner'
        : 'counter';

  const isActive = true;
  const displayName =
    (typeof existingData?.displayName === 'string' && existingData.displayName.trim()) ||
    invitedDisplayName ||
    fallbackName;

  try {
    if (existingSnapExists && existingData) {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          displayName,
          role,
          isActive,
          createdAt: existingData.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    } else {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        displayName,
        role,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  if (user.email) {
    try {
      await setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
        uid: user.uid,
        email: user.email,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }

  // Sync any locally queued owner invites if signed in as Owner
  if (role === 'owner') {
    const localInvites = loadLocalOwnerInvites();
    const unsynced = localInvites.filter((i) => !i.syncedToCloud);
    if (unsynced.length > 0) {
      for (const item of unsynced) {
        try {
          await setDoc(doc(db, 'ownerInvites', item.inviteId), {
            inviteId: item.inviteId,
            email: item.email,
            displayName: item.displayName,
            isActive: item.isActive,
            addedByUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          item.syncedToCloud = true;
          item.addedByUid = user.uid;
        } catch {
          // Keep unsynced flag if write fails
        }
      }
      saveLocalOwnerInvites(localInvites);
    }
  }

  return { role, isActive, displayName };
}

export async function listOwnerInvites(): Promise<OwnerInviteRecord[]> {
  const local = loadLocalOwnerInvites();
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return local;
  }

  const path = 'ownerInvites';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const cloudList: OwnerInviteRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        inviteId: String(data.inviteId ?? d.id),
        email: String(data.email ?? '').toLowerCase(),
        displayName: String(data.displayName ?? ''),
        isActive: data.isActive !== false,
        addedByUid: String(data.addedByUid ?? ''),
        syncedToCloud: true,
      };
    });

    // Merge any unsynced local invites
    const mergedMap = new Map<string, OwnerInviteRecord>(
      cloudList.map((item) => [item.inviteId, item])
    );
    for (const item of local) {
      if (!mergedMap.has(item.inviteId)) {
        mergedMap.set(item.inviteId, item);
      }
    }
    const merged = Array.from(mergedMap.values());
    saveLocalOwnerInvites(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface AddCoOwnerEmailResult {
  invite: OwnerInviteRecord;
  syncedToCloud: boolean;
  authAccountStatus: 'none' | 'created-and-verified-sent' | 'already-exists' | 'provider-disabled';
}

export async function addCoOwnerEmail(params: {
  email: string;
  displayName?: string;
  initialPassword?: string;
}): Promise<AddCoOwnerEmailResult> {
  const emailLower = params.email.trim().toLowerCase();
  const displayName =
    params.displayName?.trim() || emailLower.split('@')[0] || 'Owner';
  const inviteId = emailToInviteId(emailLower);
  const currentFbUser = auth.currentUser;
  const addedByUid = currentFbUser?.uid ?? 'local_owner';

  let syncedToCloud = false;

  if (currentFbUser && currentFbUser.emailVerified) {
    const path = `ownerInvites/${inviteId}`;
    try {
      const existingSnap = await getDoc(doc(db, 'ownerInvites', inviteId));
      if (existingSnap.exists()) {
        await updateDoc(doc(db, 'ownerInvites', inviteId), {
          displayName,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'ownerInvites', inviteId), {
          inviteId,
          email: emailLower,
          displayName,
          isActive: true,
          addedByUid: currentFbUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      syncedToCloud = true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  let authAccountStatus: AddCoOwnerEmailResult['authAccountStatus'] = 'none';
  const password = params.initialPassword?.trim() ?? '';
  if (password.length >= 6) {
    const secondaryAppName = `owner-invite-${Date.now()}`;
    const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
    try {
      const secondaryAuth = getAuth(secondaryApp);
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        emailLower,
        password
      );
      if (displayName) {
        await updateProfile(cred.user, { displayName });
      }
      await sendEmailVerification(cred.user);
      await signOut(secondaryAuth);
      authAccountStatus = 'created-and-verified-sent';
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/email-already-in-use') {
        authAccountStatus = 'already-exists';
      } else if (code === 'auth/operation-not-allowed') {
        authAccountStatus = 'provider-disabled';
      } else {
        throw err;
      }
    } finally {
      await deleteApp(secondaryApp);
    }
  }

  const invite: OwnerInviteRecord = {
    inviteId,
    email: emailLower,
    displayName,
    isActive: true,
    addedByUid,
    createdAt: Date.now(),
    syncedToCloud,
  };

  const existingLocal = loadLocalOwnerInvites().filter(
    (item) => item.inviteId !== inviteId
  );
  saveLocalOwnerInvites([invite, ...existingLocal]);

  return {
    invite,
    syncedToCloud,
    authAccountStatus,
  };
}

export async function toggleCoOwnerInviteStatus(
  inviteId: string,
  nextActive: boolean
): Promise<void> {
  if (auth.currentUser && auth.currentUser.emailVerified) {
    const path = `ownerInvites/${inviteId}`;
    try {
      await updateDoc(doc(db, 'ownerInvites', inviteId), {
        isActive: nextActive,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const updated = loadLocalOwnerInvites().map((item) =>
    item.inviteId === inviteId ? { ...item, isActive: nextActive } : item
  );
  saveLocalOwnerInvites(updated);
}

export async function removeCoOwnerInvite(inviteId: string): Promise<void> {
  if (auth.currentUser && auth.currentUser.emailVerified) {
    const path = `ownerInvites/${inviteId}`;
    try {
      await deleteDoc(doc(db, 'ownerInvites', inviteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const updated = loadLocalOwnerInvites().filter(
    (item) => item.inviteId !== inviteId
  );
  saveLocalOwnerInvites(updated);
}
