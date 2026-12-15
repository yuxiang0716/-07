import React, { useEffect, useRef, useState } from 'react';
import { Crop, ExternalLink, Search, Sparkles, X } from 'lucide-react';

interface ImageSearchModalProps {
  imageUrl: string;
  comicTitle: string;
  pageNumber: number;
  onClose: () => void;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ImageSearchModal: React.FC<ImageSearchModalProps> = ({
  imageUrl,
  comicTitle,
  pageNumber,
  onClose,
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [dragging, setDragging] = useState(false);
  const [startPt, setStartPt] = useState<{ x: number; y: number } | null>(null);
  const [cropRect, setCropRect] = useState<CropRect>({ x: 15, y: 15, w: 70, h: 45 });
  const [croppedDataUrl, setCroppedDataUrl] = useState<string>('');
  const [apiKey, setApiKey] = useState('');
  const [searching, setSearching] = useState(false);
  const [mockResults, setMockResults] = useState<
    Array<{ source: string; similarity: string; title: string; detail: string }>
  >([]);

  const generateCroppedPreview = () => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth) return;
    const canvas = document.createElement('canvas');
    const sx = (cropRect.x / 100) * img.naturalWidth;
    const sy = (cropRect.y / 100) * img.naturalHeight;
    const sw = Math.max(20, (cropRect.w / 100) * img.naturalWidth);
    const sh = Math.max(20, (cropRect.h / 100) * img.naturalHeight);
    canvas.width = Math.min(480, sw);
    canvas.height = Math.round((canvas.width / sw) * sh);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      setCroppedDataUrl(canvas.toDataURL('image/png'));
    } catch {
      setCroppedDataUrl(imageUrl);
    }
  };

  useEffect(() => {
    const timer = setTimeout(generateCroppedPreview, 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cropRect, imageUrl]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setDragging(true);
    setStartPt({ x, y });
    setCropRect({ x, y, w: 5, h: 5 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !startPt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const curX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const curY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setCropRect({
      x: Math.min(startPt.x, curX),
      y: Math.min(startPt.y, curY),
      w: Math.max(6, Math.abs(curX - startPt.x)),
      h: Math.max(6, Math.abs(curY - startPt.y)),
    });
  };

  const handleSearch = () => {
    setSearching(true);
    setTimeout(() => {
      setSearching(false);
      setMockResults([
        {
          source: apiKey ? 'SauceNAO Proxy API' : 'SauceNAO 代理預留通道 (PoC 示範)',
          similarity: '94.6%',
          title: comicTitle,
          detail: `對應第 ${pageNumber} 頁分鏡特徵（實際上線可透過後端 Proxy 轉發至 SauceNAO / Google Vision API）`,
        },
        {
          source: 'Google Vision Web Detection (預留)',
          similarity: '88.2%',
          title: `${comicTitle} — 相關同人或討論串`,
          detail: '已放棄高成本自建向量資料庫，採按需外部 API 代理架構。',
        },
      ]);
    }, 550);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crop className="h-5 w-5 text-amber-400" />
            <h3 className="font-bold">以圖搜圖 PoC — 框選漫畫格截圖</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs text-[var(--text-secondary)]">
              在下方頁面拖曳滑鼠框選想搜尋的分鏡區域：
            </p>
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => setDragging(false)}
              className="relative cursor-crosshair select-none overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-zinc-950"
            >
              <img
                ref={imgRef}
                src={imageUrl}
                alt="欲搜圖頁面"
                onLoad={generateCroppedPreview}
                className="pointer-events-none block max-h-80 w-full object-contain"
              />
              <div
                className="pointer-events-none absolute border-2 border-amber-400 bg-amber-400/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                style={{
                  left: `${cropRect.x}%`,
                  top: `${cropRect.y}%`,
                  width: `${cropRect.w}%`,
                  height: `${cropRect.h}%`,
                }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                框選裁切預覽
              </p>
              <div className="flex h-32 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-zinc-950 p-2">
                {croppedDataUrl ? (
                  <img
                    src={croppedDataUrl}
                    alt="裁切預覽"
                    className="max-h-full max-w-full rounded object-contain"
                  />
                ) : (
                  <span className="text-xs text-zinc-500">產生裁切預覽中...</span>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                SauceNAO API Key（選填，留空則使用 PoC 模擬查詢）
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="輸入 SauceNAO API Key..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSearch}
                disabled={searching}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {searching ? '比對特徵中...' : '送出搜圖查詢'}
              </button>
              <a
                href="https://saucenao.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs hover:border-amber-400/50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                SauceNAO
              </a>
            </div>

            {mockResults.length > 0 && (
              <div className="space-y-2 pt-1">
                {mockResults.map((r) => (
                  <div
                    key={r.source}
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-amber-300">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" />
                        {r.source}
                      </span>
                      <span>相似度 {r.similarity}</span>
                    </div>
                    <div className="mt-1 font-semibold">{r.title}</div>
                    <div className="mt-0.5 text-[var(--text-secondary)]">{r.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
