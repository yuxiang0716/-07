import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Moon,
  Plug,
  Settings,
  ShieldAlert,
  Sun,
  User,
  WifiOff,
} from 'lucide-react';
import type {
  ChapterSummary,
  ComicDetail,
  ComicSummary,
  LibraryEntry,
  PageAsset,
  ReaderSettings,
  ReadingProgress,
  ShelfCategory,
  UserAccount,
} from './types/comic';
import type { ExternalPluginManifest } from './types/plugin';
import { PluginManager } from './plugins/PluginManager';
import { MockMangaSource } from './plugins/mockSource';
import { LocalArchiveSource } from './plugins/localArchiveSource';
import {
  FallbackBackupSource,
  createExternalPluginFromManifest,
} from './plugins/externalScriptSource';
import { storageService } from './services/storageService';
import { syncService } from './services/syncService';
import { communityService } from './services/communityService';
import { LibraryView } from './components/library/LibraryView';
import { ComicDetailView } from './components/detail/ComicDetailView';
import { ReaderView } from './components/reader/ReaderView';
import { BossDisguiseOverlay } from './components/protection/BossDisguiseOverlay';
import { AdultGateModal } from './components/protection/AdultGateModal';
import { AntiAddictionModal } from './components/protection/AntiAddictionModal';
import { OfflineCatModal } from './components/protection/OfflineCatModal';
import { SettingsHubModal } from './components/settings/SettingsHubModal';

