import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, WifiOff, X } from 'lucide-react';

interface OfflineCatModalProps {
  reason?: string;
  onRetry: () => void;
  onClose: () => void;
}

const CAT_SLIDES = [
  {
    name: '橘貓工程師・阿橘',
    caption: '網路線好像被貓咬斷了喵⋯⋯先深呼吸吸一口貓再重試！',
    bg: '#422006',
    fur: '#f59e0b',
    mood: '(=^･ω･^=)',
  },
  {
    name: '三花值日生・麻糬',
    caption: '圖片載入失敗或離線中！若之前有預載過，可直接切換本機快取繼續看。',
    bg: '#3f1d2b',
    fur: '#fb7185',
    mood: '(=ＴェＴ=)',
  },
  {
    name: '黑貓管理員・小墨',
    caption: '別擔心！主程式與本機進度都安全保存在您的瀏覽器裡。',
    bg: '#172554',
    fur: '#38bdf8',
    mood: '(ΦωΦ)',
  },
];

export const OfflineCatModal: React.FC<OfflineCatModalProps> = ({
  reason,
  onRetry,
  onClose,
}) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIdx((i) => (i + 1) % CAT_SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const cat = CAT_SLIDES[idx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl">
        <div
          className="relative flex flex-col items-center justify-center px-6 py-8 text-center transition-colors duration-500"
          style={{ backgroundColor: cat.bg }}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-full bg-black/30 p-1.5 text-white/80 hover:bg-black/50"
            aria-label="關閉視窗"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1 text-xs font-medium text-amber-200">
            <WifiOff className="h-3.5 w-3.5" />
            <span>斷線安撫機制・本機快取貓咪輪播</span>
          </div>

          {/* 離線可用向量貓咪插畫 */}
          <svg viewBox="0 0 180 140" className="my-2 h-32 w-40 drop-shadow-lg">
            <polygon points="42,58 55,18 82,45" fill={cat.fur} />
            <polygon points="138,58 125,18 98,45" fill={cat.fur} />
            <ellipse cx="90" cy="82" rx="52" ry="44" fill={cat.fur} />
            <circle cx="70" cy="76" r="6" fill="#18181b" />
            <circle cx="110" cy="76" r="6" fill="#18181b" />
            <polygon points="86,88 94,88 90,94" fill="#fb7185" />
            <path d="M78 98 Q90 106 102 98" fill="none" stroke="#18181b" strokeWidth="3" strokeLinecap="round" />
            <line x1="36" y1="84" x2="58" y2="87" stroke="#18181b" strokeWidth="2.5" />
            <line x1="36" y1="94" x2="58" y2="93" stroke="#18181b" strokeWidth="2.5" />
            <line x1="144" y1="84" x2="122" y2="87" stroke="#18181b" strokeWidth="2.5" />
            <line x1="144" y1="94" x2="122" y2="93" stroke="#18181b" strokeWidth="2.5" />
          </svg>

          <div className="font-mono text-sm font-bold text-white">{cat.mood}</div>
          <div className="mt-1 text-base font-bold text-white">{cat.name}</div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIdx((i) => (i - 1 + CAT_SLIDES.length) % CAT_SLIDES.length)}
              className="rounded-full bg-black/30 p-1 text-white hover:bg-black/50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-1.5">
              {CAT_SLIDES.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === idx ? 'w-5 bg-white' : 'w-2 bg-white/40'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIdx((i) => (i + 1) % CAT_SLIDES.length)}
              className="rounded-full bg-black/30 p-1 text-white hover:bg-black/50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 text-center">
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{cat.caption}</p>
          {reason && (
            <p className="mt-2 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-rose-400">
              偵測原因：{reason}
            </p>
          )}
          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 text-sm font-semibold hover:border-amber-400/50"
            >
              回到本機畫面
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400"
            >
              <RefreshCw className="h-4 w-4" />
              重新檢查連線
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
