import type { UserAccount } from '../types/comic';
import { storageService } from './storageService';

const ACCOUNT_KEY = 'mekuri_user_account_v1';

export interface SyncPayload {
  exportedAt: string;
  version: string;
  settings: ReturnType<typeof storageService.getSettings>;
  progress: ReturnType<typeof storageService.getAllProgress>;
  library: ReturnType<typeof storageService.getLibraryEntries>;
}

/**
 * 雲端同步預留介面 (未來對接 JWT + RESTful API / SQLite / PostgreSQL)
 */
export interface CloudSyncAdapter {
  pushSnapshot(token: string, payload: SyncPayload): Promise<{ syncedAt: number }>;
  pullSnapshot(token: string): Promise<SyncPayload | null>;
}

export const syncService = {
  getAccount(): UserAccount | null {
    try {
      const raw = localStorage.getItem(ACCOUNT_KEY);
      return raw ? (JSON.parse(raw) as UserAccount) : null;
    } catch {
      return null;
    }
  },

  loginMock(username: string, email: string): UserAccount {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify({ sub: username, email, iat: Date.now() }));
    const account: UserAccount = {
      id: `usr-${Date.now().toString(36)}`,
      username: username.trim() || '社團測試員',
      email: email.trim() || 'member@mekuri.club',
      token: `${header}.${body}.demo-signature`,
      lastSyncAt: Date.now(),
    };
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    return account;
  },

  logout(): void {
    localStorage.removeItem(ACCOUNT_KEY);
  },

  buildSyncPayload(): SyncPayload {
    return {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      settings: storageService.getSettings(),
      progress: storageService.getAllProgress(),
      library: storageService.getLibraryEntries(),
    };
  },

  simulateCloudSync(): UserAccount | null {
    const acc = this.getAccount();
    if (!acc) return null;
    const updated: UserAccount = { ...acc, lastSyncAt: Date.now() };
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(updated));
    return updated;
  },

  importSnapshot(jsonText: string): { progressCount: number; libraryCount: number } {
    const parsed = JSON.parse(jsonText) as Partial<SyncPayload>;
    if (parsed.settings) {
      storageService.saveSettings(parsed.settings);
    }
    let progressCount = 0;
    if (parsed.progress) {
      for (const p of Object.values(parsed.progress)) {
        storageService.saveProgress(p);
        progressCount++;
      }
    }
    let libraryCount = 0;
    if (parsed.library) {
      for (const entry of Object.values(parsed.library)) {
        storageService.saveLibraryEntry(entry);
        libraryCount++;
      }
    }
    return { progressCount, libraryCount };
  },
};
