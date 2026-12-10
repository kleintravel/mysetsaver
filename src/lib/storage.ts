import {
  FestivalCatalogSchema,
  UserLocalStateSchema,
  type FestivalCatalog,
  type UserLocalState,
} from '../types/schedule';

export const USER_STORAGE_KEY = 'mysetsaver:user:v2';
export const CATALOG_STORAGE_KEY = 'mysetsaver:catalog:v2';

export function createDefaultUserState(): UserLocalState {
  return {
    version: 2,
    cabinNumber: '',
    savedEventIds: [],
    priorityOrder: [],
    timeOverrides: {},
    personalItems: [],
  };
}

export function loadUserState(): UserLocalState {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return createDefaultUserState();
    const parsed = UserLocalStateSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    return createDefaultUserState();
  } catch {
    return createDefaultUserState();
  }
}

export function saveUserState(state: UserLocalState): void {
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCachedCatalog(): FestivalCatalog | null {
  try {
    const raw = localStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = FestivalCatalogSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveCachedCatalog(catalog: FestivalCatalog): void {
  try {
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(catalog));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface StorageBreakdown {
  userBytes: number;
  catalogBytes: number;
  totalBytes: number;
  keys: Array<{ key: string; bytes: number }>;
}

export function getStorageBreakdown(): StorageBreakdown {
  const keys: Array<{ key: string; bytes: number }> = [];
  let userBytes = 0;
  let catalogBytes = 0;
  let totalBytes = 0;

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) ?? '';
      const bytes = new Blob([key + val]).size;
      keys.push({ key, bytes });
      totalBytes += bytes;
      if (key === USER_STORAGE_KEY) userBytes = bytes;
      if (key === CATALOG_STORAGE_KEY) catalogBytes = bytes;
    }
  } catch {
    // Ignore if localStorage is unavailable
  }

  return { userBytes, catalogBytes, totalBytes, keys };
}

export async function purgeAllLocalData(): Promise<void> {
  try {
    localStorage.clear();
  } catch {
    // Ignore
  }
  try {
    if (typeof caches !== 'undefined') {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));
    }
  } catch {
    // Ignore
  }
}
