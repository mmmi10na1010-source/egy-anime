import { MediaItem, AdSettings } from '../types';
import { INITIAL_MEDIA_ITEMS } from '../data/mockData';
import firebaseConfig from '../../firebase-applet-config.json';
import { db, getAuthInstance, getExistingAuth } from './firebase';
import {
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  increment,
  onSnapshot
} from 'firebase/firestore';

export const EGYANIME_MEDIA_STORAGE_KEY = 'egyanime_media_catalog_v1';
const MY_LIST_STORAGE_KEY = 'egyanime_user_watchlist';
const ADMIN_AUTH_KEY = 'egyanime_admin_session';
const ADS_STORAGE_KEY = 'egyanime_ad_settings';

const OWNER_EMAIL = 'minamina7320006@gmail.com';

const ALLOWED_ADMIN_USER_HASHES = new Set([
  '171a2d4762ccb39435362f99e2a52f794596a395e900cb65f36e7b71275bd284', // egyanime
  '932724f05406803f9185a4d2b0b4087991796bf8e42f90c28c796a3a0abe5072', // egy anime
  'd9ed3a61d87bfd0e9f64c860dd8c854eef766b941575061130ad57dd6b138267'  // admin egyanime
]);
const ADMIN_PASSWORD_SHA256 = 'b32604597b5c6ec41378b52f78e8ac62e346423541c07184550ebd7ca1486b93';

async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return '';
}

const EGYANIME_MEDIA_COLLECTION = 'egyanime_media_items';
const EGYANIME_SETTINGS_COLLECTION = 'egyanime_site_settings';
const EGYANIME_CATALOG_META_DOC = 'catalog_meta';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

function logFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentUser = getExistingAuth()?.currentUser || null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: currentUser?.uid || null,
      email: currentUser?.email || null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId || null,
      providerInfo:
        currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL
        })) || []
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

let isInitializingCloud = false;
let initPromise: Promise<MediaItem[]> | null = null;

function isTransientOfflineError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  const code = String((err as any)?.code || '').toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('unavailable')
  );
}

function decodeFirestoreRestValue(val: any): any {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(decodeFirestoreRestValue);
  if ('mapValue' in val) {
    const out: Record<string, any> = {};
    const fields = val.mapValue.fields || {};
    for (const k of Object.keys(fields)) {
      out[k] = decodeFirestoreRestValue(fields[k]);
    }
    return out;
  }
  return undefined;
}

async function fetchCatalogFromFirestoreRest(): Promise<MediaItem[] | null> {
  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  if (!projectId || !firestoreDatabaseId || !apiKey) return null;
  const endpoint = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${firestoreDatabaseId}/documents:runQuery?key=${apiKey}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: EGYANIME_MEDIA_COLLECTION }],
        limit: 500
      }
    })
  });
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows)) return null;
  const items: MediaItem[] = [];
  for (const row of rows) {
    const docObj = row?.document;
    if (!docObj?.fields) continue;
    const decoded: Record<string, any> = {};
    for (const k of Object.keys(docObj.fields)) {
      decoded[k] = decodeFirestoreRestValue(docObj.fields[k]);
    }
    if (!decoded.id && docObj.name) {
      decoded.id = String(docObj.name).split('/').pop();
    }
    const normalized = normalizeMediaItem(decoded);
    if (normalized) items.push(normalized);
  }
  return items;
}

