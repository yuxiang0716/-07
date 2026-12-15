import type { ComicDetail, ComicSummary, PageAsset } from '../types/comic';
import type { ComicSourcePlugin } from '../types/plugin';

export interface FallbackExecutionResult<T> {
  data: T;
  usedPluginId: string;
  usedPluginName: string;
  failedAttempts: Array<{ pluginId: string; pluginName: string; reason: string }>;
}

/**
 * 模組化爬蟲外掛管理器 (PluginManager)
 * -------------------------------------------------
 * 負責註冊外掛、依 priority 權重排序，並在主要來源失敗時自動 Fallback 至次要來源。
 */
export class PluginManager {
  private plugins: ComicSourcePlugin[] = [];

  register(plugin: ComicSourcePlugin): void {
    const idx = this.plugins.findIndex((p) => p.id === plugin.id);
    if (idx >= 0) {
      this.plugins[idx] = plugin;
    } else {
      this.plugins.push(plugin);
    }
    this.sortByPriority();
  }

  unregister(pluginId: string): void {
    this.plugins = this.plugins.filter((p) => p.id !== pluginId);
  }

  getAll(): ComicSourcePlugin[] {
    this.sortByPriority();
    return [...this.plugins];
  }

  getEnabled(): ComicSourcePlugin[] {
    return this.getAll().filter((p) => p.enabled);
  }

  getById(pluginId: string): ComicSourcePlugin | undefined {
    return this.plugins.find((p) => p.id === pluginId);
  }

  setPriority(pluginId: string, priority: number): void {
    const target = this.getById(pluginId);
    if (target) {
      target.priority = Math.max(1, Math.min(999, Math.round(priority)));
      this.sortByPriority();
    }
  }

  setEnabled(pluginId: string, enabled: boolean): void {
    const target = this.getById(pluginId);
    if (target) {
      target.enabled = enabled;
    }
  }

  private sortByPriority(): void {
    this.plugins.sort((a, b) => b.priority - a.priority);
  }

  /**
   * 彙整所有已啟用外掛的漫畫列表（依優先級權重排列）。
   */
  async aggregatePopular(sourceFilter?: string): Promise<{
    comics: ComicSummary[];
    errors: Array<{ pluginId: string; pluginName: string; reason: string }>;
  }> {
    const targets = sourceFilter
      ? this.getEnabled().filter((p) => p.id === sourceFilter)
      : this.getEnabled();

    const comics: ComicSummary[] = [];
    const errors: Array<{ pluginId: string; pluginName: string; reason: string }> = [];

    for (const plugin of targets) {
      try {
        const list = await plugin.getPopular(1);
        comics.push(...list);
      } catch (err) {
        errors.push({
          pluginId: plugin.id,
          pluginName: plugin.name,
          reason: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return { comics, errors };
  }

  /**
   * 跨外掛搜尋（支援指定來源或全部啟用來源）
   */
  async searchAll(query: string, sourceFilter?: string): Promise<ComicSummary[]> {
    const targets = sourceFilter
      ? this.getEnabled().filter((p) => p.id === sourceFilter)
      : this.getEnabled();

    const results = await Promise.allSettled(targets.map((p) => p.search(query, 1)));
    const merged: ComicSummary[] = [];
    for (const res of results) {
      if (res.status === 'fulfilled') {
        merged.push(...res.value);
      }
    }
    return merged;
  }

  /**
   * 以優先級順序嘗試取得作品詳情，支援自動 Fallback。
   */
  async getComicDetailWithFallback(
    comicId: string,
    preferredSourceId?: string
  ): Promise<FallbackExecutionResult<ComicDetail>> {
    return this.executeWithFallback(preferredSourceId, (p) => p.getComicDetail(comicId));
  }

  /**
   * 以優先級順序嘗試取得章節頁圖，支援自動 Fallback。
   */
  async getChapterPagesWithFallback(
    comicId: string,
    chapterId: string,
    preferredSourceId?: string
  ): Promise<FallbackExecutionResult<PageAsset[]>> {
    return this.executeWithFallback(preferredSourceId, (p) =>
      p.getChapterPages(comicId, chapterId)
    );
  }

  private async executeWithFallback<T>(
    preferredSourceId: string | undefined,
    runner: (plugin: ComicSourcePlugin) => Promise<T>
  ): Promise<FallbackExecutionResult<T>> {
    const enabled = this.getEnabled();
    const ordered = preferredSourceId
      ? [
          ...enabled.filter((p) => p.id === preferredSourceId),
          ...enabled.filter((p) => p.id !== preferredSourceId),
        ]
      : enabled;

    const failedAttempts: Array<{ pluginId: string; pluginName: string; reason: string }> = [];

    for (const plugin of ordered) {
      try {
        const data = await runner(plugin);
        return {
          data,
          usedPluginId: plugin.id,
          usedPluginName: plugin.name,
          failedAttempts,
        };
      } catch (err) {
        failedAttempts.push({
          pluginId: plugin.id,
          pluginName: plugin.name,
          reason: err instanceof Error ? err.message : String(err),
        });
      }
    }

    throw new Error(
      failedAttempts.length > 0
        ? `所有來源皆無法讀取（已嘗試 ${failedAttempts.length} 個來源）`
        : '目前沒有已啟用的漫畫來源外掛'
    );
  }
}
