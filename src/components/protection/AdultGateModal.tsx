import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface AdultGateModalProps {
  comicTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AdultGateModal: React.FC<AdultGateModalProps> = ({
  comicTitle,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[var(--bg-secondary)] p-6 shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-center text-xl font-bold">18+ 成人分級防護提示</h2>
        <p className="mt-2 text-center text-sm leading-relaxed text-[var(--text-secondary)]">
          您即將開啟分級標記為 18+ 的作品《<strong className="text-[var(--text-primary)]">{comicTitle}</strong>》。
          請確認您已年滿 18 歲並同意瀏覽相關內容。
        </p>
        <p className="mt-2 text-center text-xs text-zinc-500">
          同意狀態將保存於本機 LocalStorage，隨時可於「設定中心」重置鎖定。
        </p>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 text-sm font-semibold transition hover:bg-zinc-700/40"
          >
            離開返回
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white transition hover:bg-rose-500"
          >
            我已滿 18 歲，繼續
          </button>
        </div>
      </div>
    </div>
  );
};
