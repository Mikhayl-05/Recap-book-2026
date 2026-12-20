import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Lock,
  PenSquare,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getSpreadLabels,
  getTotalSpreads,
} from './PassportBook3D';
import { PassportData } from '../types/passport';

interface BookControlsProps {
  data: PassportData;
  spread: number;
  onJumpSpread: (spread: number) => void;
  onPrev: () => void;
  onNext: () => void;
  isOwnerSignedIn: boolean;
  isPreviewMode: boolean;
  onTogglePreview: () => void;
  onSignInClick: () => void;
  onShareClick: () => void;
  onPublishClick: () => void;
  isPublishing: boolean;
  hasUnpublishedChanges: boolean;
  isPublishedLive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const BookControls: React.FC<BookControlsProps> = ({
  data,
  spread,
  onJumpSpread,
  onPrev,
  onNext,
  isOwnerSignedIn,
  isPreviewMode,
  onTogglePreview,
  onSignInClick,
  onShareClick,
  onPublishClick,
  isPublishing,
  hasUnpublishedChanges,
  isPublishedLive,
  isMuted,
  onToggleMute,
}) => {
  const customCount = (data.customPages || []).length;
  const totalSpreads = getTotalSpreads(customCount);
  const spreadLabels = getSpreadLabels(customCount);

  const isAtStart = spread === 0;
  const isAtEnd = spread === totalSpreads;
  const currentLabel = spreadLabels[spread] || 'Spread';
  const progressPct = Math.round((spread / Math.max(1, totalSpreads)) * 100);

  return (
    <>
      {/* Top-left subtle desk label */}
      <div
        className="fixed left-4 sm:left-6 z-30 pointer-events-none flex items-center gap-2 text-[#eef6ef]/92 max-w-[46vw]"
        style={{ top: 'max(1rem, env(safe-area-inset-top))' }}
      >
        <span className="font-display font-semibold text-[13.5px] sm:text-[14px] tracking-[-0.01em] whitespace-nowrap leading-[42px] truncate">
          {data.cover.title || '2026 Notebook'}
        </span>
        {isOwnerSignedIn && !isPreviewMode && (
          <span
            className={`px-2 py-0.5 rounded-full font-mono text-[9px] font-semibold uppercase tracking-[0.08em] shrink-0 ${
              hasUnpublishedChanges
                ? 'bg-[#F8D57E]/90 text-[#162844]'
                : isPublishedLive
                ? 'bg-[#22C55E]/25 text-[#DCFCE7] border border-[#22C55E]/40'
                : 'bg-white/15 text-[#EEF6EF]'
            }`}
          >
            {hasUnpublishedChanges ? 'Draft' : isPublishedLive ? 'Live' : 'Draft'}
          </span>
        )}
        <span aria-hidden="true" className="opacity-45 hidden md:inline">
          ·
        </span>
        <span className="hidden md:inline font-mono text-[11px] tracking-[0.04em] opacity-85 truncate leading-[42px]">
          {currentLabel}
        </span>
      </div>

      {/* Top-right floating action bar (Mute + Share/Publish + Owner Entry) */}
      <div
        className="fixed right-3.5 sm:right-6 z-40 flex items-center gap-1.5 sm:gap-2"
        style={{ top: 'max(0.85rem, env(safe-area-inset-top))' }}
      >
        {/* Sound Mute / Unmute Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          title={isMuted ? 'Aktifkan suara lembaran' : 'Bisukan suara lembaran'}
          aria-label={isMuted ? 'Aktifkan suara lembaran' : 'Bisukan suara lembaran'}
          className="w-[42px] h-[42px] rounded-full bg-[#12261c]/82 backdrop-blur-md text-[#EEF6EF] border border-white/18 hover:bg-[#193527] flex items-center justify-center shadow-lg cursor-pointer transition-colors"
        >
          {isMuted ? <VolumeX className="w-4 h-4 opacity-70" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {isOwnerSignedIn ? (
          <>
            <button
              type="button"
              onClick={onTogglePreview}
              aria-label={isPreviewMode ? 'Kembali ke mode edit' : 'Lihat sebagai pengunjung'}
              className="flex items-center justify-center gap-1.5 min-h-[42px] px-3 rounded-full bg-[#12261c]/86 backdrop-blur-md text-[#EEF6EF] border border-white/18 hover:bg-[#193527] font-display font-medium text-[12px] shadow-lg cursor-pointer transition-colors"
            >
              {isPreviewMode ? (
                <>
                  <PenSquare className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Preview</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isPublishing}
              onClick={onPublishClick}
              className={`flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 sm:px-4 rounded-full font-display font-bold text-[12.5px] shadow-[0_6px_20px_rgba(6,16,10,0.34)] border cursor-pointer transition-all disabled:opacity-60 ${
                hasUnpublishedChanges || !isPublishedLive
                  ? 'bg-[#F8D57E] text-[#162844] border-[#F8D57E] hover:bg-[#fae29f]'
                  : 'bg-[#FBF7EE]/95 text-[#162844] border-white/60 hover:bg-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>{isPublishing ? 'Publishing…' : 'Publish'}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onShareClick}
              aria-label="Bagikan link recap"
              className="flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-full bg-[#FBF7EE]/95 text-[#162844] border border-white/60 shadow-[0_6px_20px_rgba(6,16,10,0.3)] hover:bg-white font-display font-semibold text-[12.5px] cursor-pointer transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Bagikan</span>
            </button>
            <button
              type="button"
              onClick={onSignInClick}
              title="Masuk Studio Pemilik"
              aria-label="Masuk Studio Pemilik"
              className="w-[42px] h-[42px] rounded-full bg-[#12261c]/78 backdrop-blur-md text-[#EEF6EF]/85 border border-white/18 hover:bg-[#193527] hover:text-white flex items-center justify-center shadow-lg cursor-pointer transition-colors"
            >
              <Lock className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Bottom compact arrow navigation + spread stepper (no 1P toggle, no zoom buttons!) */}
      <nav
        aria-label="Notebook page navigation"
        className="fixed left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1.5 rounded-full bg-[#12261c]/88 backdrop-blur-md border border-[#e6f3e8]/18 shadow-[0_8px_24px_rgba(4,12,8,0.44)] max-w-[94vw]"
        style={{ bottom: 'max(0.9rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={isAtStart}
          aria-label="Previous spread"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#EEF6EF] hover:bg-white/14 active:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E]"
        >
          <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>

        {/* Desktop spread jump buttons */}
        <div className="hidden md:flex items-center gap-1 px-1 max-w-[58vw] overflow-x-auto no-scrollbar">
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

        {/* Mobile progress pill */}
        <div className="flex md:hidden flex-col items-center justify-center px-3 min-w-[126px] max-w-[180px] gap-1">
          <div className="flex items-center justify-center gap-1.5 font-mono text-[10px] text-[#EEF6EF] leading-none whitespace-nowrap max-w-full">
            <span className="truncate font-medium">{currentLabel}</span>
            <span className="opacity-45">·</span>
            <span className="tabular-nums opacity-85 shrink-0">
              {spread}/{totalSpreads}
            </span>
          </div>
          <div className="w-full h-[3px] rounded-full bg-white/18 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F8D57E] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          disabled={isAtEnd}
          aria-label="Next spread"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#EEF6EF] hover:bg-white/14 active:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E]"
        >
          <ChevronRight className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>
      </nav>
    </>
  );
};
