import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Crop,
  Eye,
  EyeOff,
  Lock,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Pause,
  Play,
  ScrollText,
  Send,
  Share2,
  ShieldAlert,
  Sliders,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type {
  ChapterSummary,
  ComicDetail,
  DanmakuItem,
  PageAsset,
  ReaderSettings,
  ReadingMode,
} from '../../types/comic';
import { prefetchPipeline } from '../../services/prefetchPipeline';
import { communityService } from '../../services/communityService';
import { DanmakuOverlay } from './DanmakuOverlay';
import { ImageSearchModal } from './ImageSearchModal';

interface ReaderViewProps {
  comic: ComicDetail;
  chapter: ChapterSummary;
  pages: PageAsset[];
  initialPageIndex: number;
  settings: ReaderSettings;
  usedPluginName: string;
  fallbackNotice?: string | null;
  onUpdateSettings: (patch: Partial<ReaderSettings>) => void;
  onChangeChapter: (chapter: ChapterSummary, pageIndex?: number) => void;
  onSaveProgress: (pageIndex: number, totalPages: number, scrollPercent: number) => void;
  onBack: () => void;
  onTriggerBossKey: () => void;
  onTriggerOfflineCat: () => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  comic,
  chapter,
  pages,
  initialPageIndex,
  settings,
  usedPluginName,
  fallbackNotice,
  onUpdateSettings,
  onChangeChapter,
  onSaveProgress,
  onBack,
  onTriggerBossKey,
  onTriggerOfflineCat,
}) => {
  const [pageIndex, setPageIndex] = useState(
    Math.max(0, Math.min(pages.length - 1, initialPageIndex))
  );
  const [uiVisible, setUiVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [prefetchedCount, setPrefetchedCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [danmakuList, setDanmakuList] = useState<DanmakuItem[]>(() =>
    communityService.getDanmaku(chapter.id)
  );
  const [danmakuInput, setDanmakuInput] = useState('');
  const [danmakuColor, setDanmakuColor] = useState('#ffffff');
  const [imageSearchOpen, setImageSearchOpen] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [brokenImageCount, setBrokenImageCount] = useState(0);

  const webtoonContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Array<HTMLDivElement | null>>([]);
  const bossTapRef = useRef<number>(0);

  // 當章節切換時重置頁碼與彈幕
  useEffect(() => {
    const safeIdx = Math.max(0, Math.min(pages.length - 1, initialPageIndex));
    setPageIndex(safeIdx);
    setDanmakuList(communityService.getDanmaku(chapter.id));
    setBrokenImageCount(0);

    if (settings.readingMode === 'webtoon' && safeIdx > 0) {
      setTimeout(() => {
        pageRefs.current[safeIdx]?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 60);
    }
  }, [chapter.id, pages.length, initialPageIndex, settings.readingMode]);

  // 預載後續 3~5 頁管線
  useEffect(() => {
    let active = true;
    prefetchPipeline
      .prefetchAhead(comic.id, chapter.id, pages, pageIndex, 4, settings.cacheLimitMB)
      .then((loaded) => {
        if (active) setPrefetchedCount(loaded.length);
      });
    return () => {
      active = false;
    };
  }, [comic.id, chapter.id, pages, pageIndex, settings.cacheLimitMB]);

  // 儲存進度
  useEffect(() => {
    if (pages.length === 0) return;
    const pct = Math.round(((pageIndex + 1) / pages.length) * 100);
    onSaveProgress(pageIndex, pages.length, pct);
  }, [pageIndex, pages.length, onSaveProgress]);

  const currentChapterIdx = useMemo(
    () => comic.chapters.findIndex((c) => c.id === chapter.id),
    [comic.chapters, chapter.id]
  );

  const stepSize = settings.readingMode === 'double' ? 2 : 1;

  const goNext = useCallback(() => {
    if (pageIndex + stepSize < pages.length) {
      setFlipDirection('next');
      setPageIndex((p) => Math.min(pages.length - 1, p + stepSize));
      setTimeout(() => setFlipDirection(null), 280);
    } else if (currentChapterIdx >= 0 && currentChapterIdx + 1 < comic.chapters.length) {
      onChangeChapter(comic.chapters[currentChapterIdx + 1], 0);
    }
  }, [pageIndex, stepSize, pages.length, currentChapterIdx, comic.chapters, onChangeChapter]);

  const goPrev = useCallback(() => {
    if (pageIndex - stepSize >= 0) {
      setFlipDirection('prev');
      setPageIndex((p) => Math.max(0, p - stepSize));
      setTimeout(() => setFlipDirection(null), 280);
    } else if (currentChapterIdx > 0) {
      onChangeChapter(comic.chapters[currentChapterIdx - 1], 0);
    }
  }, [pageIndex, stepSize, currentChapterIdx, comic.chapters, onChangeChapter]);

  // 全域鍵盤快捷鍵
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setUiVisible((v) => !v);
      } else if (e.key === 'f' || e.key === 'F') {
        void toggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        const order: ReadingMode[] = ['webtoon', 'single', 'double'];
        const nextMode = order[(order.indexOf(settings.readingMode) + 1) % order.length];
        onUpdateSettings({ readingMode: nextMode });
      } else if (settings.readingMode !== 'webtoon') {
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          if (settings.direction === 'rtl') goPrev();
          else goNext();
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          if (settings.direction === 'rtl') goNext();
          else goPrev();
        } else if (e.key === ' ') {
          e.preventDefault();
          goNext();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.readingMode, settings.direction, goNext, goPrev, onUpdateSettings]);

  // 條漫平滑自動捲動 (requestAnimationFrame)
  useEffect(() => {
    if (!isAutoPlaying || settings.readingMode !== 'webtoon') return;
    const speed = Math.max(1, settings.autoScrollSpeed || 3);
    let rafId = 0;

    const tick = () => {
      const el = webtoonContainerRef.current;
      if (el) {
        el.scrollTop += speed * 0.55;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoPlaying, settings.readingMode, settings.autoScrollSpeed]);

  // 頁漫定時自動翻頁
  useEffect(() => {
    if (!isAutoPlaying || settings.readingMode === 'webtoon') return;
    const sec = Math.max(2, settings.autoFlipSeconds || 5);
    const timer = setInterval(() => {
      goNext();
    }, sec * 1000);
    return () => clearInterval(timer);
  }, [isAutoPlaying, settings.readingMode, settings.autoFlipSeconds, goNext]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore
    }
  };

  const handleWebtoonScroll = () => {
    const el = webtoonContainerRef.current;
    if (!el || pageRefs.current.length === 0) return;
    const containerTop = el.getBoundingClientRect().top;
    let closestIdx = 0;
    let minDist = Infinity;
    pageRefs.current.forEach((node, idx) => {
      if (!node) return;
      const dist = Math.abs(node.getBoundingClientRect().top - containerTop - 60);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    if (closestIdx !== pageIndex) {
      setPageIndex(closestIdx);
    }
  };

  const handleSendDanmaku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!danmakuInput.trim()) return;
    const item = communityService.addDanmaku(
      chapter.id,
      pageIndex,
      danmakuInput,
      '我',
      danmakuColor
    );
    setDanmakuList((prev) => [...prev, item]);
    setDanmakuInput('');
  };

  const handleSharePage = async () => {
    const url = `${window.location.origin}${window.location.pathname}?comic=${encodeURIComponent(
      comic.id
    )}&src=${encodeURIComponent(comic.sourceId)}&ch=${encodeURIComponent(
      chapter.id
    )}&page=${pageIndex + 1}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${comic.title} P.${pageNumberDisplay}`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setShareMsg(`已複製 P.${pageIndex + 1} 分享連結`);
    } catch {
      setShareMsg(`連結：${url}`);
    }
    setTimeout(() => setShareMsg(null), 2600);
  };

  // 雙頁模式配對邏輯（支援 RTL 右翻左與 LTR 左翻右）
  const visiblePages = useMemo(() => {
    if (settings.readingMode !== 'double') {
      return [pages[pageIndex]].filter(Boolean);
    }
    const first = pages[pageIndex];
    const second = pages[pageIndex + 1];
    if (!first) return [];
    if (!second) return [first];
    return settings.direction === 'rtl' ? [second, first] : [first, second];
  }, [pages, pageIndex, settings.readingMode, settings.direction]);

  const filterStyle: React.CSSProperties = {
    filter: `brightness(${settings.brightness}%) contrast(${settings.contrast}%) sepia(${settings.warmth}%)`,
  };

  const pageNumberDisplay = pageIndex + 1;
  const activePageUrl = pages[pageIndex]
    ? prefetchPipeline.getCachedUrl(comic.id, chapter.id, pages[pageIndex])
    : '';

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* 彈幕浮層 */}
      <DanmakuOverlay
        items={danmakuList}
        enabled={settings.danmakuEnabled}
        opacity={settings.danmakuOpacity}
        speedSeconds={settings.danmakuSpeed}
      />

      {/* 頂部隱藏式熱區（連點兩次觸發媽媽來了模式） */}
      <button
        type="button"
        onClick={() => {
          const now = Date.now();
          if (now - bossTapRef.current < 420) {
            onTriggerBossKey();
          }
          bossTapRef.current = now;
        }}
        className="fixed right-0 top-0 z-40 h-12 w-12 opacity-0"
        aria-label="緊急迴避隱藏連點區"
      />

      {/* 頂部浮動工具列 */}
      {uiVisible && (
        <header className="z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 px-3 py-2.5 backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl p-2 hover:bg-[var(--bg-elevated)]"
              title="離開閱讀器"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{comic.title}</div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <select
                  value={chapter.id}
                  onChange={(e) => {
                    const target = comic.chapters.find((c) => c.id === e.target.value);
                    if (target) onChangeChapter(target, 0);
                  }}
                  className="max-w-[180px] truncate bg-transparent font-medium text-amber-400 outline-none"
                >
                  {comic.chapters.map((c) => (
                    <option key={c.id} value={c.id} className="bg-zinc-900 text-zinc-100">
                      {c.title}
                    </option>
                  ))}
                </select>
                <span className="hidden sm:inline">・來源：{usedPluginName}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {fallbackNotice && (
              <span className="hidden rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300 lg:inline">
                {fallbackNotice}
              </span>
            )}
            {shareMsg && (
              <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs text-emerald-300">
                {shareMsg}
              </span>
            )}

            <button
              type="button"
              onClick={() => setImageSearchOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium hover:border-amber-400/50"
              title="框選漫畫格以圖搜圖"
            >
              <Crop className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden sm:inline">以圖搜圖</span>
            </button>

            <button
              type="button"
              onClick={handleSharePage}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 hover:border-amber-400/50"
              title="分享目前頁數連結"
            >
              <Share2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onTriggerBossKey}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
              title="媽媽來了模式 (快速鍵 Esc)"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">迴避 (Esc)</span>
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 hover:border-amber-400/50"
              title="全螢幕 (F)"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                drawerOpen
                  ? 'bg-amber-500 text-zinc-950'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
            >
              <Sliders className="h-4 w-4" />
              版面與護眼
            </button>
          </div>
        </header>
      )}

      {/* 核心閱讀畫布 */}
      <div className="relative flex-1 overflow-hidden">
        {settings.readingMode === 'webtoon' ? (
          <div
            ref={webtoonContainerRef}
            onScroll={handleWebtoonScroll}
            onClick={() => setUiVisible((v) => !v)}
            className="h-full w-full overflow-y-auto px-2 py-4"
            style={filterStyle}
          >
            <div
              className="mx-auto flex flex-col items-center"
              style={{
                width: `${settings.webtoonWidthPercent}%`,
                maxWidth: '100%',
                gap: `${settings.webtoonGap}px`,
              }}
            >
              {pages.map((p, idx) => (
                <div
                  key={`${chapter.id}-${p.index}`}
                  ref={(el) => {
                    pageRefs.current[idx] = el;
                  }}
                  className="w-full overflow-hidden rounded-sm bg-zinc-900/40 shadow"
                >
                  <img
                    src={prefetchPipeline.getCachedUrl(comic.id, chapter.id, p)}
                    alt={p.alt || `第 ${idx + 1} 頁`}
                    onError={() => {
                      setBrokenImageCount((c) => c + 1);
                      onTriggerOfflineCat();
                    }}
                    className="block h-auto w-full select-none"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="page-turn-stage relative flex h-full w-full items-center justify-center overflow-hidden p-2 sm:p-4">
            {/* 左右點擊翻頁熱區（遵循 RTL/LTR 方向） */}
            <button
              type="button"
              onClick={settings.direction === 'rtl' ? goNext : goPrev}
              className="absolute inset-y-0 left-0 z-10 w-1/4 cursor-w-resize opacity-0"
              aria-label="左側翻頁"
            />
            <button
              type="button"
              onClick={() => setUiVisible((v) => !v)}
              className="absolute inset-y-0 left-1/4 z-10 w-1/2 cursor-pointer opacity-0"
              aria-label="切換工具列顯示"
            />
            <button
              type="button"
              onClick={settings.direction === 'rtl' ? goPrev : goNext}
              className="absolute inset-y-0 right-0 z-10 w-1/4 cursor-e-resize opacity-0"
              aria-label="右側翻頁"
            />

            <div
              key={`${chapter.id}-${pageIndex}-${settings.readingMode}`}
              style={filterStyle}
              className={`flex max-h-full max-w-full items-center justify-center gap-2 ${
                settings.pageAnimation3D && flipDirection === 'next'
                  ? 'animate-flip-next'
                  : settings.pageAnimation3D && flipDirection === 'prev'
                    ? 'animate-flip-prev'
                    : ''
              }`}
            >
              {visiblePages.map((p) => (
                <img
                  key={p.index}
                  src={prefetchPipeline.getCachedUrl(comic.id, chapter.id, p)}
                  alt={p.alt || `第 ${p.index + 1} 頁`}
                  onError={() => {
                    setBrokenImageCount((c) => c + 1);
                    onTriggerOfflineCat();
                  }}
                  className={`select-none rounded-md shadow-2xl ${
                    settings.fitMode === 'height'
                      ? 'max-h-[calc(100vh-140px)] w-auto object-contain'
                      : settings.fitMode === 'width'
                        ? 'max-w-full h-auto object-contain'
                        : 'h-auto w-auto'
                  } ${settings.readingMode === 'double' ? 'max-w-[48vw]' : 'max-w-[96vw]'}`}
                />
              ))}
            </div>

            {brokenImageCount > 0 && (
              <button
                type="button"
                onClick={onTriggerOfflineCat}
                className="absolute bottom-20 z-20 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg"
              >
                偵測到 {brokenImageCount} 頁破圖・呼叫斷線貓咪救援
              </button>
            )}
          </div>
        )}

        {/* 右側版面與護眼設定抽屜 */}
        {drawerOpen && (
          <aside className="absolute right-0 top-0 z-40 h-full w-80 max-w-[92vw] overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 p-4 shadow-2xl backdrop-blur-md">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">閱讀器自訂與護眼管線</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 text-xs">
              {/* 閱讀模式 */}
              <div>
                <div className="mb-1.5 font-semibold text-[var(--text-secondary)]">閱讀模式 (M)</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['webtoon', '條漫縱向', ScrollText],
                      ['single', '單頁模式', Square],
                      ['double', '雙頁跨頁', Columns2],
                    ] as const
                  ).map(([mode, label, Icon]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateSettings({ readingMode: mode })}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2 ${
                        settings.readingMode === mode
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 閱讀方向與 3D 翻頁 */}
              {settings.readingMode !== 'webtoon' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-secondary)]">翻頁方向</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ direction: 'rtl' })}
                        className={`rounded-lg px-2.5 py-1 ${
                          settings.direction === 'rtl'
                            ? 'bg-amber-500 font-bold text-zinc-950'
                            : 'bg-[var(--bg-elevated)]'
                        }`}
                      >
                        RTL 日漫右翻左
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ direction: 'ltr' })}
                        className={`rounded-lg px-2.5 py-1 ${
                          settings.direction === 'ltr'
                            ? 'bg-amber-500 font-bold text-zinc-950'
                            : 'bg-[var(--bg-elevated)]'
                        }`}
                      >
                        LTR 左翻右
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center justify-between">
                    <span>CSS3 3D 翻頁動態感</span>
                    <input
                      type="checkbox"
                      checked={settings.pageAnimation3D}
                      onChange={(e) => onUpdateSettings({ pageAnimation3D: e.target.checked })}
                      className="accent-amber-500"
                    />
                  </label>
                </div>
              )}

              {/* 條漫寬度與間距 */}
              {settings.readingMode === 'webtoon' && (
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between">
                      <span>條漫寬度</span>
                      <span>{settings.webtoonWidthPercent}%</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={100}
                      value={settings.webtoonWidthPercent}
                      onChange={(e) =>
                        onUpdateSettings({ webtoonWidthPercent: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>頁面間距</span>
                      <span>{settings.webtoonGap}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={32}
                      value={settings.webtoonGap}
                      onChange={(e) => onUpdateSettings({ webtoonGap: Number(e.target.value) })}
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>
                </div>
              )}

              {/* 護眼濾鏡與亮度 */}
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                <div className="font-semibold text-[var(--text-secondary)]">主題與護眼濾鏡</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      ['dark', '黑夜'],
                      ['midnight', '極夜'],
                      ['sepia', '復古黃'],
                      ['light', '日間'],
                    ] as const
                  ).map(([t, label]) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: t })}
                      className={`rounded-lg py-1.5 font-medium ${
                        settings.theme === t
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-[var(--bg-elevated)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between">
                    <span>暖黃護眼濾鏡 (Sepia)</span>
                    <span>{settings.warmth}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={settings.warmth}
                    onChange={(e) => onUpdateSettings({ warmth: Number(e.target.value) })}
                    className="mt-1 w-full accent-amber-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between">
                    <span>畫面亮度</span>
                    <span>{settings.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={120}
                    value={settings.brightness}
                    onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
                    className="mt-1 w-full accent-amber-500"
                  />
                </div>
              </div>

              {/* 定時翻頁 / 自動捲動速率 */}
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="font-semibold text-[var(--text-secondary)]">自動捲動與定時翻頁</div>
                {settings.readingMode === 'webtoon' ? (
                  <div>
                    <div className="flex justify-between">
                      <span>條漫捲動速率</span>
                      <span>{settings.autoScrollSpeed || 3}x</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={settings.autoScrollSpeed || 3}
                      onChange={(e) =>
                        onUpdateSettings({ autoScrollSpeed: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>
                ) : (
                  <div>
                    <div className="flex justify-between">
                      <span>定時翻頁間隔</span>
                      <span>{settings.autoFlipSeconds || 5} 秒</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={25}
                      value={settings.autoFlipSeconds || 5}
                      onChange={(e) =>
                        onUpdateSettings({ autoFlipSeconds: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>
                )}
              </div>

              {/* 彈幕設定與預載資訊 */}
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                <label className="flex items-center justify-between font-semibold">
                  <span>即時彈幕軌道</span>
                  <input
                    type="checkbox"
                    checked={settings.danmakuEnabled}
                    onChange={(e) => onUpdateSettings({ danmakuEnabled: e.target.checked })}
                    className="accent-amber-500"
                  />
                </label>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5 text-[11px] text-[var(--text-secondary)]">
                  <div>預載管線：已快取後續 {prefetchedCount} 頁 Blob</div>
                  <div>記憶體暫存：共 {prefetchPipeline.getMemoryCachedCount()} 頁</div>
                </div>
              </div>

              {/* P2 技術凍結預留點：AI 漫畫自動上色 */}
              <div className="rounded-xl border border-dashed border-zinc-600/60 bg-[var(--bg-elevated)]/60 p-3 opacity-80">
                <div className="flex items-center justify-between font-semibold text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI 漫畫自動上色
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px]">
                    <Lock className="h-2.5 w-2.5" />
                    技術凍結中
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  依據規劃書：第一階段不租用 GPU 算力，僅保留介面預留點 (ControlNet / PyTorch)。
                </p>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* 底部翻頁與彈幕發送列 */}
      {uiVisible ? (
        <footer className="z-30 flex flex-col gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 px-3 py-2.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={settings.direction === 'rtl' ? goNext : goPrev}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 hover:border-amber-400/50"
              title="上一頁 / 方向鍵"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <input
              type="range"
              min={0}
              max={Math.max(0, pages.length - 1)}
              value={pageIndex}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setPageIndex(idx);
                if (settings.readingMode === 'webtoon') {
                  pageRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="w-28 accent-amber-500 sm:w-44"
            />

            <span className="min-w-[60px] text-center font-mono text-xs">
              {pageNumberDisplay} / {pages.length}
            </span>

            <button
              type="button"
              onClick={settings.direction === 'rtl' ? goPrev : goNext}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 hover:border-amber-400/50"
              title="下一頁 / 方向鍵"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsAutoPlaying((v) => !v)}
              className={`ml-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                isAutoPlaying
                  ? 'bg-amber-500 text-zinc-950'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
              title={settings.readingMode === 'webtoon' ? '自動向下捲動' : '定時自動翻頁'}
            >
              {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">
                {isAutoPlaying ? '暫停自動' : settings.readingMode === 'webtoon' ? '自動捲動' : '定時翻頁'}
              </span>
            </button>
          </div>

          <form onSubmit={handleSendDanmaku} className="flex flex-1 items-center gap-1.5 sm:max-w-md">
            <button
              type="button"
              onClick={() => onUpdateSettings({ danmakuEnabled: !settings.danmakuEnabled })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-xs"
              title={settings.danmakuEnabled ? '隱藏彈幕' : '顯示彈幕'}
            >
              {settings.danmakuEnabled ? (
                <Eye className="h-4 w-4 text-amber-400" />
              ) : (
                <EyeOff className="h-4 w-4 text-zinc-500" />
              )}
            </button>
            <input
              type="color"
              value={danmakuColor}
              onChange={(e) => setDanmakuColor(e.target.value)}
              className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
              title="彈幕文字顏色"
            />
            <div className="relative flex-1">
              <MessageSquarePlus className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={danmakuInput}
                onChange={(e) => setDanmakuInput(e.target.value)}
                placeholder="發送即時吐槽彈幕..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-amber-400"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
            >
              <Send className="h-3.5 w-3.5" />
              發射
            </button>
          </form>
        </footer>
      ) : (
        <button
          type="button"
          onClick={() => setUiVisible(true)}
          className="fixed bottom-4 right-4 z-30 rounded-full bg-black/60 px-3 py-1.5 text-xs text-zinc-300 backdrop-blur hover:bg-black/80"
        >
          顯示工具列 (H)
        </button>
      )}

      {/* 以圖搜圖框選視窗 */}
      {imageSearchOpen && activePageUrl && (
        <ImageSearchModal
          imageUrl={activePageUrl}
          comicTitle={comic.title}
          pageNumber={pageNumberDisplay}
          onClose={() => setImageSearchOpen(false)}
        />
      )}
    </div>
  );
};
