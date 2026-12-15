import React, { useMemo } from 'react';
import type { DanmakuItem } from '../../types/comic';

interface DanmakuOverlayProps {
  items: DanmakuItem[];
  enabled: boolean;
  opacity: number;
  speedSeconds: number;
}

export const DanmakuOverlay: React.FC<DanmakuOverlayProps> = ({
  items,
  enabled,
  opacity,
  speedSeconds,
}) => {
  const lanes = useMemo(() => {
    return items.slice(-24).map((item, idx) => ({
      ...item,
      lane: idx % 6,
      delay: (idx % 6) * 0.9,
    }));
  }, [items]);

  if (!enabled || lanes.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-14 z-20 h-56 overflow-hidden"
      style={{ opacity }}
      aria-hidden="true"
    >
      {lanes.map((d) => (
        <div
          key={d.id}
          className="danmaku-item absolute whitespace-nowrap text-sm font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] sm:text-base"
          style={{
            top: `${d.lane * 34 + 6}px`,
            color: d.color || '#ffffff',
            animationDuration: `${speedSeconds}s`,
            animationDelay: `${d.delay}s`,
          }}
        >
          {d.text}
        </div>
      ))}
    </div>
  );
};
