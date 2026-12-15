import React, { useEffect, useState } from 'react';
import {
  Activity,
  Cloud,
  Database,
  Download,
  Eye,
  FlaskConical,
  LogOut,
  Plug,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import type { DisguiseTheme, ReaderSettings, UserAccount } from '../../types/comic';
import type { ComicSourcePlugin, ExternalPluginManifest } from '../../types/plugin';
import { idbCacheService, storageService } from '../../services/storageService';
import { syncService } from '../../services/syncService';

interface SettingsHubModalProps {
  settings: ReaderSettings;
  plugins: ComicSourcePlugin[];
  account: UserAccount | null;
  backupSimulateFail: boolean;
  onToggleBackupFail: (fail: boolean) => void;
  onUpdateSettings: (patch: Partial<ReaderSettings>) => void;
  onChangePluginPriority: (pluginId: string, priority: number) => void;
  onTogglePluginEnabled: (pluginId: string, enabled: boolean) => void;
  onRegisterExternalPlugin: (manifest: ExternalPluginManifest) => void;
  onRemoveExternalPlugin: (pluginId: string) => void;
  onAccountChange: (acc: UserAccount | null) => void;
  onDataImported: () => void;
  onClose: () => void;
}

const SAMPLE_INLINE_SCRIPT = `// 回傳符合 ComicSourcePlugin 的方法即可無縫接入閱讀器！
return {
  async getPopular() {
    return [{
      id: "custom-demo-1",
      sourceId: manifest.id,
      title: "自訂爬蟲測試作品",
      author: "開發者外掛",
      coverUrl: "https://placehold.co/320x440/18181b/f59e0b?text=Custom+Plugin",
      tags: ["自訂爬蟲", "外掛介面"],
      status: "ongoing",
      updatedAt: "2026-12-15",
      description: "由外部外掛腳本動態產生的測試漫畫項目"
    }];
  },
  async search(q) { return this.getPopular(); }
};`;

export const SettingsHubModal: React.FC<SettingsHubModalProps> = ({
  settings,
  plugins,
  account,
  backupSimulateFail,
  onToggleBackupFail,
  onUpdateSettings,
  onChangePluginPriority,
  onTogglePluginEnabled,
  onRegisterExternalPlugin,
  onRemoveExternalPlugin,
  onAccountChange,
  onDataImported,
  onClose,
}) => {
  const [tab, setTab] = useState<'plugins' | 'account' | 'storage' | 'safety'>('plugins');
  const [healthMap, setHealthMap] = useState<
    Record<string, { ok: boolean; latencyMs: number; message?: string }>
  >({});

  // 外掛新增表單
  const [extId, setExtId] = useState('my-web-crawler');
  const [extName, setExtName] = useState('社團自製網頁爬蟲');
  const [extUrl, setExtUrl] = useState('');
  const [extScript, setExtScript] = useState(SAMPLE_INLINE_SCRIPT);
  const [pluginMsg, setPluginMsg] = useState<string | null>(null);

  // 帳號與同步
  const [loginName, setLoginName] = useState('社團開發者');
  const [loginEmail, setLoginEmail] = useState('dev@mekuri.club');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  // 快取狀態
  const [cacheStats, setCacheStats] = useState({ itemCount: 0, totalBytes: 0 });
  const [adultVerified, setAdultVerified] = useState(() => storageService.isAdultVerified());

  useEffect(() => {
    void idbCacheService.getStats().then(setCacheStats);
  }, []);

  const runHealthChecks = async () => {
    const next: Record<string, { ok: boolean; latencyMs: number; message?: string }> = {};
    for (const p of plugins) {
      if (p.healthCheck) {
        next[p.id] = await p.healthCheck();
      } else {
        next[p.id] = { ok: true, latencyMs: 10, message: '無健康檢查鉤子' };
      }
    }
    setHealthMap(next);
  };

  const handleAddPlugin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extId.trim() || !extName.trim()) return;
    try {
      onRegisterExternalPlugin({
        id: extId.trim(),
        name: extName.trim(),
        version: '0.1.0',
        priority: 75,
        scriptUrl: extUrl.trim() || undefined,
        inlineScript: extScript.trim() || undefined,
      });
      setPluginMsg(`已成功掛載外掛「${extName}」！`);
      setTimeout(() => setPluginMsg(null), 3000);
    } catch (err) {
      setPluginMsg(err instanceof Error ? err.message : '外掛語法錯誤');
    }
  };

  const handleExportSnapshot = () => {
    const payload = syncService.buildSyncPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mekuriflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSyncMsg('已匯出本機進度與書庫備份 JSON！');
  };

  const handleImportSnapshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = syncService.importSnapshot(text);
      onDataImported();
      setSyncMsg(`已還原 ${res.progressCount} 筆閱讀進度與 ${res.libraryCount} 筆書庫資料！`);
    } catch {
      setSyncMsg('匯入失敗：JSON 格式不正確');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold">系統設定、外掛架構與防護中心</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              對應企畫書：外掛解耦、優先級 Fallback、多端同步與 PoC 實驗室
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 px-6 py-2.5 text-xs font-semibold">
          {(
            [
              ['plugins', '爬蟲外掛與優先級', Plug],
              ['account', '帳號與多端同步', Cloud],
              ['storage', '快取配額與 PWA', Database],
              ['safety', '防護模式與 PoC', ShieldCheck],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
                tab === id
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'plugins' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">已註冊資料源外掛（依優先級權重排序）</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    權重越高越優先呼叫；主來源失敗時，PluginManager 會自動切換到次要來源 (Fallback)。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void runHealthChecks()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-amber-400/50"
                >
                  <Activity className="h-3.5 w-3.5 text-emerald-400" />
                  執行健康檢查
                </button>
              </div>

              <div className="space-y-2.5">
                {plugins.map((p) => {
                  const health = healthMap[p.id];
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">{p.name}</span>
                          <span className="rounded bg-black/30 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                            {p.id} v{p.version}
                          </span>
                          <span className="rounded bg-zinc-700/50 px-2 py-0.5 text-[10px]">
                            {p.kind}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">{p.description}</p>
                        {health && (
                          <p
                            className={`mt-1 text-[11px] ${
                              health.ok ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            狀態：{health.message} ({health.latencyMs}ms)
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {p.id === 'backup-mirror' && (
                          <label className="inline-flex items-center gap-1 text-xs text-rose-300">
                            <input
                              type="checkbox"
                              checked={backupSimulateFail}
                              onChange={(e) => onToggleBackupFail(e.target.checked)}
                              className="accent-rose-500"
                            />
                            模擬逾時失敗
                          </label>
                        )}

                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-[var(--text-secondary)]">權重</span>
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={p.priority}
                            onChange={(e) =>
                              onChangePluginPriority(p.id, Number(e.target.value) || 1)
                            }
                            className="w-16 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1 text-center font-mono outline-none"
                          />
                        </div>

                        <label className="inline-flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={p.enabled}
                            onChange={(e) => onTogglePluginEnabled(p.id, e.target.checked)}
                            className="accent-amber-500"
                          />
                          啟用
                        </label>

                        {p.kind === 'external-script' && (
                          <button
                            type="button"
                            onClick={() => onRemoveExternalPlugin(p.id)}
                            className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                            title="移除外部外掛"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 註冊自製爬蟲外掛表單 */}
              <form
                onSubmit={handleAddPlugin}
                className="space-y-3 rounded-2xl border border-dashed border-amber-500/40 bg-[var(--bg-primary)]/40 p-4"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Plus className="h-4 w-4" />
                  掛載自製網頁爬蟲外掛（對接 ComicSourcePlugin 介面）
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={extId}
                    onChange={(e) => setExtId(e.target.value)}
                    placeholder="外掛 ID (英文)"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    value={extName}
                    onChange={(e) => setExtName(e.target.value)}
                    placeholder="顯示名稱"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    value={extUrl}
                    onChange={(e) => setExtUrl(e.target.value)}
                    placeholder="選填：遠端腳本 URL"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs outline-none focus:border-amber-400"
                  />
                </div>
                <textarea
                  rows={5}
                  value={extScript}
                  onChange={(e) => setExtScript(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-zinc-950 p-3 font-mono text-xs text-emerald-300 outline-none focus:border-amber-400"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-secondary)]">
                    可直接點「註冊掛載測試」體驗動態外掛熱插拔。
                  </span>
                  <button
                    type="submit"
                    className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                  >
                    註冊掛載外掛
                  </button>
                </div>
                {pluginMsg && (
                  <p className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs text-amber-300">
                    {pluginMsg}
                  </p>
                )}
              </form>
            </div>
          )}

          {tab === 'account' && (
            <div className="space-y-5">
              {account ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-bold">{account.username}</div>
                        <div className="text-xs text-[var(--text-secondary)]">{account.email}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = syncService.simulateCloudSync();
                          onAccountChange(updated);
                          setSyncMsg('已透過 JWT Adapter 同步書庫與閱讀進度！');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        立即同步進度
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          syncService.logout();
                          onAccountChange(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/15"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        登出
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 break-all rounded-xl bg-black/30 p-2.5 font-mono text-[10px] text-zinc-400">
                    JWT Token (Demo): {account.token}
                  </div>
                  {account.lastSyncAt && (
                    <p className="mt-2 text-xs text-emerald-300">
                      最近同步：{new Date(account.lastSyncAt).toLocaleString('zh-TW')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                  <h3 className="text-sm font-bold">登入雲端同步帳號（MVP JWT 介面示範）</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    目前採本機 JWT 模擬模式；後端 REST API 上線後可直接串接 CloudSyncAdapter。
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder="使用者名稱"
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none"
                    />
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="電子信箱"
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const acc = syncService.loginMock(loginName, loginEmail);
                      onAccountChange(acc);
                      setSyncMsg('登入成功，已建立 JWT 同步工作階段！');
                    }}
                    className="mt-3 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                  >
                    登入並啟用多端同步
                  </button>
                </div>
              )}

              {/* JSON 匯出與匯入備份 */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                <h3 className="text-sm font-bold">跨裝置離線 JSON 進度備份與還原</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  可將書庫清單、閱讀頁數與護眼設定匯出為 JSON 檔，於另一台設備匯入接續閱讀。
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportSnapshot}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold hover:border-amber-400/50"
                  >
                    <Download className="h-4 w-4 text-amber-400" />
                    匯出 JSON 備份
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold hover:border-amber-400/50">
                    <Upload className="h-4 w-4 text-sky-400" />
                    匯入 JSON 還原
                    <input
                      type="file"
                      accept="application/json"
                      onChange={(e) => void handleImportSnapshot(e)}
                      className="hidden"
                    />
                  </label>
                </div>
                {syncMsg && <p className="mt-3 text-xs text-amber-300">{syncMsg}</p>}
              </div>
            </div>
          )}

          {tab === 'storage' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                <h3 className="text-sm font-bold">IndexedDB 圖片快取管線與配額上限</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  注意：瀏覽器可能在磁碟空間不足時自動清理 IndexedDB，此處提供 LRU 上限保護與手動清理。
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-[var(--bg-primary)] p-3.5">
                    <div className="text-xs text-[var(--text-secondary)]">已快取頁面數量</div>
                    <div className="mt-1 font-mono text-2xl font-bold text-amber-400">
                      {cacheStats.itemCount} 頁
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--bg-primary)] p-3.5">
                    <div className="text-xs text-[var(--text-secondary)]">佔用空間 / 設定上限</div>
                    <div className="mt-1 font-mono text-2xl font-bold">
                      {(cacheStats.totalBytes / (1024 * 1024)).toFixed(2)} / {settings.cacheLimitMB} MB
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs">
                    <span>離線快取容量上限 (LRU 自動回收)</span>
                    <span className="font-mono">{settings.cacheLimitMB} MB</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={500}
                    step={10}
                    value={settings.cacheLimitMB}
                    onChange={(e) => onUpdateSettings({ cacheLimitMB: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-amber-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await idbCacheService.clearAll();
                    setCacheStats({ itemCount: 0, totalBytes: 0 });
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  清空 IndexedDB 圖片快取
                </button>
              </div>
            </div>
          )}

          {tab === 'safety' && (
            <div className="space-y-5">
              {/* 媽媽來了模式偽裝樣式 */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                <h3 className="text-sm font-bold">媽媽來了模式（緊急迴避偽裝設定）</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  在任何頁面按下 <kbd className="rounded bg-black/40 px-1.5 py-0.5 font-mono">Esc</kbd>{' '}
                  鍵可 1 秒全螢幕覆蓋偽裝頁。
                </p>
                <div className="mt-3 flex gap-2.5">
                  {(
                    [
                      ['wikipedia', '假 Wikipedia 學術條目'],
                      ['vscode', '假 VS Code 程式碼編輯器'],
                    ] as Array<[DisguiseTheme, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdateSettings({ disguiseTheme: val })}
                      className={`rounded-xl border px-4 py-2 text-xs font-semibold ${
                        settings.disguiseTheme === val
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 防沉迷設定 + 18+ 重置 */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                  <h3 className="text-sm font-bold">防沉迷強制休息計時器</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    連續閱讀達指定時間將彈出全螢幕休息遮罩。
                  </p>
                  <select
                    value={settings.antiAddictionMinutes}
                    onChange={(e) =>
                      onUpdateSettings({ antiAddictionMinutes: Number(e.target.value) })
                    }
                    className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs outline-none"
                  >
                    <option value={0}>關閉計時器</option>
                    <option value={1}>1 分鐘（快速測試模式）</option>
                    <option value={15}>15 分鐘</option>
                    <option value={30}>30 分鐘（標準建議）</option>
                    <option value={60}>60 分鐘</option>
                  </select>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
                  <h3 className="text-sm font-bold">18+ 成人防護狀態與翻譯目標語系</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    目前年齡確認狀態：{adultVerified ? '已確認滿 18 歲' : '未確認（開啟分級作品將彈窗）'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        storageService.setAdultVerified(false);
                        setAdultVerified(false);
                      }}
                      className="rounded-xl border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                    >
                      重置 18+ 確認鎖定
                    </button>
                    <select
                      value={settings.translateTargetLang}
                      onChange={(e) =>
                        onUpdateSettings({
                          translateTargetLang: e.target.value as 'zh-TW' | 'en' | 'ja',
                        })
                      }
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="zh-TW">評論翻譯：繁體中文</option>
                      <option value="en">評論翻譯：English</option>
                      <option value="ja">評論翻譯：日本語</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* P2 PoC 實驗室：眼球追蹤 */}
              <div className="rounded-2xl border border-dashed border-sky-500/40 bg-sky-500/5 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-sky-400" />
                    <h3 className="text-sm font-bold text-sky-300">
                      前瞻 PoC 實驗室：眼球追蹤翻頁 (WebGazer / OpenCV)
                    </h3>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={settings.eyeTrackingPoCEnabled}
                      onChange={(e) =>
                        onUpdateSettings({ eyeTrackingPoCEnabled: e.target.checked })
                      }
                      className="accent-sky-400"
                    />
                    實驗開啟
                  </label>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  遵循核心限制：嚴禁預設常駐以免低階裝置耗電與效能過載。僅作為獨立實驗 PoC 開關預留。
                </p>
                {settings.eyeTrackingPoCEnabled && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-black/30 p-3 text-xs text-sky-200">
                    <Eye className="h-4 w-4 shrink-0 text-sky-400" />
                    <span>
                      PoC 驗證環境已就緒：可於獨立倉庫載入 WebGazer.js 校準 9 點視線座標（未要求攝影機權限以保護隱私）。
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
