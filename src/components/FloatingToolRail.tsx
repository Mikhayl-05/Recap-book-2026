import React, { useRef, useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Eraser,
  Film,
  ImagePlus,
  Layers,
  PenTool,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import {
  BrushStyle,
  PagePattern,
  PageStyleOverride,
  StrokeAnimIn,
  StrokeAnimOut,
} from '../types/passport';
import { STROKE_IN_PRESETS, STROKE_OUT_PRESETS } from '../utils/animationPresets';
import { ActiveBrushConfig } from './PageCanvasOverlay';

interface FloatingToolRailProps {
  brush: ActiveBrushConfig;
  onBrushChange: (next: ActiveBrushConfig) => void;
  onUndoStroke: () => void;
  onClearStrokes: () => void;
  hasStrokes: boolean;
  onAddText: () => void;
  onUploadPhoto: (file: File) => void;
  onUploadVideo: (file: File) => void;
  onAddStat: (variant: 'coral' | 'navy' | 'cream') => void;
  onAddBadge: (variant: 'pill' | 'stamp' | 'tape', label: string) => void;
  pageOverride?: PageStyleOverride;
  onChangePageOverride: (next: PageStyleOverride) => void;
  onAddCustomPage: () => void;
  canDeleteCurrentCustomPage: boolean;
  onDeleteCurrentCustomPage: () => void;
  onOpenCoverModal: () => void;
  isUploadingMedia: boolean;
  onApplyStrokeAnimToPage?: (inAnim: StrokeAnimIn, outAnim: StrokeAnimOut) => void;
}

const BRUSH_COLORS = ['#162844', '#D93829', '#F8D57E', '#22C55E', '#38BDF8', '#FFFFFF', '#111827'];
const PAPER_SWATCHES = ['#FBF7EE', '#F4EDE0', '#FFE8E0', '#E4F1EC', '#E3ECF7', '#1E3A5F', '#202631'];

const BRUSH_STYLES: { id: BrushStyle; label: string }[] = [
  { id: 'pen', label: 'Pen' },
  { id: 'marker', label: 'Marker' },
  { id: 'highlighter', label: 'Stabilo' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'neon', label: 'Neon' },
];

const PATTERNS: { id: PagePattern; label: string }[] = [
  { id: 'none', label: 'Polos' },
  { id: 'lined', label: 'Garis' },
  { id: 'grid', label: 'Grid' },
  { id: 'dots', label: 'Titik' },
  { id: 'blueprint', label: 'Blueprint' },
];

type OpenPopover = 'media' | 'stickers' | 'page' | null;

export const FloatingToolRail: React.FC<FloatingToolRailProps> = ({
  brush,
  onBrushChange,
  onUndoStroke,
  onClearStrokes,
  hasStrokes,
  onAddText,
  onUploadPhoto,
  onUploadVideo,
  onAddStat,
  onAddBadge,
  pageOverride,
  onChangePageOverride,
  onAddCustomPage,
  canDeleteCurrentCustomPage,
  onDeleteCurrentCustomPage,
  onOpenCoverModal,
  isUploadingMedia,
  onApplyStrokeAnimToPage,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [popover, setPopover] = useState<OpenPopover>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const togglePopover = (target: OpenPopover) => {
    if (brush.enabled) {
      onBrushChange({ ...brush, enabled: false });
    }
    setPopover((curr) => (curr === target ? null : target));
  };

  const toggleBrush = () => {
    setPopover(null);
    onBrushChange({ ...brush, enabled: !brush.enabled });
  };

  return (
    <>
      {/* Hidden file inputs */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadPhoto(f);
          e.target.value = '';
          setPopover(null);
        }}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadVideo(f);
          e.target.value = '';
          setPopover(null);
        }}
      />

      {/* Right-Edge Instagram Story–Style Floating Circular Tool Rail */}
      <div
        className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-2.5"
        role="toolbar"
        aria-label="Notebook Story Editor Tools"
      >
        {/* Collapse toggle pill */}
        <button
          type="button"
          onClick={() => {
            setCollapsed((v) => !v);
            setPopover(null);
          }}
          aria-label={collapsed ? 'Tampilkan alat edit' : 'Lipat alat edit'}
          className="w-8 h-8 rounded-full bg-[#12261c]/82 backdrop-blur-md border border-white/18 text-[#EEF6EF] flex items-center justify-center shadow-lg hover:bg-[#193527] transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {!collapsed && (
          <div className="flex flex-col items-center gap-2 p-1.5 rounded-full bg-[#12261c]/86 backdrop-blur-md border border-white/18 shadow-[0_12px_32px_rgba(4,12,8,0.48)]">
            {/* Aa Text */}
            <RailButton
              title="Tambah Teks"
              onClick={() => {
                setPopover(null);
                onBrushChange({ ...brush, enabled: false });
                onAddText();
              }}
            >
              <Type className="w-[18px] h-[18px]" />
            </RailButton>

            {/* Photo / Video Media */}
            <RailButton
              title="Tambah Foto / Video"
              active={popover === 'media'}
              loading={isUploadingMedia}
              onClick={() => togglePopover('media')}
            >
              <ImagePlus className="w-[18px] h-[18px]" />
            </RailButton>

            {/* Draw / Brush */}
            <RailButton
              title="Coret-Coret"
              active={brush.enabled}
              onClick={toggleBrush}
            >
              <PenTool className="w-[18px] h-[18px]" />
            </RailButton>

            {/* Stickers & Stats */}
            <RailButton
              title="Stiker & Statistik"
              active={popover === 'stickers'}
              onClick={() => togglePopover('stickers')}
            >
              <Sparkles className="w-[18px] h-[18px]" />
            </RailButton>

            {/* Page Style & Add Page */}
            <RailButton
              title="Gaya & Tambah Halaman"
              active={popover === 'page'}
              onClick={() => togglePopover('page')}
            >
              <Layers className="w-[18px] h-[18px]" />
            </RailButton>

            <div className="w-5 h-px bg-white/18 my-0.5" />

            {/* Cover & Export */}
            <RailButton
              title="Edit Cover & Export"
              onClick={() => {
                setPopover(null);
                onBrushChange({ ...brush, enabled: false });
                onOpenCoverModal();
              }}
            >
              <SlidersHorizontal className="w-[17px] h-[17px]" />
            </RailButton>
          </div>
        )}
      </div>

      {/* Contextual Popovers Floating cleanly left of the Right Rail */}
      {popover && !collapsed && (
        <div
          className="fixed right-[68px] sm:right-[82px] top-1/2 -translate-y-1/2 z-40 w-[238px] max-w-[calc(100vw-88px)] rounded-2xl bg-[#12261c]/94 backdrop-blur-md border border-white/18 shadow-[0_14px_38px_rgba(4,12,8,0.52)] p-3.5 text-[#FBF7EE] space-y-3"
          data-interactive="true"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#F8D57E]">
              {popover === 'media'
                ? 'Foto & Video'
                : popover === 'stickers'
                ? 'Stiker & Stat'
                : 'Halaman'}
            </span>
            <button
              type="button"
              onClick={() => setPopover(null)}
              aria-label="Tutup menu"
              className="w-6 h-6 rounded-full hover:bg-white/12 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {popover === 'media' && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 min-h-[44px] rounded-xl bg-[#FBF7EE] text-[#162844] font-display font-semibold text-[13px] cursor-pointer hover:bg-white transition-colors"
              >
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span>Upload Foto / PNG</span>
              </button>
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 min-h-[44px] rounded-xl bg-white/12 text-[#FBF7EE] border border-white/14 font-display font-medium text-[13px] cursor-pointer hover:bg-white/20 transition-colors"
              >
                <Film className="w-4 h-4 shrink-0" />
                <span>Upload Video Pendek</span>
              </button>
              <p className="font-display text-[10.5px] leading-snug text-[#EEF6EF]/72 pt-1">
                Tip: ketuk foto/video lalu ketuk lagi untuk berubah menjadi <b>Stiker Outline Putih</b> atau <b>Polaroid</b>! PNG transparan menghasilkan potongan stiker terbaik.
              </p>
            </div>
          )}

          {popover === 'stickers' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onAddStat('coral');
                    setPopover(null);
                  }}
                  className="py-2 px-1.5 rounded-lg bg-[#D24937] text-[#FDF7EC] font-mono text-[10px] font-semibold cursor-pointer hover:opacity-95"
                >
                  Stat Red
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddStat('navy');
                    setPopover(null);
                  }}
                  className="py-2 px-1.5 rounded-lg bg-[#162844] text-[#F8D57E] font-mono text-[10px] font-semibold cursor-pointer border border-[#F8D57E]/30"
                >
                  Stat Blue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddStat('cream');
                    setPopover(null);
                  }}
                  className="py-2 px-1.5 rounded-lg bg-[#FBF7EE] text-[#162844] font-mono text-[10px] font-semibold cursor-pointer"
                >
                  Stat Paper
                </button>
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onAddBadge('pill', 'CORE MEMORY');
                    setPopover(null);
                  }}
                  className="w-full py-2 px-3 rounded-full bg-[#D93829] text-white font-display font-bold text-[11.5px] cursor-pointer hover:opacity-95"
                >
                  + Badge “CORE MEMORY”
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddBadge('stamp', '2026 APPROVED');
                    setPopover(null);
                  }}
                  className="w-full py-2 px-3 rounded-lg border-2 border-dashed border-[#F8D57E] text-[#F8D57E] font-mono font-semibold text-[11px] cursor-pointer hover:bg-white/5"
                >
                  + Cap Stempel Tanggal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddBadge('tape', 'best day ever');
                    setPopover(null);
                  }}
                  className="w-full py-1.5 px-3 rounded bg-[#E6DCB8] text-[#162844] font-[Caveat,cursive] font-bold text-[17px] cursor-pointer hover:opacity-95"
                >
                  + Washi Tape Catatan
                </button>
              </div>
            </div>
          )}

          {popover === 'page' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#EEF6EF]/70">
                  Warna Kertas
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PAPER_SWATCHES.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() =>
                        onChangePageOverride({ ...pageOverride, paperColor: color })
                      }
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        pageOverride?.paperColor === color
                          ? 'border-[#F8D57E] scale-110 ring-2 ring-[#F8D57E]/50'
                          : 'border-white/35'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  {pageOverride?.paperColor && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangePageOverride({ ...pageOverride, paperColor: undefined })
                      }
                      className="px-2 h-6 rounded-full bg-white/10 font-mono text-[9px] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#EEF6EF]/70">
                  Pola Halaman
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {PATTERNS.map((pat) => (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() =>
                        onChangePageOverride({ ...pageOverride, pattern: pat.id })
                      }
                      className={`py-1.5 px-1 rounded-lg font-mono text-[9.5px] cursor-pointer transition-colors ${
                        (pageOverride?.pattern || 'none') === pat.id
                          ? 'bg-[#F8D57E] text-[#162844] font-semibold'
                          : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                      }`}
                    >
                      {pat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 border-t border-white/12 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onAddCustomPage();
                    setPopover(null);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-[#D24937] text-[#FDF7EC] font-display font-semibold text-[12.5px] cursor-pointer hover:bg-[#b83b2a] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Halaman Baru</span>
                </button>
                {canDeleteCurrentCustomPage && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCurrentCustomPage();
                      setPopover(null);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[#FCA5A5] hover:bg-[#D93829]/20 font-mono text-[10px] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Halaman Kustom Ini</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Brush Bar (when Draw Mode is active!) */}
      {brush.enabled && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 px-3 py-2.5 rounded-2xl bg-[#12261c]/94 backdrop-blur-md border border-white/18 shadow-[0_12px_32px_rgba(4,12,8,0.5)] max-w-[94vw]"
          style={{ bottom: 'max(5.2rem, calc(env(safe-area-inset-bottom) + 4.4rem))' }}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {BRUSH_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onBrushChange({ ...brush, style: st.id })}
                className={`px-2.5 py-1 rounded-full font-mono text-[10px] cursor-pointer whitespace-nowrap ${
                  brush.style === st.id
                    ? 'bg-[#F8D57E] text-[#162844] font-semibold'
                    : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                }`}
              >
                {st.label}
              </button>
            ))}
            <button
              type="button"
              disabled={!hasStrokes}
              onClick={onUndoStroke}
              aria-label="Undo stroke"
              className="w-7 h-7 rounded-full bg-white/12 text-[#EEF6EF] flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!hasStrokes}
              onClick={onClearStrokes}
              aria-label="Clear strokes"
              className="w-7 h-7 rounded-full bg-[#D24937]/80 text-white flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onBrushChange({ ...brush, enabled: false })}
              aria-label="Done drawing"
              className="px-2.5 h-7 rounded-full bg-[#FBF7EE] text-[#162844] font-display font-semibold text-[11px] cursor-pointer shrink-0"
            >
              Selesai
            </button>
          </div>

          <div className="flex items-center gap-2.5 w-full justify-center">
            <div className="flex items-center gap-1.5">
              {BRUSH_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onBrushChange({ ...brush, color: c })}
                  className={`w-6 h-6 rounded-full border cursor-pointer transition-transform ${
                    brush.color === c ? 'border-[#F8D57E] scale-115 ring-2 ring-[#F8D57E]/50' : 'border-white/35'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <input
              type="range"
              min={2}
              max={16}
              value={brush.width}
              onChange={(e) => onBrushChange({ ...brush, width: Number(e.target.value) })}
              aria-label="Brush thickness"
              className="w-20 accent-[#F8D57E]"
            />
          </div>

          {/* Stroke Animation Controls (Trail/Fade/Pop/Zoom/Langsung) */}
          <div className="flex items-center gap-1.5 w-full justify-center flex-wrap pt-1 border-t border-white/12">
            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#EEF6EF]/65 mr-0.5">
              Masuk:
            </span>
            {STROKE_IN_PRESETS.map((opt) => {
              const active = (brush.strokeAnimIn || 'draw') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const outVal = brush.strokeAnimOut || 'undraw';
                    onBrushChange({ ...brush, strokeAnimIn: opt.id });
                    onApplyStrokeAnimToPage?.(opt.id, outVal);
                  }}
                  className={`px-2 py-0.5 rounded-full font-mono text-[9px] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#F8D57E] text-[#162844] font-semibold'
                      : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#EEF6EF]/65 ml-1 mr-0.5">
              Keluar:
            </span>
            {STROKE_OUT_PRESETS.map((opt) => {
              const active = (brush.strokeAnimOut || 'undraw') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const inVal = brush.strokeAnimIn || 'draw';
                    onBrushChange({ ...brush, strokeAnimOut: opt.id });
                    onApplyStrokeAnimToPage?.(inVal, opt.id);
                  }}
                  className={`px-2 py-0.5 rounded-full font-mono text-[9px] cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D24937] text-white font-semibold'
                      : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};

const RailButton: React.FC<{
  title: string;
  active?: boolean;
  loading?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, active, loading, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F8D57E] ${
      active
        ? 'bg-[#F8D57E] text-[#162844] shadow-[0_4px_14px_rgba(248,213,126,0.45)] scale-105'
        : 'text-[#EEF6EF] hover:bg-white/15 active:scale-95'
    } ${loading ? 'animate-pulse opacity-75' : ''}`}
  >
    {children}
  </button>
);
