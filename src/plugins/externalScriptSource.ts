import type { ComicDetail, ComicSummary, PageAsset } from '../types/comic';
import type { ComicSourcePlugin, ExternalPluginManifest } from '../types/plugin';

/**
 * 備援示範與外部爬蟲外掛橋接器
 * -------------------------------------------------
 * 1) 支援「高優先級主源失敗時自動 Fallback」測試用的模擬備援來源。
 * 2) 支援透過 ExternalPluginManifest 註冊使用者未來編寫的第三方爬蟲外掛。
 */
export class FallbackBackupSource implements ComicSourcePlugin {
  readonly id = 'backup-mirror';
  readonly name = '備援鏡像來源 (Fallback Demo)';
  readonly version = '1.0.0';
  readonly kind = 'builtin' as const;
  readonly description = '當高優先級來源發生錯誤或逾時，自動切換至此備援通道以展示多源容錯能力。';
  enabled = true;
  priority = 40;
  simulateFailure = false;

  async getPopular(): Promise<ComicSummary[]> {
    if (this.simulateFailure) {
      throw new Error('模擬來源連線逾時 (504 Gateway Timeout)');
    }
    return [];
  }

  async search(): Promise<ComicSummary[]> {
    if (this.simulateFailure) {
      throw new Error('模擬搜尋端點失敗');
    }
    return [];
  }

  async getComicDetail(comicId: string): Promise<ComicDetail> {
    throw new Error(`備援源尚無 ${comicId} 快取資料`);
  }

  async getChapterPages(): Promise<PageAsset[]> {
    throw new Error('備援源無章節頁面');
  }

  async healthCheck() {
    if (this.simulateFailure) {
      return { ok: false, latencyMs: 3200, message: '模擬離線 / 逾時中' };
    }
    return { ok: true, latencyMs: 38, message: '備援節點待命中' };
  }
}

/**
 * 將使用者在「外掛中心」貼上的外部 JSON/JS 爬蟲腳本規範轉換為可執行外掛。
 * 註：若為純範例規範（未提供真實遠端 API），會以安全的結構驗證與提示運作。
 */
export function createExternalPluginFromManifest(
  manifest: ExternalPluginManifest
): ComicSourcePlugin {
  let compiledImpl: Partial<ComicSourcePlugin> = {};

  if (manifest.inlineScript?.trim()) {
    // 允許開發者貼入返回 { getPopular, search, getComicDetail, getChapterPages } 的工廠函式本體
    const factory = new Function(
      'manifest',
      `"use strict";\n${manifest.inlineScript}\n`
    ) as (m: ExternalPluginManifest) => Partial<ComicSourcePlugin>;
    const result = factory(manifest);
    if (result && typeof result === 'object') {
      compiledImpl = result;
    }
  }

  return {
    id: manifest.id,
    name: manifest.name,
    version: manifest.version || '0.1.0',
    kind: 'external-script',
    description:
      manifest.description ||
      (manifest.scriptUrl ? `外部腳本來源：${manifest.scriptUrl}` : '自訂外部爬蟲外掛'),
    enabled: true,
    priority: manifest.priority ?? 70,
    async getPopular(page = 1) {
      if (compiledImpl.getPopular) return compiledImpl.getPopular(page);
      return [];
    },
    async search(query: string, page = 1) {
      if (compiledImpl.search) return compiledImpl.search(query, page);
      return [];
    },
    async getComicDetail(comicId: string) {
      if (compiledImpl.getComicDetail) return compiledImpl.getComicDetail(comicId);
      throw new Error(`外掛 ${manifest.name} 尚未實作 getComicDetail`);
    },
    async getChapterPages(comicId: string, chapterId: string) {
      if (compiledImpl.getChapterPages) return compiledImpl.getChapterPages(comicId, chapterId);
      throw new Error(`外掛 ${manifest.name} 尚未實作 getChapterPages`);
    },
    async healthCheck() {
      if (compiledImpl.healthCheck) return compiledImpl.healthCheck();
      return {
        ok: true,
        latencyMs: 12,
        message: manifest.scriptUrl ? '外部腳本介面已掛載（待接入爬蟲實作）' : '自訂外掛已就緒',
      };
    },
  };
}