async function checkCatalogMetaFromFirestoreRest(): Promise<{ ok: boolean; seeded: boolean }> {
  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  if (!projectId || !firestoreDatabaseId || !apiKey) return { ok: false, seeded: false };
  const endpoint = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${firestoreDatabaseId}/documents/${EGYANIME_SETTINGS_COLLECTION}/${EGYANIME_CATALOG_META_DOC}?key=${apiKey}`;
  const res = await fetch(endpoint);
  if (res.status === 404) return { ok: true, seeded: false };
  if (!res.ok) return { ok: false, seeded: false };
  const data = await res.json();
  const seeded = Boolean(data?.fields?.seeded?.booleanValue);
  return { ok: true, seeded };
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, EGYANIME_SETTINGS_COLLECTION, EGYANIME_CATALOG_META_DOC));
  } catch (error) {
    if (isTransientOfflineError(error)) {
      try {
        const restHealth = await checkCatalogMetaFromFirestoreRest();
        if (restHealth.ok) return;
      } catch {
        // ignore secondary REST check errors
      }
      console.warn('Firestore SDK waiting for connection; using cached/REST fallback.');
    }
  }
}

export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }
  if (Array.isArray(data)) {
    return data
      .filter(item => item !== undefined)
      .map(item => (typeof item === 'object' && item !== null ? sanitizeForFirestore(item) : item)) as any;
  }
  if (typeof data === 'object') {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(data as Record<string, any>)) {
      if (value === undefined) continue;
      if (value !== null && typeof value === 'object') {
        result[key] = sanitizeForFirestore(value);
      } else {
        result[key] = value;
      }
    }
    return result as T;
  }
  return data;
}

async function markCatalogSeeded(): Promise<void> {
  try {
    await setDoc(
      doc(db, EGYANIME_SETTINGS_COLLECTION, EGYANIME_CATALOG_META_DOC),
      { seeded: true, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch (err) {
    logFirestoreError(err, OperationType.WRITE, `${EGYANIME_SETTINGS_COLLECTION}/${EGYANIME_CATALOG_META_DOC}`);
  }
}

export async function saveSingleMediaItemToCloud(item: MediaItem): Promise<void> {
  if (!item || !item.id) {
    throw new Error('الأنمي المطلوب حفظه غير صالح أو يفتقد لمعرف ID.');
  }

  const nowIso = new Date().toISOString();
  const normalizedItem: MediaItem = {
    ...item,
    createdAt: item.createdAt || nowIso,
    updatedAt: nowIso
  };

  const cleanItem = sanitizeForFirestore(normalizedItem);
  const path = `${EGYANIME_MEDIA_COLLECTION}/${item.id}`;
  const docRef = doc(db, EGYANIME_MEDIA_COLLECTION, item.id);

  try {
    await setDoc(docRef, cleanItem);
    await markCatalogSeeded();
  } catch (err) {
    logFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }

  try {
    const current = getStoredMediaItems();
    const idx = current.findIndex(i => i.id === item.id);
    let updated: MediaItem[];
    if (idx >= 0) {
      updated = [...current];
      updated[idx] = cleanItem;
    } else {
      updated = [cleanItem, ...current];
    }
    localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Local storage cache update warning:', err);
  }
}

export async function deleteMediaItemFromCloud(itemId: string): Promise<void> {
  if (!itemId) {
    throw new Error('معرف العمل غير صالح.');
  }

  const path = `${EGYANIME_MEDIA_COLLECTION}/${itemId}`;
  const docRef = doc(db, EGYANIME_MEDIA_COLLECTION, itemId);

  try {
    await markCatalogSeeded();
    await deleteDoc(docRef);
  } catch (err) {
    logFirestoreError(err, OperationType.DELETE, path);
    throw err;
  }

  try {
    const current = getStoredMediaItems();
    const updated = current.filter(i => i.id !== itemId);
    localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Local storage cache delete warning:', err);
  }
}

function normalizeMediaItem(data: any): MediaItem | null {
  if (!data || !data.id || !data.title) return null;
  return {
    ...data,
    genres: Array.isArray(data.genres) && data.genres.length > 0 ? data.genres : ['أنمي'],
    keywords: Array.isArray(data.keywords) ? data.keywords : [],
    servers: Array.isArray(data.servers) ? data.servers : [],
    seasons: Array.isArray(data.seasons) ? data.seasons : [],
    views: typeof data.views === 'number' ? data.views : 0,
    rating: typeof data.rating === 'number' ? data.rating : 8.4,
    releaseYear: typeof data.releaseYear === 'number' ? data.releaseYear : 2026,
    categoryId: data.categoryId || 'anime_seasonal',
    type: data.type === 'series' ? 'series' : 'movie'
  };
}

function sortMediaItems(items: MediaItem[]): MediaItem[] {
  return [...items].sort((a, b) => {
    const dateA = (a.updatedAt || a.createdAt) ? new Date(a.updatedAt || a.createdAt).getTime() : 0;
    const dateB = (b.updatedAt || b.createdAt) ? new Date(b.updatedAt || b.createdAt).getTime() : 0;
    return dateB - dateA;
  });
}

export async function fetchGlobalMediaCatalog(): Promise<MediaItem[]> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    isInitializingCloud = true;
    try {
      const colRef = collection(db, EGYANIME_MEDIA_COLLECTION);
      let snapshot: any = null;
      let serverSdkFailed = false;
      try {
        snapshot = await getDocsFromServer(colRef);
      } catch (serverErr) {
        serverSdkFailed = true;
        if (!isTransientOfflineError(serverErr)) {
          throw serverErr;
        }
      }

      if (serverSdkFailed) {
        try {
          const restItems = await fetchCatalogFromFirestoreRest();
          if (restItems && restItems.length > 0) {
            const sorted = sortMediaItems(restItems);
            localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(sorted));
            return sorted;
          }
        } catch {
          // continue to SDK/local fallback
        }
        try {
          snapshot = await getDocs(colRef);
        } catch {
          return getStoredMediaItems();
        }
      }

      if (snapshot && !snapshot.empty) {
        const items: MediaItem[] = [];
        snapshot.forEach((docSnap: any) => {
          const item = normalizeMediaItem({ id: docSnap.id, ...docSnap.data() });
          if (item) items.push(item);
        });
        const sorted = sortMediaItems(items);
        localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(sorted));
        await markCatalogSeeded();
        return sorted;
      }

      if (serverSdkFailed) {
        return getStoredMediaItems();
      }

      let alreadySeeded = false;
      try {
        const metaRef = doc(db, EGYANIME_SETTINGS_COLLECTION, EGYANIME_CATALOG_META_DOC);
        let metaSnap;
        try {
          metaSnap = await getDocFromServer(metaRef);
        } catch {
          metaSnap = await getDoc(metaRef);
        }
        alreadySeeded = metaSnap.exists() && Boolean(metaSnap.data()?.seeded);
      } catch (metaErr) {
        if (isTransientOfflineError(metaErr)) {
          return getStoredMediaItems();
        }
        logFirestoreError(metaErr, OperationType.GET, `${EGYANIME_SETTINGS_COLLECTION}/${EGYANIME_CATALOG_META_DOC}`);
      }

      if (alreadySeeded) {
        localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify([]));
        return [];
      }

      for (const item of INITIAL_MEDIA_ITEMS) {
        if (item && item.id) {
          const clean = sanitizeForFirestore(item);
          await setDoc(doc(db, EGYANIME_MEDIA_COLLECTION, item.id), clean);
        }
      }
      await markCatalogSeeded();
      localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(INITIAL_MEDIA_ITEMS));
      return INITIAL_MEDIA_ITEMS;
    } catch (err) {
      if (!isTransientOfflineError(err)) {
        logFirestoreError(err, OperationType.LIST, EGYANIME_MEDIA_COLLECTION);
      }
      return getStoredMediaItems();
    } finally {
      isInitializingCloud = false;
      initPromise = null;
    }
  })();

  return initPromise;
}

export const subscribeToGlobalMediaCatalog = (
  onUpdate: (items: MediaItem[]) => void,
  onStatusChange?: (status: 'connected' | 'connecting' | 'error', errorMsg?: string) => void
) => {
  try {
    onStatusChange?.('connecting');
    const colRef = collection(db, EGYANIME_MEDIA_COLLECTION);
    return onSnapshot(colRef, async (snapshot) => {
      onStatusChange?.('connected');
      const cloudItems: MediaItem[] = [];
      snapshot.forEach((docSnap) => {
        const item = normalizeMediaItem({ id: docSnap.id, ...docSnap.data() });
        if (item) cloudItems.push(item);
      });

      if (cloudItems.length === 0) {
        if (isInitializingCloud) return;
        try {
          const metaRef = doc(db, EGYANIME_SETTINGS_COLLECTION, EGYANIME_CATALOG_META_DOC);
          let metaSnap;
          try {
            metaSnap = await getDocFromServer(metaRef);
          } catch {
            metaSnap = await getDoc(metaRef);
          }
          const alreadySeeded = metaSnap.exists() && Boolean(metaSnap.data()?.seeded);
          if (!alreadySeeded) return;
        } catch {
          return;
        }
      }

      const sorted = sortMediaItems(cloudItems);
      try {
        localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(sorted));
      } catch {
        // ignore quota warnings
      }
      onUpdate(sorted);
    }, (error) => {
      if (!isTransientOfflineError(error)) {
        logFirestoreError(error, OperationType.LIST, EGYANIME_MEDIA_COLLECTION);
      }
      onStatusChange?.('error', error.message);
    });
  } catch (err: any) {
    if (!isTransientOfflineError(err)) {
      logFirestoreError(err, OperationType.LIST, EGYANIME_MEDIA_COLLECTION);
    }
    onStatusChange?.('error', err?.message);
    return () => {};
  }
};

export const seedCloudCatalogWithDefaults = async () => {
  try {
    const existingSnap = await getDocs(collection(db, EGYANIME_MEDIA_COLLECTION));
    const defaultIds = new Set(INITIAL_MEDIA_ITEMS.map(i => i.id));
    for (const docSnap of existingSnap.docs) {
      if (!defaultIds.has(docSnap.id)) {
        await deleteDoc(doc(db, EGYANIME_MEDIA_COLLECTION, docSnap.id));
      }
    }
    for (const item of INITIAL_MEDIA_ITEMS) {
      if (item && item.id) {
        const clean = sanitizeForFirestore(item);
        await setDoc(doc(db, EGYANIME_MEDIA_COLLECTION, item.id), clean);
      }
    }
    await markCatalogSeeded();
  } catch (e) {
    logFirestoreError(e, OperationType.WRITE, EGYANIME_MEDIA_COLLECTION);
    throw e;
  }
};

export const getStoredMediaItems = (): MediaItem[] => {
  try {
    const raw = localStorage.getItem(EGYANIME_MEDIA_STORAGE_KEY);
    if (raw === null) return INITIAL_MEDIA_ITEMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return INITIAL_MEDIA_ITEMS;
  } catch {
    return INITIAL_MEDIA_ITEMS;
  }
};

export const saveMediaItems = async (items: MediaItem[]): Promise<void> => {
  try {
    localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(items));
    const existingSnap = await getDocs(collection(db, EGYANIME_MEDIA_COLLECTION));
    const nextIds = new Set(items.map(i => i.id));

    for (const docSnap of existingSnap.docs) {
      if (!nextIds.has(docSnap.id)) {
        await deleteDoc(doc(db, EGYANIME_MEDIA_COLLECTION, docSnap.id));
      }
    }

    for (const item of items) {
      if (item && item.id) {
        const clean = sanitizeForFirestore(item);
        await setDoc(doc(db, EGYANIME_MEDIA_COLLECTION, item.id), clean);
      }
    }
    await markCatalogSeeded();
  } catch (err) {
    logFirestoreError(err, OperationType.WRITE, EGYANIME_MEDIA_COLLECTION);
    throw err;
  }
};

export const recordMediaView = (mediaId: string): MediaItem[] => {
  const current = getStoredMediaItems();
  const updated = current.map(item => {
    if (item.id === mediaId) {
      const newViews = (item.views || 0) + 1;
      const updatedItem = { ...item, views: newViews };
      updateDoc(doc(db, EGYANIME_MEDIA_COLLECTION, mediaId), { views: increment(1) }).catch(() => {});
      return updatedItem;
    }
    return item;
  });
  try {
    localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
};

export const incrementMediaViews = recordMediaView;

export const resetMediaCatalogToDefault = async (): Promise<MediaItem[]> => {
  localStorage.setItem(EGYANIME_MEDIA_STORAGE_KEY, JSON.stringify(INITIAL_MEDIA_ITEMS));
  await seedCloudCatalogWithDefaults();
  return INITIAL_MEDIA_ITEMS;
};

export const getMyListIds = (): string[] => {
  try {
    const raw = localStorage.getItem(MY_LIST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const toggleMyList = (id: string): string[] => {
  const current = getMyListIds();
  const exists = current.includes(id);
  const updated = exists ? current.filter(x => x !== id) : [...current, id];
  try {
    localStorage.setItem(MY_LIST_STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Error saving watchlist:', err);
  }
  return updated;
};

export const isInMyList = (id: string): boolean => {
  return getMyListIds().includes(id);
};

export const isAdminLoggedIn = (): boolean => {
  try {
    localStorage.removeItem(ADMIN_AUTH_KEY);
    if (getExistingAuth()?.currentUser?.email?.toLowerCase() === OWNER_EMAIL) {
      return true;
    }
    return sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  } catch {
    return false;
  }
};

export const verifyAdminLogin = async (user: string, pass: string): Promise<boolean> => {
  const cleanUser = user.trim().toLowerCase();
  const [userHash, passHash] = await Promise.all([
    sha256Hex(cleanUser),
    sha256Hex(pass)
  ]);

  const matchesUser = ALLOWED_ADMIN_USER_HASHES.has(userHash);
  const matchesPass = passHash === ADMIN_PASSWORD_SHA256;

  if (matchesUser && matchesPass) {
    try {
      sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
      localStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // ignore
    }
    return true;
  }
  return false;
};

export const signInAdminWithGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
  try {
    const authInstance = getAuthInstance();
    if (!authInstance) {
      return {
        ok: false,
        error: 'تعذر تهيئة خدمة تسجيل الدخول عبر جوجل. يمكنك استخدام اسم المستخدم وكلمة المرور.'
      };
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(authInstance, provider, browserPopupRedirectResolver);
    const email = cred.user?.email?.toLowerCase() || '';

    if (email !== OWNER_EMAIL) {
      await signOut(authInstance).catch(() => {});
      return {
        ok: false,
        error: 'هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة.'
      };
    }

    try {
      sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
      localStorage.removeItem(ADMIN_AUTH_KEY);
    } catch {
      // ignore
    }
    return { ok: true };
  } catch (err: any) {
    const code = err?.code || '';
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return {
        ok: false,
        error: `يجب إضافة الدومين (${host}) في Firebase Authentication -> Authorized domains أولاً، أو الدخول بالاسم وكلمة المرور.`
      };
    }
    if (code === 'auth/popup-closed-by-user') {
      return { ok: false, error: 'تم إلغاء نافذة تسجيل الدخول.' };
    }
    if (code === 'auth/popup-blocked') {
      return {
        ok: false,
        error: 'تم حظر النافذة المنبثقة من المتصفح. اسمح بالنوافذ المنبثقة أو استخدم اسم المستخدم وكلمة المرور.'
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        ok: false,
        error: 'تعذر الاتصال بخدمة جوجل حالياً (تحقق من الشبكة أو افتح الموقع خارج الإطار). يمكنك الدخول باستخدام اسم المستخدم وكلمة المرور أعلاه.'
      };
    }
    return {
      ok: false,
      error: 'تعذر تسجيل الدخول عبر جوجل حالياً. يمكنك استخدام اسم المستخدم وكلمة المرور.'
    };
  }
};

export const logoutAdmin = (): void => {
  try {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    localStorage.removeItem(ADMIN_AUTH_KEY);
    const authInstance = getExistingAuth();
    if (authInstance) {
      signOut(authInstance).catch(() => {});
    }
  } catch {
    // ignore
  }
};

const EGYANIME_BANNER_320X50_HTML = `<script>
  window.atOptions = {
    'key' : 'c7f0eb80cc4b17611cba501e27384cf3',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bancadeltempoidea.org/22/c7f0eb80cc4b17611cba501e27384cf3"></script>`;

export const DEFAULT_AD_SETTINGS: AdSettings = {
  isEnabled: true,
  headerScript: '',
  playerBannerHtml: EGYANIME_BANNER_320X50_HTML,
  homeBannerHtml: EGYANIME_BANNER_320X50_HTML,
  episodesBannerHtml: EGYANIME_BANNER_320X50_HTML,
  smartlinkUrl: ''
};

export const getStoredAdSettings = (): AdSettings => {
  try {
    const raw = localStorage.getItem(ADS_STORAGE_KEY);
    if (!raw) return DEFAULT_AD_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      isEnabled: parsed?.isEnabled !== undefined ? Boolean(parsed.isEnabled) : true,
      headerScript: String((parsed && parsed.headerScript) || ''),
      playerBannerHtml: String((parsed && parsed.playerBannerHtml) || DEFAULT_AD_SETTINGS.playerBannerHtml),
      homeBannerHtml: String((parsed && parsed.homeBannerHtml) || DEFAULT_AD_SETTINGS.homeBannerHtml),
      episodesBannerHtml: String((parsed && parsed.episodesBannerHtml) || DEFAULT_AD_SETTINGS.episodesBannerHtml),
      smartlinkUrl: String((parsed && parsed.smartlinkUrl) || DEFAULT_AD_SETTINGS.smartlinkUrl)
    };
  } catch {
    return DEFAULT_AD_SETTINGS;
  }
};

export const subscribeToAdSettings = (onUpdate: (settings: AdSettings) => void) => {
  try {
    const docRef = doc(db, EGYANIME_SETTINGS_COLLECTION, 'ads');
    return onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as AdSettings;
        const formatted: AdSettings = {
          isEnabled: Boolean(data?.isEnabled),
          headerScript: String(data?.headerScript || ''),
          playerBannerHtml: String(data?.playerBannerHtml || DEFAULT_AD_SETTINGS.playerBannerHtml),
          homeBannerHtml: String(data?.homeBannerHtml || DEFAULT_AD_SETTINGS.homeBannerHtml),
          episodesBannerHtml: String(data?.episodesBannerHtml || DEFAULT_AD_SETTINGS.episodesBannerHtml),
          smartlinkUrl: String(data?.smartlinkUrl || DEFAULT_AD_SETTINGS.smartlinkUrl)
        };
        localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify(formatted));
        onUpdate(formatted);
      }
    }, (err) => {
      if (!isTransientOfflineError(err)) {
        logFirestoreError(err, OperationType.GET, `${EGYANIME_SETTINGS_COLLECTION}/ads`);
      }
    });
  } catch {
    return () => {};
  }
};

export const saveAdSettings = async (settings: AdSettings): Promise<void> => {
  try {
    const clean = sanitizeForFirestore(settings);
    localStorage.setItem(ADS_STORAGE_KEY, JSON.stringify(clean));
    await setDoc(doc(db, EGYANIME_SETTINGS_COLLECTION, 'ads'), clean, { merge: true });
  } catch (err) {
    logFirestoreError(err, OperationType.WRITE, `${EGYANIME_SETTINGS_COLLECTION}/ads`);
    throw err;
  }
};
