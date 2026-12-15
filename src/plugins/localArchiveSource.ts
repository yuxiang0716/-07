import JSZip from 'jszip';
import type { ComicDetail, ComicSummary, PageAsset } from '../types/comic';
import type { ComicSourcePlugin } from '../types/plugin';

interface LocalComicRecord {
  detail: ComicDetail;
  chapterPages: Record<string, PageAsset[]>;
}

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;

function naturalSort(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * 本機檔案匯入來源（參考 Mekuri 的本地 CBZ/ZIP 與資料夾開啟體驗）
 * 支援使用者直接拖放 .cbz / .zip 或多張圖片資料夾進入閱讀器。
 */
export class LocalArchiveSource implements ComicSourcePlugin {
  readonly id = 'local-archive';
  readonly name = '本機檔案 / CBZ 匯入 (Mekuri Mode)';
  readonly version = '1.0.0';
  readonly kind = 'local' as const;
  readonly description = '直接讀取本機 .cbz / .zip 壓縮檔或圖片資料夾，全程離線不經伺服器。';
  readonly supportsNsfw = true;
  enabled = true;
  priority = 100;

  private store = new Map<string, LocalComicRecord>();

  async importFiles(files: FileList | File[], customTitle?: string): Promise<ComicDetail> {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) {
      throw new Error('未選取任何檔案');
    }

    const first = fileArray[0];
    if (fileArray.length === 1 && /\.(cbz|zip)$/i.test(first.name)) {
      return this.importZipArchive(first, customTitle);
    }

    const imageFiles = fileArray
      .filter((f) => IMAGE_EXT_RE.test(f.name))
      .sort((a, b) => naturalSort(a.webkitRelativePath || a.name, b.webkitRelativePath || b.name));

    if (imageFiles.length === 0) {
      throw new Error('找不到支援的圖片格式（PNG / JPG / WEBP / AVIF / GIF）或 .cbz/.zip');
    }

    const folderName =
      customTitle?.trim() ||
      (imageFiles[0].webkitRelativePath
        ? imageFiles[0].webkitRelativePath.split('/')[0]
        : `本機漫畫 (${new Date().toLocaleTimeString('zh-TW')})`);

    const pages: PageAsset[] = imageFiles.map((file, index) => ({
      index,
      url: URL.createObjectURL(file),
      alt: file.name,
    }));

    return this.registerLocalRecord(folderName, pages);
  }

  private async importZipArchive(file: File, customTitle?: string): Promise<ComicDetail> {
    const zip = await JSZip.loadAsync(file);
    const imageEntries = Object.values(zip.files)
      .filter((entry) => !entry.dir && IMAGE_EXT_RE.test(entry.name) && !entry.name.startsWith('__MACOSX'))
      .sort((a, b) => naturalSort(a.name, b.name));

    if (imageEntries.length === 0) {
      throw new Error('壓縮檔內找不到任何圖片檔案');
    }

    const pages: PageAsset[] = [];
    for (let i = 0; i < imageEntries.length; i++) {
      const blob = await imageEntries[i].async('blob');
      pages.push({
        index: i,
        url: URL.createObjectURL(blob),
        alt: imageEntries[i].name,
      });
    }

    const title = customTitle?.trim() || file.name.replace(/\.(cbz|zip)$/i, '');
    return this.registerLocalRecord(title, pages);
  }

  private registerLocalRecord(title: string, pages: PageAsset[]): ComicDetail {
    const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const today = new Date().toISOString().slice(0, 10);
    const chapterId = 'local-ch-1';

    const detail: ComicDetail = {
      id,
      sourceId: this.id,
      title,
      author: '本機匯入',
      coverUrl: pages[0]?.url ?? '',
      tags: ['本機檔案', 'CBZ/資料夾', '離線'],
      status: 'completed',
      defaultMode: 'single',
      defaultDirection: 'rtl',
      updatedAt: today,
      description: `由本機匯入的漫畫檔案，共 ${pages.length} 頁。採用 Blob URL 離線讀取。`,
      ratingAvg: 5,
      ratingCount: 1,
      chapters: [
        {
          id: chapterId,
          number: 1,
          title: `全一冊 (${pages.length} 頁)`,
          updatedAt: today,
          pageCount: pages.length,
        },
      ],
    };

    this.store.set(id, {
      detail,
      chapterPages: { [chapterId]: pages },
    });

    return detail;
  }

  async getPopular(): Promise<ComicSummary[]> {
    return Array.from(this.store.values()).map(({ detail }) => {
      const { chapters: _chapters, ...summary } = detail;
      return summary;
    });
  }

  async search(query: string): Promise<ComicSummary[]> {
    const q = query.trim().toLowerCase();
    const all = await this.getPopular();
    if (!q) return all;
    return all.filter((c) => c.title.toLowerCase().includes(q));
  }

  async getComicDetail(comicId: string): Promise<ComicDetail> {
    const found = this.store.get(comicId);
    if (!found) throw new Error(`找不到本機漫畫：${comicId}`);
    return found.detail;
  }

  async getChapterPages(comicId: string, chapterId: string): Promise<PageAsset[]> {
    const found = this.store.get(comicId);
    if (!found) throw new Error(`找不到本機章節：${comicId}/${chapterId}`);
    return found.chapterPages[chapterId] ?? [];
  }

  async healthCheck() {
    return { ok: true, latencyMs: 1, message: `已載入 ${this.store.size} 筆本機檔案` };
  }
}