export function App() {
  // 初始化模組化外掛管理器（只建立一次）
  const localSourceRef = useRef(new LocalArchiveSource());
  const backupSourceRef = useRef(new FallbackBackupSource());
  const pluginManagerRef = useRef<PluginManager | null>(null);

  if (!pluginManagerRef.current) {
    const pm = new PluginManager();
    pm.register(localSourceRef.current);
    pm.register(new MockMangaSource());
    pm.register(backupSourceRef.current);

    // 載入儲存的外部外掛
    for (const m of storageService.getExternalManifests()) {
      try {
        pm.register(createExternalPluginFromManifest(m));
      } catch {
        // 忽略無效腳本
      }
    }

    // 套用使用者設定的優先級與開關
    const prefs = storageService.getPluginPrefs();
    for (const [id, pref] of Object.entries(prefs)) {
      pm.setPriority(id, pref.priority);
      pm.setEnabled(id, pref.enabled);
    }

    pluginManagerRef.current = pm;
  }

  const pluginManager = pluginManagerRef.current;

  const [settings, setSettings] = useState<ReaderSettings>(() => storageService.getSettings());
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>(() =>
    storageService.getAllProgress()
  );
  const [libraryMap, setLibraryMap] = useState<Record<string, LibraryEntry>>(() =>
    storageService.getLibraryEntries()
  );
  const [userRatings, setUserRatings] = useState<Record<string, number>>(() =>
    communityService.getUserRatings()
  );
  const [account, setAccount] = useState<UserAccount | null>(() => syncService.getAccount());

  const [comics, setComics] = useState<ComicSummary[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>('all');
  const [pluginVersion, setPluginVersion] = useState(0);
  const [backupSimulateFail, setBackupSimulateFail] = useState(false);

  // 頁面狀態
  const [activeDetail, setActiveDetail] = useState<ComicDetail | null>(null);
  const [readerState, setReaderState] = useState<{
    comic: ComicDetail;
    chapter: ChapterSummary;
    pages: PageAsset[];
    initialPageIndex: number;
    usedPluginName: string;
    fallbackNotice: string | null;
  } | null>(null);

  // 防護與彈窗狀態
  const [bossModeActive, setBossModeActive] = useState(false);
  const [pendingNsfwAction, setPendingNsfwAction] = useState<{
    comicTitle: string;
    proceed: () => void;
  } | null>(null);
  const [offlineModalReason, setOfflineModalReason] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [antiAddictionTriggered, setAntiAddictionTriggered] = useState(false);
  const [readingElapsedMinutes, setReadingElapsedMinutes] = useState(0);

  // 套用主題 CSS Variable
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      storageService.saveSettings(next);
      return next;
    });
  }, []);

  // 載入外掛漫畫列表
  const refreshComics = useCallback(
    async (query = '') => {
      const filter = selectedSourceId === 'all' ? undefined : selectedSourceId;
      if (query.trim()) {
        const list = await pluginManager.searchAll(query, filter);
        setComics(list);
      } else {
        const { comics: list } = await pluginManager.aggregatePopular(filter);
        setComics(list);
      }
    },
    [pluginManager, selectedSourceId]
  );

  useEffect(() => {
    void refreshComics();
  }, [refreshComics, pluginVersion]);

  // 監聽斷線事件 -> 觸發貓咪輪播安撫
  useEffect(() => {
    const onOffline = () => {
      setIsOnline(false);
      setOfflineModalReason('瀏覽器偵測到網路已中斷 (navigator.onLine = false)');
    };
    const onOnline = () => {
      setIsOnline(true);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  // 全域 Esc 緊急迴避 & / 搜尋快捷鍵
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setBossModeActive((v) => !v);
      } else if (
        e.key === '/' &&
        !(document.activeElement instanceof HTMLInputElement) &&
        !(document.activeElement instanceof HTMLTextAreaElement)
      ) {
        const input = document.getElementById('library-search-input');
        if (input) {
          e.preventDefault();
          input.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // 防沉迷閱讀計時器
  useEffect(() => {
    if (!readerState || settings.antiAddictionMinutes <= 0 || antiAddictionTriggered) {
      return;
    }
    const interval = setInterval(() => {
      setReadingElapsedMinutes((m) => {
        const next = m + 1;
        if (next >= settings.antiAddictionMinutes) {
          setAntiAddictionTriggered(true);
        }
        return next;
      });
    }, 60_000);
    return () => clearInterval(interval);
  }, [readerState, settings.antiAddictionMinutes, antiAddictionTriggered]);

  // 檢查 18+ 分級鎖定
  const guardAdultContent = useCallback(
    (isNsfw: boolean | undefined, comicTitle: string, proceed: () => void) => {
      if (isNsfw && !storageService.isAdultVerified()) {
        setPendingNsfwAction({ comicTitle, proceed });
        return;
      }
      proceed();
    },
    []
  );

  // 開啟漫畫詳情頁
  const handleOpenComic = useCallback(
    async (summary: ComicSummary) => {
      const openTask = async () => {
        const res = await pluginManager.getComicDetailWithFallback(
          summary.id,
          summary.sourceId
        );
        setActiveDetail(res.data);
      };
      guardAdultContent(summary.isNsfw, summary.title, () => {
        void openTask();
      });
    },
    [pluginManager, guardAdultContent]
  );

  // 進入閱讀器
  const handleStartRead = useCallback(
    async (comic: ComicDetail, chapter: ChapterSummary, pageIndex = 0) => {
      const launch = async () => {
        const res = await pluginManager.getChapterPagesWithFallback(
          comic.id,
          chapter.id,
          comic.sourceId
        );
        const fallbackNotice =
          res.failedAttempts.length > 0
            ? `已自動 Fallback 切換至「${res.usedPluginName}」`
            : null;

        // 若作品指定預設閱讀方式，於首次開啟自動對齊
        if (comic.defaultMode || comic.defaultDirection) {
          updateSettings({
            readingMode: comic.defaultMode ?? settings.readingMode,
            direction: comic.defaultDirection ?? settings.direction,
          });
        }

        setReaderState({
          comic,
          chapter,
          pages: res.data,
          initialPageIndex: pageIndex,
          usedPluginName: res.usedPluginName,
          fallbackNotice,
        });
      };

      guardAdultContent(comic.isNsfw, comic.title, () => {
        void launch();
      });
    },
    [pluginManager, guardAdultContent, updateSettings, settings.readingMode, settings.direction]
  );

  // 從書庫卡片直接快速閱讀
  const handleQuickRead = useCallback(
    async (summary: ComicSummary) => {
      const res = await pluginManager.getComicDetailWithFallback(summary.id, summary.sourceId);
      const detail = res.data;
      const saved = progressMap[detail.id];
      const targetCh =
        detail.chapters.find((c) => c.id === saved?.chapterId) ?? detail.chapters[0];
      if (!targetCh) return;
      await handleStartRead(detail, targetCh, saved?.pageIndex ?? 0);
    },
    [pluginManager, progressMap, handleStartRead]
  );

  // Deep Linking URL 解析 (?comic=...&src=...&ch=...&page=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const comicId = params.get('comic');
    if (!comicId) return;
    const srcId = params.get('src') ?? undefined;
    const chId = params.get('ch');
    const pageParam = Math.max(0, (Number(params.get('page')) || 1) - 1);

    pluginManager
      .getComicDetailWithFallback(comicId, srcId)
      .then((res) => {
        const detail = res.data;
        setActiveDetail(detail);
        const targetCh =
          detail.chapters.find((c) => c.id === chId) ?? detail.chapters[0];
        if (targetCh) {
          void handleStartRead(detail, targetCh, pageParam);
        }
      })
      .catch(() => {
        // 找不到深層連結作品則保持於首頁
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 本機 CBZ / 資料夾匯入
  const handleImportLocalFiles = async (files: FileList | File[]) => {
    const detail = await localSourceRef.current.importFiles(files);
    setPluginVersion((v) => v + 1);
    setActiveDetail(detail);
  };

  // 書庫分類切換
  const handleToggleLibrary = (
    comic: ComicSummary,
    category: Exclude<ShelfCategory, 'all'>
  ) => {
    if (libraryMap[comic.id]) {
      storageService.removeLibraryEntry(comic.id);
    } else {
      storageService.saveLibraryEntry({
        comic,
        category,
        customTags: [],
        addedAt: Date.now(),
      });
    }
    setLibraryMap(storageService.getLibraryEntries());
  };

  // 外掛管理回調
  const persistPluginPrefs = () => {
    const prefs: Record<string, { enabled: boolean; priority: number }> = {};
    for (const p of pluginManager.getAll()) {
      prefs[p.id] = { enabled: p.enabled, priority: p.priority };
    }
    storageService.savePluginPrefs(prefs);
    setPluginVersion((v) => v + 1);
  };

  const handleRegisterExternalPlugin = (manifest: ExternalPluginManifest) => {
    const plugin = createExternalPluginFromManifest(manifest);
    pluginManager.register(plugin);
    const current = storageService.getExternalManifests().filter((m) => m.id !== manifest.id);
    storageService.saveExternalManifests([...current, manifest]);
    persistPluginPrefs();
  };

  const handleRemoveExternalPlugin = (pluginId: string) => {
    pluginManager.unregister(pluginId);
    const current = storageService.getExternalManifests().filter((m) => m.id !== pluginId);
    storageService.saveExternalManifests(current);
    persistPluginPrefs();
  };

  const handleSaveProgress = useCallback(
    (pageIndex: number, totalPages: number, scrollPercent: number) => {
      if (!readerState) return;
      const record: ReadingProgress = {
        comicId: readerState.comic.id,
        sourceId: readerState.comic.sourceId,
        chapterId: readerState.chapter.id,
        chapterTitle: readerState.chapter.title,
        pageIndex,
        totalPages,
        scrollPercent,
        updatedAt: Date.now(),
      };
      storageService.saveProgress(record);
      setProgressMap((prev) => ({ ...prev, [record.comicId]: record }));
    },
    [readerState]
  );

  const allPlugins = useMemo(() => {
    void pluginVersion;
    return pluginManager.getAll();
  }, [pluginManager, pluginVersion]);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* 頂部導覽列（閱讀器全螢幕開啟時自動讓位） */}
      {!readerState && (
        <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setActiveDetail(null)}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <div className="text-base font-extrabold tracking-tight">MekuriFlow</div>
                <div className="hidden text-[11px] text-[var(--text-secondary)] sm:block">
                  模組化 PWA 漫畫閱讀器・外掛解耦版
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2">
              {!isOnline && (
                <button
                  type="button"
                  onClick={() => setOfflineModalReason('目前處於離線狀態')}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-300"
                >
                  <WifiOff className="h-3.5 w-3.5" />
                  離線中
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    theme:
                      settings.theme === 'dark'
                        ? 'sepia'
                        : settings.theme === 'sepia'
                          ? 'light'
                          : 'dark',
                  })
                }
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 hover:border-amber-400/50"
                title={`切換主題（目前：${settings.theme}）`}
              >
                {settings.theme === 'light' ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : (
                  <Moon className="h-4 w-4 text-amber-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setBossModeActive(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
                title="按下 Esc 鍵一秒偽裝畫面"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">媽媽來了 (Esc)</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold transition hover:border-amber-400/50"
              >
                <Plug className="h-3.5 w-3.5 text-amber-400" />
                <span>外掛與設定 ({allPlugins.filter((p) => p.enabled).length})</span>
                {account ? (
                  <User className="ml-1 h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Settings className="ml-1 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* 主內容視圖 */}
      <main>
        {activeDetail ? (
          <ComicDetailView
            comic={activeDetail}
            progress={progressMap[activeDetail.id]}
            libraryEntry={libraryMap[activeDetail.id]}
            translateTargetLang={settings.translateTargetLang}
            onBack={() => setActiveDetail(null)}
            onStartRead={(ch, pageIdx) => void handleStartRead(activeDetail, ch, pageIdx)}
            onUpdateShelf={(category, customTags) => {
              const { chapters: _c, ...summary } = activeDetail;
              storageService.saveLibraryEntry({
                comic: summary,
                category,
                customTags,
                addedAt: libraryMap[activeDetail.id]?.addedAt ?? Date.now(),
              });
              setLibraryMap(storageService.getLibraryEntries());
            }}
            onRemoveFromShelf={() => {
              storageService.removeLibraryEntry(activeDetail.id);
              setLibraryMap(storageService.getLibraryEntries());
            }}
            onRatingChange={(score) =>
              setUserRatings((prev) => ({ ...prev, [activeDetail.id]: score }))
            }
          />
        ) : (
          <LibraryView
            comics={comics}
            plugins={allPlugins}
            progressMap={progressMap}
            libraryMap={libraryMap}
            userRatings={userRatings}
            selectedSourceId={selectedSourceId}
            onSelectSourceId={setSelectedSourceId}
            onSearch={(q) => void refreshComics(q)}
            onOpenComic={(c) => void handleOpenComic(c)}
            onQuickRead={(c) => void handleQuickRead(c)}
            onImportLocalFiles={handleImportLocalFiles}
            onToggleLibrary={handleToggleLibrary}
            onTriggerOfflineCatDemo={() =>
              setOfflineModalReason('手動觸發斷線安撫預覽（模擬破圖或無網路狀態）')
            }
          />
        )}
      </main>

      {/* 核心閱讀器視圖 */}
      {readerState && (
        <ReaderView
          comic={readerState.comic}
          chapter={readerState.chapter}
          pages={readerState.pages}
          initialPageIndex={readerState.initialPageIndex}
          settings={settings}
          usedPluginName={readerState.usedPluginName}
          fallbackNotice={readerState.fallbackNotice}
          onUpdateSettings={updateSettings}
          onChangeChapter={(ch, idx) => void handleStartRead(readerState.comic, ch, idx)}
          onSaveProgress={handleSaveProgress}
          onBack={() => setReaderState(null)}
          onTriggerBossKey={() => setBossModeActive(true)}
          onTriggerOfflineCat={() =>
            setOfflineModalReason('圖片載入異常或處於離線狀態，已切換安撫模式')
          }
        />
      )}

      {/* 媽媽來了模式偽裝層 */}
      {bossModeActive && (
        <BossDisguiseOverlay
          theme={settings.disguiseTheme}
          onSwitchTheme={(t) => updateSettings({ disguiseTheme: t })}
          onExit={() => setBossModeActive(false)}
        />
      )}

      {/* 18+ 防護確認彈窗 */}
      {pendingNsfwAction && (
        <AdultGateModal
          comicTitle={pendingNsfwAction.comicTitle}
          onConfirm={() => {
            storageService.setAdultVerified(true);
            const run = pendingNsfwAction.proceed;
            setPendingNsfwAction(null);
            run();
          }}
          onCancel={() => setPendingNsfwAction(null)}
        />
      )}

      {/* 防沉迷強制休息遮罩 */}
      {antiAddictionTriggered && (
        <AntiAddictionModal
          readingMinutes={Math.max(1, readingElapsedMinutes)}
          onUnlock={() => {
            setAntiAddictionTriggered(false);
            setReadingElapsedMinutes(0);
          }}
        />
      )}

      {/* 斷線安撫貓咪輪播 */}
      {offlineModalReason && (
        <OfflineCatModal
          reason={offlineModalReason}
          onRetry={() => {
            setIsOnline(navigator.onLine);
            if (navigator.onLine) {
              setOfflineModalReason(null);
            }
          }}
          onClose={() => setOfflineModalReason(null)}
        />
      )}

      {/* 外掛、同步、快取與防護設定中心 */}
      {settingsOpen && (
        <SettingsHubModal
          settings={settings}
          plugins={allPlugins}
          account={account}
          backupSimulateFail={backupSimulateFail}
          onToggleBackupFail={(fail) => {
            backupSourceRef.current.simulateFailure = fail;
            setBackupSimulateFail(fail);
          }}
          onUpdateSettings={updateSettings}
          onChangePluginPriority={(id, prio) => {
            pluginManager.setPriority(id, prio);
            persistPluginPrefs();
          }}
          onTogglePluginEnabled={(id, en) => {
            pluginManager.setEnabled(id, en);
            persistPluginPrefs();
          }}
          onRegisterExternalPlugin={handleRegisterExternalPlugin}
          onRemoveExternalPlugin={handleRemoveExternalPlugin}
          onAccountChange={setAccount}
          onDataImported={() => {
            setSettings(storageService.getSettings());
            setProgressMap(storageService.getAllProgress());
            setLibraryMap(storageService.getLibraryEntries());
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
