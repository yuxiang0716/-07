import React, { useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  FolderOpen,
  Heart,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Star,
  Upload,
} from 'lucide-react';
import type {
  ComicSummary,
  LibraryEntry,
  ReadingProgress,
  ShelfCategory,
  SortField,
} from '../../types/comic';
import type { ComicSourcePlugin } from '../../types/plugin';
import { sortLibraryItems } from '../../services/storageService';

interface LibraryViewProps {
  comics: ComicSummary[];
  plugins: ComicSourcePlugin[];
  progressMap: Record<string, ReadingProgress>;
  libraryMap: Record<string, LibraryEntry>;
  userRatings: Record<string, number>;
  selectedSourceId: string;
  onSelectSourceId: (id: string) => void;
  onSearch: (query: string) => void;
  onOpenComic: (comic: ComicSummary) => void;
  onQuickRead: (comic: ComicSummary) => void;
  onImportLocalFiles: (files: FileList | File[]) => Promise<void>;
  onToggleLibrary: (comic: ComicSummary, category: Exclude<ShelfCategory, 'all'>) => void;
  onTriggerOfflineCatDemo: () => void;
}

const SHELF_LABELS: Record<ShelfCategory, string> = {
  all: '全部作品',
  reading: '正在追更',
  want: '想看清單',
  completed: '已讀完',
  favorite: '最愛收藏',
};

