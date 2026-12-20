import React from 'react';

interface PreloaderScreenProps {
  visible: boolean;
  progress: number;
  statusLabel: string;
  title: string;
  year: string;
}

export const PreloaderScreen: React.FC<PreloaderScreenProps> = ({
  visible,
  progress,
  statusLabel,
  title,
  year,
}) => {
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#244735] transition-opacity duration-500 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {/* Subtle grid background */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(232, 245, 235, 0.2) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(232, 245, 235, 0.2) 1px, transparent 1px)
          `,
          backgroundSize: '36px 36px',
        }}
      />

      {/* Tactile miniature leather notebook card */}
      <div className="relative flex flex-col items-center gap-6 px-8 py-9 rounded-2xl bg-[#162844] border border-[#E2C173]/40 shadow-[0_24px_64px_rgba(4,12,8,0.6)] w-[min(320px,86vw)] text-center overflow-hidden">
        <div
          className="absolute inset-0 leather-cover-surface opacity-55 mix-blend-overlay pointer-events-none"
          aria-hidden="true"
        />
        <div className="absolute inset-2.5 rounded-xl border border-dashed border-[#E2C173]/40 pointer-events-none" />

        <div className="relative z-10 space-y-1.5">
          <p className="font-mono text-[9.5px] tracking-[0.26em] uppercase text-[#E2C173]/80">
            Menyiapkan Notebook
          </p>
          <h1 className="font-display font-bold text-[26px] leading-tight foil-gold">
            {title || '2026 Recap'}
          </h1>
          <p className="font-mono text-[13px] tracking-[0.18em] text-[#E2C173]/75 tabular-nums">
            {year || '2026'}
          </p>
        </div>

        {/* Crisp progress bar */}
        <div className="relative z-10 w-full space-y-2">
          <div className="w-full h-1.5 rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#CFA04A] via-[#F8D57E] to-[#FAE9B7] transition-all duration-300 ease-out"
              style={{ width: `${Math.max(6, Math.min(100, progress))}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-[9.5px] text-[#E2C173]/75">
            <span className="truncate">{statusLabel}</span>
            <span className="tabular-nums font-semibold">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
