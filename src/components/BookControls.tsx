import React from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  getMobilePageLabels,
  getSpreadLabels,
  getTotalMobilePages,
  getTotalSpreads,
} from './PassportBook3D';
import { PassportData } from '../types/passport';

interface BookControlsProps {
  data: PassportData;
  useLeafMode: boolean;
  onToggleViewMode: () => void;
  spread: number;
  mobilePage: number;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onJumpSpread: (spread: number) => void;
  onPrev: () => void;
  onNext: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
}

export const BookControls: React.FC<BookControlsProps> = ({
  data,
  useLeafMode,
  onToggleViewMode,
  spread,
  mobilePage,
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onJumpSpread,
  onPrev,
  onNext,
  drawerOpen,
  onToggleDrawer,
}) => {
  const customCount = (data.customPages || []).length;
  const totalSpreads = getTotalSpreads(customCount);
  const totalMobilePages = getTotalMobilePages(customCount);
  const spreadLabels = getSpreadLabels(customCount);
  const mobileLabels = getMobilePageLabels(data);

  const isAtStart = useLeafMode ? mobilePage === 0 : spread === 0;
  const isAtEnd = useLeafMode ? mobilePage === totalMobilePages - 1 : spread === totalSpreads;
  const currentLabel = useLeafMode
    ? mobileLabels[mobilePage] || 'Page'
    : spreadLabels[spread] || 'Spread';

  const progressPct = useLeafMode
    ? Math.round((mobilePage / Math.max(1, totalMobilePages - 1)) * 100)
    : Math.round((spread / Math.max(1, totalSpreads)) * 100);

  return (
    <>
      {/* Top-left subtle desk label */}
      <div
        className="fixed left-4 sm:left-6 z-30 pointer-events-none flex items-center gap-2 text-[#eef6ef]/92 max-w-[54vw]"
        style={{ top: 'max(1rem, env(safe-area-inset-top))' }}
      >
        <span className="font-display font-semibold text-[13.5px] sm:text-[14px] tracking-[-0.01em] whitespace-nowrap leading-[44px]">
          2026 Notebook
        </span>
        <span aria-hidden="true" className="opacity-45 hidden sm:inline">
          ·
        </span>
        <span className="hidden sm:inline font-mono text-[11px] tracking-[0.04em] opacity-85 truncate leading-[44px]">
          {currentLabel}
        </span>
      </div>

      {/* Top-right floating "Customize" toggle button */}
      <div
        className="fixed right-3.5 sm:right-6 z-50"
        style={{ top: 'max(0.85rem, env(safe-area-inset-top))' }}
      >
        <button
          type="button"
          onClick={onToggleDrawer}
          aria-label={drawerOpen ? 'Close Studio' : 'Customize Notebook'}
          aria-expanded={drawerOpen}
          className={`flex items-center justify-center gap-2 min-h-[44px] rounded-full font-display font-medium text-[13px] transition-all duration-200 cursor-pointer whitespace-nowrap shadow-[0_6px_20px_rgba(6,16,10,0.34)] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E] ${
            drawerOpen
              ? 'w-11 sm:w-auto px-0 sm:px-4 bg-[#162844] text-[#FBF7EE] border-[#E2C173]/40 hover:bg-[#1e3559]'
              : 'px-3.5 sm:px-4 bg-[#FBF7EE]/96 text-[#162844] border-white/60 hover:bg-white'
          }`}
        >
          {drawerOpen ? (
            <>
              <X className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Close Studio</span>
            </>
          ) : (
            <>
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Customize</span>
              <span className="hidden sm:inline">Customize Content</span>
            </>
          )}
        </button>
      </div>

      {/* Compact Floating Zoom Capsule (thumb-reachable bottom-right, shifts left when desktop drawer opens) */}
      <div
        className={`fixed right-3.5 sm:right-6 z-30 flex items-center gap-0.5 p-1 rounded-full bg-[#12261c]/86 backdrop-blur-md border border-[#e6f3e8]/18 shadow-[0_6px_20px_rgba(4,12,8,0.38)] transition-all duration-500 ${
          drawerOpen ? 'hidden lg:flex lg:right-[424px]' : 'flex'
        }`}
        style={{ bottom: 'max(5.1rem, calc(env(safe-area-inset-bottom) + 4.4rem))' }}
        role="group"
        aria-label="Zoom controls"
      >
        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoom <= 0.85}
          aria-label="Zoom out"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#EEF6EF] hover:bg-white/14 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onZoomReset}
          title="Reset zoom to 100%"
          className="px-2 min-w-[44px] h-8 rounded-full font-mono text-[10px] font-semibold text-[#FBF7EE] tabular-nums hover:bg-white/12 transition-colors cursor-pointer"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoom >= 2.5}
          aria-label="Zoom in"
          className="w-8 h-8 rounded-full flex items-center justify-center text-[#EEF6EF] hover:bg-white/14 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom compact arrow navigation + view mode toggle + stepper */}
      <nav
        aria-label="Notebook page navigation"
        className={`fixed left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1.5 rounded-full bg-[#12261c]/88 backdrop-blur-md border border-[#e6f3e8]/18 shadow-[0_8px_24px_rgba(4,12,8,0.44)] transition-all duration-500 max-w-[96vw] ${
          drawerOpen ? 'lg:-ml-[204px]' : ''
        }`}
        style={{ bottom: 'max(0.9rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={isAtStart}
          aria-label="Previous page"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#EEF6EF] hover:bg-white/14 active:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E]"
        >
          <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>

        {/* Desktop spread jump buttons (scrollable if many custom pages added) */}
        {!useLeafMode && (
          <div className="hidden md:flex items-center gap-1 px-1 max-w-[54vw] overflow-x-auto no-scrollbar">
            {spreadLabels.map((label, idx) => {
              const active = idx === spread;
              return (
                <button
                  key={`${label}-${idx}`}
                  type="button"
                  onClick={() => onJumpSpread(idx)}
                  aria-current={active ? 'page' : undefined}
                  title={label}
                  className={`px-2.5 py-1.5 rounded-full font-mono text-[10.5px] transition-all duration-200 cursor-pointer whitespace-nowrap min-h-[34px] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E] ${
                    active
                      ? 'bg-[#FBF7EE] text-[#162844] font-semibold shadow-sm'
                      : 'text-[#e6f3e8]/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {idx === 0
                    ? 'Cover'
                    : idx === totalSpreads
                    ? 'Back'
                    : String(idx).padStart(2, '0')}
                </button>
              );
            })}
          </div>
        )}

        {/* Compact progress pill for Leaf mode or small screens in 2P mode */}
        <div
          className={`${
            useLeafMode ? 'flex' : 'flex md:hidden'
          } flex-col items-center justify-center px-2 min-w-[112px] max-w-[158px] gap-1`}
        >
          <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-[#EEF6EF] leading-none whitespace-nowrap max-w-full">
            <span className="truncate font-medium">{currentLabel}</span>
            <span className="opacity-45">·</span>
            <span className="tabular-nums opacity-85 shrink-0">
              {useLeafMode
                ? `${mobilePage + 1}/${totalMobilePages}`
                : `${spread}/${totalSpreads}`}
            </span>
          </div>
          <div className="w-full h-[3px] rounded-full bg-white/18 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F8D57E] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
        </div>

        {/* Toggle between 3D Single-Leaf Book (1P) & Full Open 2-Page Spread (2P) */}
        <button
          type="button"
          onClick={onToggleViewMode}
          title={useLeafMode ? 'Switch to 2-page open spread' : 'Switch to 1-page 3D leaf book'}
          aria-label={useLeafMode ? 'Switch to 2-page spread view' : 'Switch to single-leaf 3D view'}
          className="h-10 px-2.5 rounded-full flex items-center gap-1 text-[#EEF6EF]/90 hover:text-white hover:bg-white/14 active:bg-white/20 transition-colors cursor-pointer font-mono text-[10px] font-semibold shrink-0 border border-white/14 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E]"
        >
          {useLeafMode ? (
            <>
              <BookOpen className="w-3.5 h-3.5" />
              <span>2P</span>
            </>
          ) : (
            <>
              <FileText className="w-3.5 h-3.5" />
              <span>1P</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={isAtEnd}
          aria-label="Next page"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#EEF6EF] hover:bg-white/14 active:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E]"
        >
          <ChevronRight className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>
      </nav>
    </>
  );
};
