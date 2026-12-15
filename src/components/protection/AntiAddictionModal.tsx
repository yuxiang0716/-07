import React, { useEffect, useState } from 'react';
import { Coffee, Eye, Lock } from 'lucide-react';

interface AntiAddictionModalProps {
  readingMinutes: number;
  onUnlock: () => void;
}

export const AntiAddictionModal: React.FC<AntiAddictionModalProps> = ({
  readingMinutes,
  onUnlock,
}) => {
  const [restSeconds, setRestSeconds] = useState(20);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const t = setTimeout(() => setRestSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [restSeconds]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/95 p-6 text-zinc-100 backdrop-blur-xl">
      <div className="w-full max-w-lg rounded-3xl border border-amber-500/30 bg-zinc-900 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <Coffee className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-extrabold">防沉迷護眼強制休息時間</h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          您已連續閱讀漫畫達 <strong className="text-amber-300">{readingMinutes} 分鐘</strong>。
          因瀏覽器沙盒無法執行系統關機，已自動啟動全螢幕強制休息遮罩。
        </p>

        <div className="my-6 rounded-2xl bg-zinc-950/80 p-5">
          <div className="inline-flex items-center gap-2 text-xs text-zinc-400">
            <Eye className="h-4 w-4 text-emerald-400" />
            <span>請遠眺 6 公尺外景物並讓雙眼休息</span>
          </div>
          <div className="mt-2 font-mono text-4xl font-black text-amber-400">
            {restSeconds > 0 ? `${restSeconds}s` : '休息完成'}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={restSeconds > 0}
            onClick={onUnlock}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            {restSeconds > 0 ? (
              <>
                <Lock className="h-4 w-4" />
                倒數鎖定中 ({restSeconds}s)
              </>
            ) : (
              '休息完畢，解除鎖定繼續閱讀'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
