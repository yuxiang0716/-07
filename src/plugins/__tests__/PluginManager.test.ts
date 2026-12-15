import { describe, expect, it } from 'vitest';
import { PluginManager } from '../PluginManager';
import type { ComicSourcePlugin } from '../../types/plugin';
import { MockMangaSource } from '../mockSource';
import { sortLibraryItems } from '../../services/storageService';

function makeDummyPlugin(
  id: string,
  priority: number,
  shouldFail: boolean
): ComicSourcePlugin {
  return {
    id,
    name: `Plugin ${id}`,
    version: '1.0.0',
    kind: 'external-script',
    enabled: true,
    priority,
    async getPopular() {
      if (shouldFail) throw new Error('network error');
      return [
        {
          id: `comic-${id}`,
          sourceId: id,
          title: `Title ${id}`,
          author: 'Test',
          coverUrl: '',
          tags: [],
          status: 'ongoing',
          updatedAt: '2026-12-15',
          description: '',
        },
      ];
    },
    async search() {
      return this.getPopular();
    },
    async getComicDetail(comicId) {
      if (shouldFail) throw new Error(`${id} failed`);
      return {
        id: comicId,
        sourceId: id,
        title: `Detail from ${id}`,
        author: 'Test',
        coverUrl: '',
        tags: [],
        status: 'ongoing',
        updatedAt: '2026-12-15',
        description: '',
        chapters: [],
      };
    },
    async getChapterPages() {
      if (shouldFail) throw new Error(`${id} pages failed`);
      return [{ index: 0, url: 'data:image/png;base64,AA==' }];
    },
  };
}

describe('PluginManager & 排序邏輯測試', () => {
  it('應依 priority 由大到小排列外掛', () => {
    const pm = new PluginManager();
    pm.register(makeDummyPlugin('low', 10, false));
    pm.register(makeDummyPlugin('high', 95, false));
    pm.register(makeDummyPlugin('mid', 50, false));

    expect(pm.getAll().map((p) => p.id)).toEqual(['high', 'mid', 'low']);
  });

  it('當高優先級來源失敗時，應自動 Fallback 至次高優先級來源', async () => {
    const pm = new PluginManager();
    pm.register(makeDummyPlugin('primary', 100, true));
    pm.register(makeDummyPlugin('backup', 60, false));

    const res = await pm.getComicDetailWithFallback('abc', 'primary');
    expect(res.usedPluginId).toBe('backup');
    expect(res.failedAttempts).toHaveLength(1);
    expect(res.failedAttempts[0].pluginId).toBe('primary');
  });

  it('MockMangaSource 應能正確回傳示範漫畫與頁面', async () => {
    const mock = new MockMangaSource();
    const list = await mock.getPopular();
    expect(list.length).toBeGreaterThanOrEqual(4);
    const pages = await mock.getChapterPages(list[0].id, 'ch-1');
    expect(pages.length).toBeGreaterThan(0);
    expect(pages[0].url.startsWith('data:image/svg+xml')).toBe(true);
  });

  it('sortLibraryItems 應支援依最近閱讀時間與評分排序', () => {
    const items = [
      { id: 'a', title: '甲', updatedAt: '2026-12-01', ratingAvg: 3.5 },
      { id: 'b', title: '乙', updatedAt: '2026-12-10', ratingAvg: 4.9 },
    ];
    const progress = {
      a: {
        comicId: 'a',
        sourceId: 'builtin-mock',
        chapterId: 'ch-1',
        chapterTitle: '第1話',
        pageIndex: 2,
        totalPages: 8,
        scrollPercent: 38,
        updatedAt: 999999,
      },
    };
    const byRead = sortLibraryItems(items, 'lastRead', progress, {});
    expect(byRead[0].id).toBe('a');

    const byRating = sortLibraryItems(items, 'rating', progress, {});
    expect(byRating[0].id).toBe('b');
  });
});
