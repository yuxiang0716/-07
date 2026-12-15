import type { ComicDetail, ComicSummary, PageAsset } from './comic';

export type PluginKind = 'builtin' | 'local' | 'external-script';

/**
 * 標準漫畫爬蟲外掛介面 (ComicSourcePlugin)
 * -------------------------------------------------
 * 主程式與第三方爬蟲完全解耦。您與團隊成員未來開發網頁爬蟲時，
 * 僅需實作此介面並透過 PluginManager 註冊或於「外掛中心」掛載即可。
 */
export interface ComicSourcePlugin {
  /** 唯一識別碼，例如 "my-manga-crawler" */
  readonly id: string;
  /** 顯示於介面的來源名稱 */
  readonly name: string;
  /** 外掛版本號 */
  readonly version: string;
  /** 外掛類型 */
  readonly kind: PluginKind;
  /** 來源說明或目標網域描述 */
  readonly description?: string;
  /** 是否支援 18+ 分級內容 */
  readonly supportsNsfw?: boolean;
  /** 是否啟用 */
  enabled: boolean;
  /** 優先級權重（數字越大越優先，發生錯誤時將自動 Fallback 至次高優先級來源） */
  priority: number;

  /** 取得熱門／推薦列表 */
  getPopular(page?: number): Promise<ComicSummary[]>;

  /** 關鍵字搜尋漫畫 */
  search(query: string, page?: number): Promise<ComicSummary[]>;

  /** 取得漫畫詳情與章節清單 */
  getComicDetail(comicId: string): Promise<ComicDetail>;

  /** 取得指定章節的所有圖片資源 */
  getChapterPages(comicId: string, chapterId: string): Promise<PageAsset[]>;

  /** 選用：健康檢查，供多源優先級自動切換偵測使用 */
  healthCheck?(): Promise<{ ok: boolean; latencyMs: number; message?: string }>;
}

/** 外部腳本註冊格式（支援 JSON 設定或動態 ESM/Function 包裝） */
export interface ExternalPluginManifest {
  id: string;
  name: string;
  version: string;
  description?: string;
  priority?: number;
  scriptUrl?: string;
  inlineScript?: string;
}
