import { useEffect, useState } from 'react';

export default function CheckInAnimation({ onClose }: { onClose: () => void }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 2000);
    return () => clearTimeout(t);
  }, [onClose]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="打卡成功"
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-black/10 bg-white/75 backdrop-blur-2xl px-6 py-7 shadow-[0_30px_90px_rgba(0,0,0,0.18)] animate-scale-in text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-dark-amber/15 text-dark-amber ring-1 ring-dark-amber/25">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <p className="text-dark-text text-lg font-semibold tracking-tight">打卡成功</p>
        <p className="text-dark-muted text-sm mt-1">泰迪小猪：今天的任务全部完成，继续保持。</p>
      </div>
    </div>
  );
}