const SORT_LABELS: Record<SortField, string> = {
  lastRead: '最近閱讀',
  updatedAt: '最近更新',
  rating: '評分最高',
  title: '作品名稱',
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  comics,
  plugins,
  progressMap,
  libraryMap,
  userRatings,
  selectedSourceId,
  onSelectSourceId,
  onSearch,
  onOpenComic,
  onQuickRead,
  onImportLocalFiles,
  onToggleLibrary,
  onTriggerOfflineCatDemo,
}) => {
  const [viewMode, setViewMode] = useState<'discover' | 'shelf'>('discover');
  const [shelfFilter, setShelfFilter] = useState<ShelfCategory>('all');
  const [sortBy, setSortBy] = useState<SortField>('lastRead');
  const [query, setQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    try {
      setImportStatus('正在解析本機漫畫檔案...');
      await onImportLocalFiles(files);
      setImportStatus('匯入完成！已加入閱讀列表。');
      setTimeout(() => setImportStatus(null), 3000);
    } catch (err) {
      setImportStatus(err instanceof Error ? err.message : '匯入失敗');
    }
  };

  const displayedComics = useMemo(() => {
    let base: ComicSummary[] = [];
    if (viewMode === 'discover') {
      base = comics;
    } else {
      const entries = Object.values(libraryMap);
      const filtered =
        shelfFilter === 'all'
          ? entries
          : entries.filter((e) => e.category === shelfFilter);
      base = filtered.map((e) => e.comic);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      base = base.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.author.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return sortLibraryItems(base, sortBy, progressMap, userRatings);
  }, [comics, libraryMap, viewMode, shelfFilter, query, sortBy, progressMap, userRatings]);

  return (
    <div
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        void handleFiles(e.dataTransfer.files);
      }}
    >
      {/* 拖放提示遮罩 */}
      {isDragging && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-amber-400 bg-[var(--bg-secondary)] px-10 py-12 text-center shadow-2xl">
            <Upload className="mx-auto mb-3 h-12 w-12 text-amber-400" />
            <p className="text-xl font-bold">放開以匯入本機漫畫</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              支援 .cbz / .zip 壓縮檔或圖片檔案（Mekuri 本機讀取模式）
            </p>
          </div>
        </div>
      )}

      {/* 頂部操作與 Mekuri 本機匯入橫幅 */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>外掛解耦架構・已就緒</span>
          </div>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">探索書庫與本機閱讀</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            已內建示範漫畫與本機 CBZ／資料夾讀取；未來寫好爬蟲外掛後，直接從「外掛中心」掛載即可。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".cbz,.zip,image/*"
            multiple
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            <Upload className="h-4 w-4" />
            匯入 CBZ / 圖片
          </button>
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium transition hover:border-amber-400/50"
          >
            <FolderOpen className="h-4 w-4 text-amber-400" />
            開啟本機資料夾
          </button>
          <button
            type="button"
            onClick={onTriggerOfflineCatDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2.5 text-xs text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            title="模擬斷線時顯示貓咪安撫輪播"
          >
            🐱 測試斷線貓咪
          </button>
        </div>
      </div>

      {importStatus && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-300">
          {importStatus}
        </div>
      )}

      {/* 分頁切換、搜尋、來源切換與多維排序列 */}
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('discover')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              viewMode === 'discover'
                ? 'bg-[var(--accent)] text-zinc-950'
                : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            全部來源 ({comics.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('shelf')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              viewMode === 'shelf'
                ? 'bg-[var(--accent)] text-zinc-950'
                : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookMarked className="h-4 w-4" />
            我的書庫 ({Object.keys(libraryMap).length})
          </button>

          {viewMode === 'shelf' && (
            <div className="flex flex-wrap gap-1.5 pl-1">
              {(Object.keys(SHELF_LABELS) as ShelfCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setShelfFilter(cat)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    shelfFilter === cat
                      ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {SHELF_LABELS[cat]}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              id="library-search-input"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                onSearch(e.target.value);
              }}
              placeholder="搜尋書名、作者、標籤 (/)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2 pl-9 pr-3 text-sm outline-none transition focus:border-amber-400"
            />
          </div>

          <select
            value={selectedSourceId}
            onChange={(e) => onSelectSourceId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm outline-none focus:border-amber-400"
            aria-label="篩選資料來源"
          >
            <option value="all">所有已啟用來源</option>
            {plugins
              .filter((p) => p.enabled)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.priority}] {p.name}
                </option>
              ))}
          </select>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-sm">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="bg-transparent outline-none"
              aria-label="排序方式"
            >
              {(Object.keys(SORT_LABELS) as SortField[]).map((k) => (
                <option key={k} value={k} className="bg-zinc-900 text-zinc-100">
                  {SORT_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 漫畫網格卡片 */}
      {displayedComics.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-16 text-center">
          <p className="text-base font-medium">目前沒有符合條件的作品</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {viewMode === 'shelf'
              ? '點選作品卡片右下角愛心，即可將漫畫加入「我的書庫」。'
              : '可嘗試更換關鍵字、切換來源，或直接拖放本機 .cbz / 圖片資料夾！'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {displayedComics.map((comic) => {
            const progress = progressMap[comic.id];
            const entry = libraryMap[comic.id];
            const score = userRatings[comic.id] ?? comic.ratingAvg;

            return (
              <div
                key={`${comic.sourceId}-${comic.id}`}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:shadow-xl"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenComic(comic)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onOpenComic(comic);
                  }}
                  className="relative aspect-[3/4.2] w-full cursor-pointer overflow-hidden bg-zinc-900"
                >
                  <img
                    src={comic.coverUrl}
                    alt={comic.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    loading="lazy"
                  />

                  {/* 分級與狀態徽章 */}
                  <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                    {comic.isNsfw && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-600/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
                        <ShieldAlert className="h-3 w-3" />
                        18+
                      </span>
                    )}
                    <span className="rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
                      {comic.defaultMode === 'webtoon'
                        ? '條漫'
                        : comic.defaultDirection === 'rtl'
                          ? 'RTL 日漫'
                          : '頁漫'}
                    </span>
                  </div>

                  {score !== undefined && (
                    <div className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-sm">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {score.toFixed(1)}
                    </div>
                  )}

                  {/* 閱讀進度條 */}
                  {progress && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-2.5 pt-6">
                      <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-200">
                        <span className="truncate">{progress.chapterTitle}</span>
                        <span className="ml-1 shrink-0 font-mono text-amber-300">
                          {progress.scrollPercent}%
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${Math.max(6, progress.scrollPercent)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h3
                      onClick={() => onOpenComic(comic)}
                      className="cursor-pointer truncate text-sm font-bold hover:text-amber-400"
                    >
                      {comic.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                      {comic.author}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickRead(comic)}
                      className="flex-1 rounded-lg bg-[var(--accent-soft)] py-1.5 text-xs font-semibold text-amber-400 transition hover:bg-amber-500 hover:text-zinc-950"
                    >
                      {progress ? '繼續閱讀' : '立即閱讀'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleLibrary(comic, entry?.category ?? 'reading')}
                      className={`rounded-lg p-1.5 transition ${
                        entry
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-rose-400'
                      }`}
                      title={entry ? '已於書庫中（點擊切換/移除）' : '加入書庫'}
                    >
                      <Heart className={`h-4 w-4 ${entry ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
