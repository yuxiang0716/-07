import type { PageAsset } from '../types/comic';
import { idbCacheService } from './storageService';

/**
 * 提前加載與緩存管線 (Prefetch Pipeline)
 * -------------------------------------------------
 * 預設預載目前頁碼之後的 3~5 頁，先嘗試從 IndexedDB 讀取，
 * 若未命中則透過 fetch() 轉成 Blob 存入記憶體 Map 與 IndexedDB，
 * 避免翻頁或條漫滾動時出現空白閃爍。
 */
export class PrefetchPipeline {
  private memoryBlobUrls = new Map<string, string>();
  private inFlight = new Set<string>();

  private buildKey(comicId: string, chapterId: string, index: number): string {
    return `${comicId}::${chapterId}::${index}`;
  }

  getCachedUrl(comicId: string, chapterId: string, page: PageAsset): string {
    const key = this.buildKey(comicId, chapterId, page.index);
    return this.memoryBlobUrls.get(key) ?? page.url;
  }

  async prefetchAhead(
    comicId: string,
    chapterId: string,
    pages: PageAsset[],
    currentIndex: number,
    lookaheadCount = 4,
    cacheLimitMB = 80
  ): Promise<number[]> {
    const end = Math.min(pages.length - 1, currentIndex + lookaheadCount);
    const loadedIndices: number[] = [];

    for (let i = Math.max(0, currentIndex); i <= end; i++) {
      const page = pages[i];
      if (!page) continue;
      const key = this.buildKey(comicId, chapterId, page.index);
      if (this.memoryBlobUrls.has(key)) {
        loadedIndices.push(i);
        continue;
      }
      if (this.inFlight.has(key)) continue;

      this.inFlight.add(key);
      try {
        // 先查 IndexedDB
        const cachedBlob = await idbCacheService.getPageBlob(key);
        if (cachedBlob) {
          this.memoryBlobUrls.set(key, URL.createObjectURL(cachedBlob));
          loadedIndices.push(i);
          continue;
        }

        // 若為 data: 或 blob: 或 http(s): 均轉 Blob 緩存
        const res = await fetch(page.url);
        if (!res.ok) continue;
        const blob = await res.blob();
        this.memoryBlobUrls.set(key, URL.createObjectURL(blob));
        await idbCacheService.putPageBlob(key, blob, cacheLimitMB);
        loadedIndices.push(i);
      } catch {
        // 離線或 CORS 阻擋時保留原始 URL
      } finally {
        this.inFlight.delete(key);
      }
    }

    return loadedIndices;
  }

  getMemoryCachedCount(): number {
    return this.memoryBlobUrls.size;
  }

  dispose(): void {
    for (const url of this.memoryBlobUrls.values()) {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    }
    this.memoryBlobUrls.clear();
    this.inFlight.clear();
  }
}

export const prefetchPipeline = new PrefetchPipeline();
