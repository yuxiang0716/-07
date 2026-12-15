import type {
  LibraryEntry,
  ReaderSettings,
  ReadingProgress,
  SortField,
} from '../types/comic';
import type { ExternalPluginManifest } from '../types/plugin';

const KEYS = {
  SETTINGS: 'mekuri_reader_settings_v1',
  PROGRESS: 'mekuri_reading_progress_v1',
  LIBRARY: 'mekuri_library_entries_v1',
  ADULT_VERIFIED: 'mekuri_adult_verified_v1',
  EXTERNAL_PLUGINS: 'mekuri_external_plugins_v1',
  PLUGIN_PREFS: 'mekuri_plugin_prefs_v1',
};

export const DEFAULT_SETTINGS: ReaderSettings = {
  theme: 'dark',
  readingMode: 'single',
  direction: 'rtl',
  pageAnimation3D: true,
  fitMode: 'height',
  webtoonGap: 8,
  webtoonWidthPercent: 72,
  brightness: 100,
  contrast: 100,
  warmth: 0,
  autoScrollSpeed: 0,
  autoFlipSeconds: 0,
  danmakuEnabled: true,
  danmakuOpacity: 0.85,
  danmakuSpeed: 10,
  disguiseTheme: 'wikipedia',
  antiAddictionMinutes: 30,
  cacheLimitMB: 80,
  eyeTrackingPoCEnabled: false,
  translateTargetLang: 'zh-TW',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 忽略沙盒或無痕模式配額錯誤
  }
}

export const storageService = {
  getSettings(): ReaderSettings {
    return { ...DEFAULT_SETTINGS, ...readJson<Partial<ReaderSettings>>(KEYS.SETTINGS, {}) };
  },

  saveSettings(settings: ReaderSettings): void {
    writeJson(KEYS.SETTINGS, settings);
  },

  getAllProgress(): Record<string, ReadingProgress> {
    return readJson<Record<string, ReadingProgress>>(KEYS.PROGRESS, {});
  },

  getProgress(comicId: string): ReadingProgress | undefined {
    return this.getAllProgress()[comicId];
  },

  saveProgress(progress: ReadingProgress): void {
    const all = this.getAllProgress();
    all[progress.comicId] = progress;
    writeJson(KEYS.PROGRESS, all);
  },

  getLibraryEntries(): Record<string, LibraryEntry> {
    return readJson<Record<string, LibraryEntry>>(KEYS.LIBRARY, {});
  },

  saveLibraryEntry(entry: LibraryEntry): void {
    const all = this.getLibraryEntries();
    all[entry.comic.id] = entry;
    writeJson(KEYS.LIBRARY, all);
  },

  removeLibraryEntry(comicId: string): void {
    const all = this.getLibraryEntries();
    delete all[comicId];
    writeJson(KEYS.LIBRARY, all);
  },

  isAdultVerified(): boolean {
    return readJson<boolean>(KEYS.ADULT_VERIFIED, false);
  },

  setAdultVerified(verified: boolean): void {
    writeJson(KEYS.ADULT_VERIFIED, verified);
  },

  getExternalManifests(): ExternalPluginManifest[] {
    return readJson<ExternalPluginManifest[]>(KEYS.EXTERNAL_PLUGINS, []);
  },

  saveExternalManifests(list: ExternalPluginManifest[]): void {
    writeJson(KEYS.EXTERNAL_PLUGINS, list);
  },

  getPluginPrefs(): Record<string, { enabled: boolean; priority: number }> {
    return readJson<Record<string, { enabled: boolean; priority: number }>>(KEYS.PLUGIN_PREFS, {});
  },

  savePluginPrefs(prefs: Record<string, { enabled: boolean; priority: number }>): void {
    writeJson(KEYS.PLUGIN_PREFS, prefs);
  },
};

/** 多維書庫排序共用函式 */
export function sortLibraryItems<
  T extends {
    id: string;
    title: string;
    updatedAt: string;
    ratingAvg?: number;
  },
>(
  items: T[],
  sortBy: SortField,
  progressMap: Record<string, ReadingProgress>,
  userRatings: Record<string, number>
): T[] {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'lastRead') {
      const ta = progressMap[a.id]?.updatedAt ?? 0;
      const tb = progressMap[b.id]?.updatedAt ?? 0;
      if (tb !== ta) return tb - ta;
      return b.updatedAt.localeCompare(a.updatedAt);
    }
    if (sortBy === 'updatedAt') {
      return b.updatedAt.localeCompare(a.updatedAt);
    }
    if (sortBy === 'rating') {
      const ra = userRatings[a.id] ?? a.ratingAvg ?? 0;
      const rb = userRatings[b.id] ?? b.ratingAvg ?? 0;
      return rb - ra;
    }
    return a.title.localeCompare(b.title, 'zh-Hant');
  });
  return copy;
}

// ---------------- IndexedDB 離線圖片快取與上限控管 ----------------

const IDB_NAME = 'mekuriflow_image_cache_v1';
const IDB_STORE = 'page_blobs';

interface CachedBlobRecord {
  key: string;
  blob: Blob;
  sizeBytes: number;
  lastAccess: number;
}

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idbCacheService = {
  async putPageBlob(key: string, blob: Blob, limitMB: number): Promise<void> {
    try {
      const db = await openCacheDb();
      const record: CachedBlobRecord = {
        key,
        blob,
        sizeBytes: blob.size,
        lastAccess: Date.now(),
      };
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      await this.enforceLimit(limitMB);
    } catch {
      // IndexedDB 可能於隱私模式下禁用，安全降級為僅記憶體快取
    }
  },

  async getPageBlob(key: string): Promise<Blob | null> {
    try {
      const db = await openCacheDb();
      return await new Promise<Blob | null>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          const res = req.result as CachedBlobRecord | undefined;
          resolve(res?.blob ?? null);
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  async getStats(): Promise<{ itemCount: number; totalBytes: number }> {
    try {
      const db = await openCacheDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          const all = (req.result as CachedBlobRecord[]) ?? [];
          const totalBytes = all.reduce((sum, r) => sum + (r.sizeBytes || 0), 0);
          resolve({ itemCount: all.length, totalBytes });
        };
        req.onerror = () => resolve({ itemCount: 0, totalBytes: 0 });
      });
    } catch {
      return { itemCount: 0, totalBytes: 0 };
    }
  },

  async enforceLimit(limitMB: number): Promise<void> {
    const limitBytes = Math.max(10, limitMB) * 1024 * 1024;
    try {
      const db = await openCacheDb();
      const records = await new Promise<CachedBlobRecord[]>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => resolve((req.result as CachedBlobRecord[]) ?? []);
        req.onerror = () => resolve([]);
      });

      let total = records.reduce((s, r) => s + r.sizeBytes, 0);
      if (total <= limitBytes) return;

      // LRU：優先移除最久未存取的頁面快取
      records.sort((a, b) => a.lastAccess - b.lastAccess);
      const toDelete: string[] = [];
      for (const rec of records) {
        if (total <= limitBytes) break;
        toDelete.push(rec.key);
        total -= rec.sizeBytes;
      }

      if (toDelete.length > 0) {
        await new Promise<void>((resolve) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          const store = tx.objectStore(IDB_STORE);
          for (const k of toDelete) store.delete(k);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      }
    } catch {
      // ignore
    }
  },

  async clearAll(): Promise<void> {
    try {
      const db = await openCacheDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  },
};
