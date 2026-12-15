import React from 'react';
import type { DisguiseTheme } from '../../types/comic';

interface BossDisguiseOverlayProps {
  theme: DisguiseTheme;
  onSwitchTheme: (theme: DisguiseTheme) => void;
  onExit: () => void;
}

export const BossDisguiseOverlay: React.FC<BossDisguiseOverlayProps> = ({
  theme,
  onSwitchTheme,
  onExit,
}) => {
  if (theme === 'vscode') {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col bg-[#1e1e1e] font-mono text-xs text-[#cccccc]">
        {/* VS Code 頂部列 */}
        <div className="flex items-center justify-between border-b border-[#2b2b2b] bg-[#323233] px-3 py-1.5">
          <div className="flex items-center gap-4">
            <span className="font-sans font-semibold text-blue-400">Visual Studio Code</span>
            <span className="hidden text-[#9d9d9d] sm:inline">
              File &nbsp; Edit &nbsp; Selection &nbsp; View &nbsp; Go &nbsp; Run &nbsp; Terminal
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchTheme('wikipedia')}
              className="rounded bg-[#3c3c3c] px-2 py-0.5 text-[11px] hover:bg-[#4c4c4c]"
            >
              切換 Wiki 偽裝
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded bg-[#264f78] px-2 py-0.5 text-[11px] text-white hover:bg-[#316496]"
              title="或再按一次 Esc / Shift+Esc 返回"
            >
              返回 (Esc)
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* 左側 Explorer */}
          <aside className="hidden w-56 border-r border-[#2b2b2b] bg-[#252526] p-3 md:block">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#bbbbbb]">
              Explorer: DATA-STRUCTURES
            </div>
            <ul className="space-y-1 text-[#cccccc]">
              <li className="text-amber-300">▾ src/</li>
              <li className="pl-3 bg-[#37373d] py-0.5 text-white">TS btree_index.ts</li>
              <li className="pl-3 text-[#9d9d9d]">TS lru_cache.ts</li>
              <li className="pl-3 text-[#9d9d9d]">TS rasterizer.ts</li>
              <li className="text-[#9d9d9d]">▸ tests/</li>
              <li className="text-[#9d9d9d]">JSON tsconfig.json</li>
            </ul>
          </aside>

          {/* 程式碼編輯主區域 */}
          <main className="flex-1 overflow-auto bg-[#1e1e1e] p-5 leading-6">
            <div className="mb-3 border-b border-[#2b2b2b] pb-1 text-[#9d9d9d]">
              src / <span className="text-white">btree_index.ts</span>
            </div>
            <pre className="whitespace-pre-wrap text-[13px]">
              <code>
                <span className="text-[#6a9955]">// B-Tree Page Cache Eviction Algorithm (O(log n))</span>
                {'\n'}
                <span className="text-[#c586c0]">export interface</span>{' '}
                <span className="text-[#4ec9b0]">CacheNode</span>
                {'<K, V> {\n  key: K;\n  value: V;\n  lastAccessedAt: '}
                <span className="text-[#4ec9b0]">number</span>
                {';\n}\n\n'}
                <span className="text-[#c586c0]">export class</span>{' '}
                <span className="text-[#4ec9b0]">LRUBufferPool</span>
                {'<K, V> {\n  '}
                <span className="text-[#569cd6]">private readonly</span>{' '}
                {'capacity: '}
                <span className="text-[#4ec9b0]">number</span>
                {';\n  '}
                <span className="text-[#569cd6]">private</span>{' '}
                {'entries = '}
                <span className="text-[#569cd6]">new</span>{' '}
                <span className="text-[#4ec9b0]">Map</span>
                {'<K, '}
                <span className="text-[#4ec9b0]">CacheNode</span>
                {'<K, V>>();\n\n  '}
                <span className="text-[#dcdcaa]">constructor</span>
                {'(capacity = 128) {\n    this.capacity = capacity;\n  }\n\n  '}
                <span className="text-[#dcdcaa]">get</span>
                {'(key: K): V | '}
                <span className="text-[#569cd6]">undefined</span>
                {' {\n    const node = this.entries.get(key);\n    if (!node) return undefined;\n    node.lastAccessedAt = performance.now();\n    return node.value;\n  }\n}'}
              </code>
            </pre>
          </main>
        </div>

        {/* 狀態列 */}
        <footer className="flex items-center justify-between bg-[#007acc] px-3 py-1 text-[11px] text-white">
          <span>main* &nbsp; 0 Errors &nbsp; 0 Warnings</span>
          <span>Ln 24, Col 18 &nbsp; Spaces: 2 &nbsp; UTF-8 &nbsp; TypeScript</span>
        </footer>
      </div>
    );
  }

  // 預設 Wikipedia 維基百科偽裝
  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-white font-serif text-[#202122]">
      <header className="border-b border-[#a7d7f9] bg-[#f6f6f6] px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-400 bg-white font-bold">
              W
            </div>
            <div>
              <div className="text-lg font-bold tracking-wide">維基百科</div>
              <div className="font-sans text-[11px] text-zinc-600">自由的百科全書</div>
            </div>
          </div>
          <div className="flex items-center gap-2 font-sans text-xs">
            <button
              type="button"
              onClick={() => onSwitchTheme('vscode')}
              className="rounded border border-zinc-300 bg-white px-2.5 py-1 hover:bg-zinc-100"
            >
              切換 VS Code 偽裝
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-zinc-600 hover:bg-zinc-100"
            >
              離開偽裝 (Esc)
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <h1 className="border-b border-[#a2a9b1] pb-2 text-3xl font-normal">
          光柵化與數位影像取樣演算法
        </h1>
        <p className="mt-1 font-sans text-xs text-zinc-500">
          維基百科，自由的百科全書 — 電腦圖學條目
        </p>

        <div className="mt-5 space-y-4 text-[15px] leading-7">
          <p>
            <strong>光柵化（Rasterization）</strong>
            是電腦圖學中將幾何圖形（例如向量曲線或三維多邊形網格）轉換為點陣像素陣列（Pixels）的過程，
            廣泛應用於即時渲染管線、瀏覽器頁面排版合成與數位影像解碼顯示。
          </p>
          <div className="rounded border border-[#a2a9b1] bg-[#f8f9fa] p-4 font-sans text-sm">
            <div className="mb-1 font-bold">目錄</div>
            <ol className="list-decimal pl-5 text-[#0645ad]">
              <li>數學模型與掃描線轉換</li>
              <li>反鋸齒與超取樣技術</li>
              <li>記憶體快取與雙重緩衝管線</li>
              <li>參考文獻與延伸閱讀</li>
            </ol>
          </div>
          <h2 className="border-b border-[#a2a9b1] pt-3 pb-1 text-xl font-normal">
            1. 數學模型與掃描線轉換
          </h2>
          <p>
            在現代 Web 瀏覽器渲染架構中，影像解碼常搭配離線快取（IndexedDB）與非同步 Blob
            管線，以避免主執行緒在進行大規模捲動重繪（Reflow / Repaint）時發生幀率下降。常見的最佳化方式包含預先解碼後續數個視窗區塊、使用 CSS3
            硬體加速圖層合成，以及控制單次記憶體配置的上限配額。
          </p>
          <h2 className="border-b border-[#a2a9b1] pt-3 pb-1 text-xl font-normal">
            2. 記憶體快取與效能權衡
          </h2>
          <p>
            當用戶端設備效能受限時，應避免常駐型高耗能電腦視覺推論（如即時視線追蹤），改以事件驅動或低頻率輪詢取代高成本的長連線機制，藉此維持裝置續航力與系統穩定性。
          </p>
        </div>
      </main>
    </div>
  );
};
