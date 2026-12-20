import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Layers,
  Play,
  RotateCw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Pause,
  AlignLeft,
  AlignCenter,
  AlignRight,
  PartyPopper,
  Wand2,
  X,
} from 'lucide-react';
import {
  BadgeCanvasElement,
  BrushStyle,
  CanvasElement,
  CanvasFontFamily,
  ClickActionType,
  DoodlePoint,
  DoodleStroke,
  ElementAnimationConfig,
  MediaCanvasElement,
  PageCanvasData,
  PhotoStyleMode,
  StatCanvasElement,
  StrokeAnimIn,
  StrokeAnimOut,
  TextBgStyle,
  TextCanvasElement,
} from '../types/passport';
import {
  ANIM_IN_PRESETS,
  ANIM_LOOP_PRESETS,
  ANIM_OUT_PRESETS,
  getAnimInClass,
  getAnimLoopClass,
  getAnimOutClass,
  resolveElementAnimation,
  resolveStrokeAnimation,
} from '../utils/animationPresets';
import { fetchPublicMediaBlob } from '../lib/notebookCloud';
import { getCachedMediaUrl, setCachedMediaUrl } from '../lib/mediaCache';

export interface ActiveBrushConfig {
  enabled: boolean;
  color: string;
  width: number;
  style: BrushStyle;
  strokeAnimIn?: StrokeAnimIn;
  strokeAnimOut?: StrokeAnimOut;
}

export type CanvasAnimPhase = 'hidden' | 'enter' | 'idle' | 'exit';

interface PageCanvasOverlayProps {
  pageKey: string;
  canvasData?: PageCanvasData;
  isEditable: boolean;
  brush: ActiveBrushConfig;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUpdatePage: (pageKey: string, next: PageCanvasData) => void;
  pageWidth: number;
  pageHeight: number;
  allowUnpublishedMedia?: boolean;
  isFlipSnapshot?: boolean;
  animPhase?: CanvasAnimPhase;
  animToken?: number;
  onTriggerNote?: (text: string) => void;
  onTriggerConfetti?: (clientX: number, clientY: number) => void;
}

const FONT_CLASS_MAP: Record<CanvasFontFamily, string> = {
  display: 'font-display',
  serif: 'font-serif',
  mono: 'font-mono',
  hand: 'font-[Caveat,cursive]',
};

const TEXT_COLORS = ['#162844', '#FBF7EE', '#D93829', '#F8D57E', '#1F6A4A', '#6D28D9', '#111827'];
const STYLE_MODE_ORDER: PhotoStyleMode[] = ['plain', 'sticker', 'polaroid'];
const STYLE_MODE_LABELS: Record<PhotoStyleMode, string> = {
  plain: 'Polos',
  sticker: 'Stiker',
  polaroid: 'Polaroid',
};

const ACTION_ORDER: ClickActionType[] = ['none', 'note', 'confetti', 'link'];
const ACTION_LABELS: Record<ClickActionType, string> = {
  none: 'Aksi: Off',
  note: 'Popup Note',
  confetti: 'Confetti',
  link: 'Buka Link',
};

function pointsToSvgPath(points: DoodlePoint[], w: number, h: number): string {
  if (!points || points.length === 0) return '';
  if (points.length === 1) {
    const x = (points[0].x / 100) * w;
    const y = (points[0].y / 100) * h;
    return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.2).toFixed(1)} ${(y + 0.2).toFixed(1)}`;
  }
  const pts = points.map((p) => ({ x: (p.x / 100) * w, y: (p.y / 100) * h }));
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export const ResolvedMediaContent: React.FC<{
  element: MediaCanvasElement;
  allowUnpublished?: boolean;
  isEditable: boolean;
  isFlipSnapshot?: boolean;
}> = ({ element, allowUnpublished, isEditable, isFlipSnapshot = false }) => {
  // Check 0-delay RAM cache synchronously on first render!
  const cachedImmediate = element.src || getCachedMediaUrl(element.mediaId);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(cachedImmediate);
  const [muted, setMuted] = useState(element.muted ?? true);
  const [paused, setPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const imm = element.src || getCachedMediaUrl(element.mediaId);
    if (imm) {
      setResolvedUrl(imm);
      return;
    }
    if (!element.mediaId) return;
    let active = true;

    void fetchPublicMediaBlob(element.mediaId, allowUnpublished).then((res) => {
      if (!active || !res) return;
      const objUrl = URL.createObjectURL(res.blob);
      setCachedMediaUrl(element.mediaId, objUrl, res.mimeType);
      setResolvedUrl(objUrl);
    });

    return () => {
      active = false;
    };
  }, [element.mediaId, element.src, allowUnpublished]);

  if (!resolvedUrl) {
    return (
      <div
        className="w-full flex items-center justify-center bg-[#E8E1D3]/70 text-[#162844]/50 font-mono text-[9px] rounded-[4px]"
        style={{ aspectRatio: String(element.aspectRatio || 1) }}
      />
    );
  }

  if (element.type === 'video') {
    return (
      <div
        className="relative w-full overflow-hidden rounded-[6px] bg-black"
        style={{ aspectRatio: String(Math.max(0.5, Math.min(2.2, element.aspectRatio || 9 / 16))) }}
      >
        <video
          ref={videoRef}
          src={resolvedUrl}
          autoPlay
          loop
          muted={muted}
          playsInline
          preload="auto"
          className="w-full h-full object-cover pointer-events-none select-none"
        />
        {!isEditable && !isFlipSnapshot && (
          <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 z-10">
            <button
              type="button"
              data-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                if (!videoRef.current) return;
                if (videoRef.current.paused) {
                  void videoRef.current.play();
                  setPaused(false);
                } else {
                  videoRef.current.pause();
                  setPaused(true);
                }
              }}
              aria-label={paused ? 'Play video' : 'Pause video'}
              className="w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
            <button
              type="button"
              data-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                setMuted((m) => !m);
              }}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              className="w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer"
            >
              {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedUrl}
      alt={element.caption || 'Recap memory'}
      draggable={false}
      decoding="sync"
      className="w-full h-auto block select-none pointer-events-none"
      style={{
        borderRadius:
          element.styleMode === 'plain' ? '6px' : element.styleMode === 'polaroid' ? '2px' : '4px',
      }}
    />
  );
};

const TypewriterText: React.FC<{
  text: string;
  active: boolean;
  durationMs: number;
  delayMs: number;
  runKey: string;
}> = ({ text, active, durationMs, delayMs, runKey }) => {
  const [shown, setShown] = useState(active ? 0 : text.length);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!active) {
      setShown(text.length);
      setTyping(false);
      return;
    }
    setShown(0);
    setTyping(true);
    let intervalId: number | null = null;
    const total = Math.max(1, text.length);
    const stepMs = Math.max(18, Math.round(durationMs / total));

    const startTimer = window.setTimeout(() => {
      let i = 0;
      intervalId = window.setInterval(() => {
        i += 1;
        setShown(i);
        if (i >= total) {
          if (intervalId) window.clearInterval(intervalId);
          setTyping(false);
        }
      }, stepMs);
    }, Math.max(0, delayMs));

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [active, text, durationMs, delayMs, runKey]);

  return (
    <>
      {text.slice(0, shown)}
      {typing && <span className="typewriter-caret" aria-hidden="true" />}
    </>
  );
};

export const CanvasElementVisual: React.FC<{
  el: CanvasElement;
  allowUnpublishedMedia?: boolean;
  isEditable: boolean;
  isFlipSnapshot?: boolean;
  typewriterActive?: boolean;
  typewriterDurationMs?: number;
  typewriterDelayMs?: number;
  typewriterKey?: string;
  editingTextId?: string | null;
  editingCaptionId?: string | null;
  onChangeText?: (val: string) => void;
  onEndEditText?: () => void;
  onChangeCaption?: (val: string) => void;
  onStartEditCaption?: () => void;
  onEndEditCaption?: () => void;
}> = ({
  el,
  allowUnpublishedMedia,
  isEditable,
  isFlipSnapshot = false,
  typewriterActive = false,
  typewriterDurationMs = 850,
  typewriterDelayMs = 0,
  typewriterKey = '0',
  editingTextId,
  editingCaptionId,
  onChangeText,
  onEndEditText,
  onChangeCaption,
  onStartEditCaption,
  onEndEditCaption,
}) => {
  if (el.type === 'photo' || el.type === 'video') {
    const m = el as MediaCanvasElement;
    if (m.styleMode === 'polaroid') {
      return (
        <div className="relative bg-[#FAF4E8] p-2 pb-6 rounded-[3px] shadow-[0_10px_24px_rgba(12,18,16,0.32)] border border-[#162844]/10">
          <div
            aria-hidden="true"
            className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-[38%] h-4 opacity-85 shadow-sm pointer-events-none"
            style={{
              backgroundColor: m.tapeColor || '#E6DCB8',
              transform: 'translateX(-50%) rotate(-2deg)',
            }}
          />
          <div className="overflow-hidden bg-[#1E2430] rounded-[1px]">
            <ResolvedMediaContent
              element={m}
              allowUnpublished={allowUnpublishedMedia}
              isEditable={isEditable}
              isFlipSnapshot={isFlipSnapshot}
            />
          </div>
          {editingCaptionId === m.id && isEditable && !isFlipSnapshot ? (
            <input
              type="text"
              autoFocus
              value={m.caption}
              onChange={(e) => onChangeCaption?.(e.target.value)}
              onBlur={() => onEndEditCaption?.()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onEndEditCaption?.();
              }}
              className="w-full mt-1.5 bg-white/80 rounded px-1 text-center font-[Caveat,cursive] text-[15px] text-[#1D283A] outline-none ring-1 ring-[#162844]/30"
            />
          ) : (
            <p
              onDoubleClick={(e) => {
                if (!isEditable || isFlipSnapshot) return;
                e.stopPropagation();
                onStartEditCaption?.();
              }}
              className="mt-1.5 text-center font-[Caveat,cursive] font-semibold text-[16px] leading-tight text-[#1D283A] truncate px-1"
            >
              {m.caption || 'Memory · 2026'}
            </p>
          )}
        </div>
      );
    }

    if (m.styleMode === 'sticker') {
      return (
        <div className="sticker-diecut">
          <ResolvedMediaContent
            element={m}
            allowUnpublished={allowUnpublishedMedia}
            isEditable={isEditable}
            isFlipSnapshot={isFlipSnapshot}
          />
        </div>
      );
    }

    return (
      <div className="shadow-[0_6px_16px_rgba(12,18,16,0.24)] rounded-[6px] overflow-hidden">
        <ResolvedMediaContent
          element={m}
          allowUnpublished={allowUnpublishedMedia}
          isEditable={isEditable}
          isFlipSnapshot={isFlipSnapshot}
        />
      </div>
    );
  }

  if (el.type === 'text') {
    const t = el as TextCanvasElement;
    const fontCls = FONT_CLASS_MAP[t.fontFamily] || 'font-display';
    const bgClasses =
      t.bgStyle === 'pill'
        ? 'px-3 py-1.5 rounded-[10px] shadow-[0_4px_12px_rgba(0,0,0,0.16)]'
        : t.bgStyle === 'tape'
        ? 'px-3 py-1 shadow-[0_3px_10px_rgba(0,0,0,0.14)] border-x-[2px] border-dashed border-black/15'
        : t.bgStyle === 'outline'
        ? 'px-2.5 py-1 rounded-[8px] border-2'
        : 'px-1 py-0.5';

    const textAlignStyle = t.align || 'center';

    return editingTextId === t.id && isEditable && !isFlipSnapshot ? (
      <textarea
        autoFocus
        rows={Math.max(1, (t.content || '').split('\n').length)}
        value={t.content}
        onChange={(e) => onChangeText?.(e.target.value)}
        onBlur={() => onEndEditText?.()}
        onClick={(e) => e.stopPropagation()}
        className={`w-full resize-none bg-white/90 outline-none ring-2 ring-[#162844]/40 rounded-[6px] leading-[1.2] ${fontCls} ${
          t.bold ? 'font-bold' : 'font-medium'
        } ${t.italic ? 'italic' : ''}`}
        style={{
          fontSize: `${t.fontSize}px`,
          color: '#162844',
          textAlign: textAlignStyle,
        }}
      />
    ) : (
      <div
        className={`w-full leading-[1.18] whitespace-pre-wrap break-words ${fontCls} ${bgClasses} ${
          t.bold ? 'font-bold' : 'font-medium'
        } ${t.italic ? 'italic' : ''}`}
        style={{
          fontSize: `${t.fontSize}px`,
          color: t.color,
          textAlign: textAlignStyle,
          backgroundColor:
            t.bgStyle === 'pill' || t.bgStyle === 'tape'
              ? t.bgColor || '#FBF7EE'
              : 'transparent',
          borderColor: t.bgStyle === 'outline' ? t.color : undefined,
          textShadow: t.bgStyle === 'none' ? '0 1px 6px rgba(0,0,0,0.12)' : undefined,
        }}
      >
        {typewriterActive ? (
          <TypewriterText
            text={t.content || 'Double tap to edit'}
            active={typewriterActive}
            durationMs={typewriterDurationMs}
            delayMs={typewriterDelayMs}
            runKey={typewriterKey}
          />
        ) : (
          t.content || 'Double tap to edit'
        )}
      </div>
    );
  }

  if (el.type === 'stat') {
    const s = el as StatCanvasElement;
    return (
      <div
        className="rounded-[10px] p-3 text-center shadow-[0_8px_20px_rgba(12,18,16,0.24)] border border-black/10"
        style={{ backgroundColor: s.bgColor, color: s.textColor }}
      >
        <div
          className="font-serif font-bold text-[30px] leading-none tabular-nums"
          style={{ color: s.accentColor }}
        >
          {s.value}
        </div>
        <div className="font-mono text-[9px] uppercase tracking-[0.14em] opacity-85 mt-1 truncate">
          {s.label}
        </div>
      </div>
    );
  }

  const b = el as BadgeCanvasElement;
  if (b.variant === 'stamp') {
    return (
      <div
        className="px-3 py-2 rounded-[6px] border-2 border-dashed text-center ink-stamp"
        style={{ borderColor: b.bgColor, color: b.bgColor }}
      >
        <div className="font-mono font-bold text-[12px] tracking-[0.14em] uppercase leading-tight">
          {b.label}
        </div>
        {b.sublabel && (
          <div className="font-mono text-[8px] tracking-[0.1em] opacity-80 mt-0.5">
            {b.sublabel}
          </div>
        )}
      </div>
    );
  }
  if (b.variant === 'tape') {
    return (
      <div
        className="px-3.5 py-1.5 text-center shadow-[0_4px_10px_rgba(0,0,0,0.16)] opacity-92 border-x border-black/10"
        style={{ backgroundColor: b.bgColor, color: b.textColor }}
      >
        <span className="font-[Caveat,cursive] font-bold text-[18px] leading-none">
          {b.label}
        </span>
      </div>
    );
  }
  return (
    <div
      className="px-3.5 py-1.5 rounded-full text-center shadow-[0_6px_14px_rgba(0,0,0,0.22)] border border-white/25"
      style={{ backgroundColor: b.bgColor, color: b.textColor }}
    >
      <span className="font-display font-bold text-[12px] tracking-[0.02em]">
        {b.label}
      </span>
    </div>
  );
};

export const PageCanvasOverlay: React.FC<PageCanvasOverlayProps> = ({
  pageKey,
  canvasData,
  isEditable,
  brush,
  selectedId,
  onSelect,
  onUpdatePage,
  pageWidth,
  pageHeight,
  allowUnpublishedMedia = false,
  isFlipSnapshot = false,
  animPhase = 'idle',
  animToken = 0,
  onTriggerNote,
  onTriggerConfetti,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeStroke, setActiveStroke] = useState<DoodleStroke | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [popId, setPopId] = useState<string | null>(null);
  const [animPanelOpen, setAnimPanelOpen] = useState(false);
  const [previewMap, setPreviewMap] = useState<Record<string, number>>({});
  const [newlyDrawnIds, setNewlyDrawnIds] = useState<Set<string>>(() => new Set());

  const dragRef = useRef<{
    mode: 'move' | 'resize' | 'rotate';
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origRot: number;
    centerX: number;
    centerY: number;
    moved: boolean;
  } | null>(null);

  const elements = canvasData?.elements || [];
  const strokes = canvasData?.strokes || [];

  const updateElements = (nextElements: CanvasElement[]) => {
    onUpdatePage(pageKey, {
      ...canvasData,
      elements: nextElements,
      strokes,
      override: canvasData?.override,
    });
  };

  const updateElementById = (id: string, patch: Partial<CanvasElement>) => {
    updateElements(
      elements.map((el) => (el.id === id ? ({ ...el, ...patch } as CanvasElement) : el))
    );
  };

  const triggerElementPreview = (id: string) => {
    setPreviewMap((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const updateElementAnim = (el: CanvasElement, patch: Partial<ElementAnimationConfig>) => {
    const nextAnim: ElementAnimationConfig = { ...(el.animation || {}), ...patch };
    updateElementById(el.id, { animation: nextAnim });
    if (patch.in !== undefined || patch.durationMs !== undefined || patch.delayMs !== undefined) {
      triggerElementPreview(el.id);
    }
  };

  useEffect(() => {
    if (!selectedId) setAnimPanelOpen(false);
  }, [selectedId]);

  const cycleMediaStyle = (el: MediaCanvasElement) => {
    const idx = STYLE_MODE_ORDER.indexOf(el.styleMode);
    const nextMode = STYLE_MODE_ORDER[(idx + 1) % STYLE_MODE_ORDER.length];
    updateElementById(el.id, { styleMode: nextMode });
    setPopId(el.id);
    window.setTimeout(() => setPopId((curr) => (curr === el.id ? null : curr)), 280);
  };

  const deleteElement = (id: string) => {
    updateElements(elements.filter((el) => el.id !== id));
    if (selectedId === id) onSelect(null);
  };

  const duplicateElement = (el: CanvasElement) => {
    const maxZ = elements.reduce((m, item) => Math.max(m, item.zIndex || 1), 1);
    const copy: CanvasElement = {
      ...JSON.parse(JSON.stringify(el)),
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: Math.min(115, el.x + 6),
      y: Math.min(115, el.y + 6),
      zIndex: maxZ + 1,
    };
    updateElements([...elements, copy]);
    onSelect(copy.id);
  };

  const bringToFront = (id: string) => {
    const maxZ = elements.reduce((m, item) => Math.max(m, item.zIndex || 1), 1);
    updateElementById(id, { zIndex: maxZ + 1 });
  };

  const clientToPagePercent = (clientX: number, clientY: number): DoodlePoint => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    };
  };

  const handleDrawPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isEditable || !brush.enabled || isFlipSnapshot) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = clientToPagePercent(e.clientX, e.clientY);
    setActiveStroke({
      id: `str_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      points: [pt],
      color: brush.color,
      width: brush.width,
      brush: brush.style,
      animation: {
        in: brush.strokeAnimIn || canvasData?.defaultStrokeAnim?.in || 'draw',
        out: brush.strokeAnimOut || canvasData?.defaultStrokeAnim?.out || 'undraw',
        durationMs: canvasData?.defaultStrokeAnim?.durationMs || 720,
      },
    });
  };

  const handleDrawPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!activeStroke) return;
    e.stopPropagation();
    const pt = clientToPagePercent(e.clientX, e.clientY);
    setActiveStroke((prev) => {
      if (!prev) return null;
      const last = prev.points[prev.points.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.6) return prev;
      return { ...prev, points: [...prev.points, pt] };
    });
  };

  const handleDrawPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!activeStroke) return;
    e.stopPropagation();
    const committed = activeStroke;
    setActiveStroke(null);
    setNewlyDrawnIds((prev) => {
      const next = new Set(prev);
      next.add(committed.id);
      return next;
    });
    onUpdatePage(pageKey, {
      ...canvasData,
      elements,
      strokes: [...strokes, committed],
      override: canvasData?.override,
    });
  };

  useEffect(() => {
    if (isFlipSnapshot) return;
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;

      if (drag.mode === 'move') {
        let nx = drag.origX + (dx / rect.width) * 100;
        let ny = drag.origY + (dy / rect.height) * 100;
        nx = Math.max(-42, Math.min(142, nx));
        ny = Math.max(-34, Math.min(134, ny));
        const snapX = Math.abs(nx - 50) < 2.2;
        const snapY = Math.abs(ny - 50) < 2.2;
        setSnapGuide({ x: snapX, y: snapY });
        if (snapX) nx = 50;
        if (snapY) ny = 50;
        updateElementById(drag.id, {
          x: Number(nx.toFixed(1)),
          y: Number(ny.toFixed(1)),
        });
      } else if (drag.mode === 'resize') {
        const deltaPct = ((dx + dy) * 0.55 / rect.width) * 100;
        const nextW = Math.max(12, Math.min(115, drag.origW + deltaPct));
        updateElementById(drag.id, { width: Number(nextW.toFixed(1)) });
      } else if (drag.mode === 'rotate') {
        const angle =
          (Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX) * 180) / Math.PI + 90;
        updateElementById(drag.id, { rotation: Number(angle.toFixed(1)) });
      }
    };

    const onUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setSnapGuide({ x: false, y: false });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  const startElementDrag = (
    e: React.PointerEvent,
    el: CanvasElement,
    mode: 'move' | 'resize' | 'rotate'
  ) => {
    if (!isEditable || brush.enabled || isFlipSnapshot) return;
    if (editingTextId === el.id || editingCaptionId === el.id) return;
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + (el.x / 100) * rect.width : e.clientX;
    const cy = rect ? rect.top + (el.y / 100) * rect.height : e.clientY;
    dragRef.current = {
      mode,
      id: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origRot: el.rotation,
      centerX: cx,
      centerY: cy,
      moved: false,
    };
  };

  const renderStroke = (stroke: DoodleStroke, idx: number, isLive = false) => {
    const d = pointsToSvgPath(stroke.points, pageWidth, pageHeight);
    if (!d) return null;
    const isHighlighter = stroke.brush === 'highlighter';
    const isNeon = stroke.brush === 'neon';
    const isDashed = stroke.brush === 'dashed';
    const isMarker = stroke.brush === 'marker';
    const strokeW = isHighlighter
      ? stroke.width * 2.6
      : isMarker
      ? stroke.width * 1.55
      : stroke.width;

    const sAnim = resolveStrokeAnimation(stroke.animation, canvasData?.defaultStrokeAnim);
    const skipEnterAnim = isLive || (newlyDrawnIds.has(stroke.id) && animPhase === 'idle');

    let animCls = '';
    let animStyle: React.CSSProperties = {};
    if (!skipEnterAnim) {
      if (animPhase === 'hidden') {
        animStyle = { opacity: 0 };
      } else if (animPhase === 'enter') {
        const delayMs = Math.min(900, idx * 110);
        if (sAnim.in === 'draw') {
          animCls = 'stroke-in-draw';
          animStyle = { animationDuration: `${sAnim.durationMs}ms`, animationDelay: `${delayMs}ms` };
        } else if (sAnim.in === 'fade') {
          animCls = 'anim-in-fade';
          animStyle = { animationDuration: `${Math.min(700, sAnim.durationMs)}ms`, animationDelay: `${delayMs}ms` };
        } else if (sAnim.in === 'pop') {
          animCls = 'stroke-in-pop';
          animStyle = { animationDuration: `${Math.min(600, sAnim.durationMs)}ms`, animationDelay: `${delayMs}ms` };
        } else if (sAnim.in === 'zoom') {
          animCls = 'stroke-in-zoom';
          animStyle = { animationDuration: `${Math.min(600, sAnim.durationMs)}ms`, animationDelay: `${delayMs}ms` };
        }
      } else if (animPhase === 'exit') {
        if (sAnim.out === 'undraw') {
          animCls = 'stroke-out-undraw';
          animStyle = { animationDuration: '280ms' };
        } else if (sAnim.out === 'fade') {
          animCls = 'anim-out-fade';
          animStyle = { animationDuration: '260ms' };
        } else if (sAnim.out === 'zoom') {
          animCls = 'stroke-out-zoom';
          animStyle = { animationDuration: '260ms' };
        } else {
          animStyle = { opacity: 0 };
        }
      }
    }

    const usePathLength = animCls === 'stroke-in-draw' || animCls === 'stroke-out-undraw';
    const dashedProp =
      !usePathLength && isDashed ? `${strokeW * 2} ${strokeW * 1.8}` : undefined;

    return (
      <g key={`${stroke.id}-${animPhase}-${animToken}`}>
        {isNeon && (
          <path
            d={d}
            pathLength={usePathLength ? 100 : undefined}
            fill="none"
            stroke={stroke.color}
            strokeWidth={strokeW * 2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={animPhase === 'hidden' ? 0 : 0.32}
            className={animCls}
            style={animStyle}
          />
        )}
        <path
          d={d}
          pathLength={usePathLength ? 100 : undefined}
          fill="none"
          stroke={isNeon ? '#ffffff' : stroke.color}
          strokeWidth={isNeon ? Math.max(1.5, strokeW * 0.55) : strokeW}
          strokeLinecap={isHighlighter ? 'square' : 'round'}
          strokeLinejoin="round"
          strokeDasharray={dashedProp}
          opacity={animPhase === 'hidden' ? 0 : isHighlighter ? 0.38 : 0.96}
          className={animCls}
          style={animStyle}
        />
      </g>
    );
  };

  const selectedElement =
    isEditable && !brush.enabled && selectedId && !isFlipSnapshot
      ? elements.find((el) => el.id === selectedId) || null
      : null;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-visible"
      style={{ zIndex: 25, pointerEvents: 'none' }}
    >
      {isEditable && !isFlipSnapshot && (snapGuide.x || snapGuide.y) && (
        <div className="absolute inset-0 pointer-events-none z-40">
          {snapGuide.x && (
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[1px] bg-[#D24937]/70 border-l border-dashed border-[#D24937]" />
          )}
          {snapGuide.y && (
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1px] bg-[#D24937]/70 border-t border-dashed border-[#D24937]" />
          )}
        </div>
      )}

      {/* Vector SVG Doodle Layer — animates with trail/fade/pop AFTER page settles! */}
      <svg
        viewBox={`0 0 ${pageWidth} ${pageHeight}`}
        preserveAspectRatio="none"
        className={`absolute inset-0 w-full h-full overflow-visible ${
          isEditable && brush.enabled && !isFlipSnapshot
            ? 'pointer-events-auto cursor-crosshair touch-none'
            : 'pointer-events-none'
        }`}
        style={{
          zIndex: brush.enabled ? 45 : 22,
          visibility: animPhase === 'hidden' ? 'hidden' : 'visible',
        }}
        onPointerDown={handleDrawPointerDown}
        onPointerMove={handleDrawPointerMove}
        onPointerUp={handleDrawPointerUp}
        onPointerCancel={handleDrawPointerUp}
      >
        {animPhase !== 'hidden' && strokes.map((s, idx) => renderStroke(s, idx, false))}
        {activeStroke && renderStroke(activeStroke, 0, true)}
      </svg>

      {/* Freeform Elements Layer — clean enter/loop/exit choreography! */}
      {animPhase !== 'hidden' &&
        elements.map((el, idx) => {
          const isSelected = isEditable && !brush.enabled && selectedId === el.id && !isFlipSnapshot;
          const isPop = popId === el.id;
          const hasVisitorAction =
            !isEditable &&
            !isFlipSnapshot &&
            el.clickAction &&
            el.clickAction.type !== 'none';

          const anim = resolveElementAnimation(el, idx);
          const previewTick = previewMap[el.id] || 0;
          const isPreviewing = previewTick > 0;
          const isCurrentlyEditing = editingTextId === el.id || editingCaptionId === el.id;

          let phaseClass = '';
          let phaseStyle: React.CSSProperties = {};
          if (animPhase === 'exit') {
            phaseClass = getAnimOutClass(anim.out);
            phaseStyle = {
              animationDuration: `${anim.outDurationMs}ms`,
              animationDelay: '0ms',
            };
          } else if (animPhase === 'enter' || isPreviewing) {
            phaseClass = getAnimInClass(anim.in);
            phaseStyle = {
              animationDuration: `${anim.durationMs}ms`,
              animationDelay: isPreviewing ? '0ms' : `${anim.delayMs}ms`,
            };
          }

          const loopActive =
            (animPhase === 'enter' || animPhase === 'idle') &&
            anim.loop !== 'none' &&
            !isCurrentlyEditing &&
            !dragRef.current;
          const loopClass = loopActive ? getAnimLoopClass(anim.loop) : '';

          const useTypewriter =
            el.type === 'text' &&
            anim.in === 'typewriter' &&
            (animPhase === 'enter' || isPreviewing) &&
            !isCurrentlyEditing;

          return (
            <div
              key={el.id}
              data-interactive={
                (isEditable || hasVisitorAction || el.type === 'video') && animPhase !== 'exit'
                  ? 'true'
                  : undefined
              }
              onPointerDown={(e) => startElementDrag(e, el, 'move')}
              onClick={(e) => {
                if (isFlipSnapshot || animPhase === 'exit') return;
                if (!isEditable) {
                  if (!hasVisitorAction) return;
                  e.stopPropagation();
                  if (el.clickAction?.type === 'confetti') {
                    onTriggerConfetti?.(e.clientX, e.clientY);
                    setPopId(el.id);
                    window.setTimeout(() => setPopId((curr) => (curr === el.id ? null : curr)), 280);
                  } else if (el.clickAction?.type === 'note' && el.clickAction.value) {
                    onTriggerNote?.(el.clickAction.value);
                  } else if (el.clickAction?.type === 'link' && el.clickAction.value) {
                    const rawUrl = el.clickAction.value.trim();
                    if (/^https?:\/\//i.test(rawUrl)) {
                      const a = document.createElement('a');
                      a.href = rawUrl;
                      a.target = '_blank';
                      a.rel = 'noopener noreferrer';
                      a.click();
                    }
                  }
                  return;
                }
                if (brush.enabled) return;
                e.stopPropagation();
                if (dragRef.current?.moved) return;
                if (selectedId === el.id) {
                  if (el.type === 'photo' || el.type === 'video') {
                    cycleMediaStyle(el as MediaCanvasElement);
                  } else if (el.type === 'text') {
                    setEditingTextId(el.id);
                  }
                } else {
                  onSelect(el.id);
                }
              }}
              className={`absolute select-none ${
                isEditable && !brush.enabled && !isFlipSnapshot && animPhase !== 'exit'
                  ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none'
                  : !isFlipSnapshot && animPhase !== 'exit' && (hasVisitorAction || el.type === 'video')
                  ? 'pointer-events-auto cursor-pointer'
                  : 'pointer-events-none'
              }`}
              style={{
                left: `${el.x}%`,
                top: `${el.y}%`,
                width: `${el.width}%`,
                transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
                zIndex: isSelected ? 60 : 24 + (el.zIndex || 1),
              }}
            >
              {/* Layer 1: Enter / Exit Animation */}
              <div
                key={`anim-${animPhase}-${animToken}-${previewTick}`}
                className={phaseClass}
                style={phaseStyle}
              >
                {/* Layer 2: Continuous Loop Animation */}
                <div className={`${loopClass} ${isPop ? 'animate-sticker-pop' : ''}`}>
                  <CanvasElementVisual
                    el={el}
                    allowUnpublishedMedia={allowUnpublishedMedia}
                    isEditable={isEditable}
                    isFlipSnapshot={isFlipSnapshot}
                    typewriterActive={useTypewriter}
                    typewriterDurationMs={anim.durationMs}
                    typewriterDelayMs={isPreviewing ? 0 : anim.delayMs}
                    typewriterKey={`${animToken}-${previewTick}`}
                    editingTextId={editingTextId}
                    editingCaptionId={editingCaptionId}
                    onChangeText={(val) => updateElementById(el.id, { content: val })}
                    onEndEditText={() => setEditingTextId(null)}
                    onChangeCaption={(val) => updateElementById(el.id, { caption: val })}
                    onStartEditCaption={() => setEditingCaptionId(el.id)}
                    onEndEditCaption={() => setEditingCaptionId(null)}
                  />
                </div>
              </div>

              {isSelected && animPhase !== 'exit' && (
                <>
                  <div className="absolute -inset-1.5 rounded-[8px] border-2 border-[#D24937] pointer-events-none shadow-[0_0_0_1px_rgba(255,255,255,0.85)]" />
                  <button
                    type="button"
                    data-interactive="true"
                    aria-label="Rotate element"
                    onPointerDown={(e) => startElementDrag(e, el, 'rotate')}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white text-[#162844] border border-[#162844]/25 shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    data-interactive="true"
                    aria-label="Resize element"
                    onPointerDown={(e) => startElementDrag(e, el, 'resize')}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute -bottom-3 -right-3 w-6 h-6 rounded-full bg-[#D24937] text-white border-2 border-white shadow-md flex items-center justify-center cursor-nwse-resize"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </button>
                </>
              )}
            </div>
          );
        })}

      {/* Floating Contextual Mini-Toolbar (outside camera scale distortion) */}
      {selectedElement && (
        <div
          data-interactive="true"
          onClick={(e) => e.stopPropagation()}
          className="fixed left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 px-2 py-1.5 rounded-full bg-[#12261c]/95 backdrop-blur-md border border-white/18 shadow-[0_10px_28px_rgba(4,12,8,0.45)] text-[#FBF7EE] max-w-[94vw] overflow-x-auto no-scrollbar pointer-events-auto"
          style={{ bottom: 'max(5.2rem, calc(env(safe-area-inset-bottom) + 4.4rem))' }}
        >
          {(selectedElement.type === 'photo' || selectedElement.type === 'video') && (
            <>
              <button
                type="button"
                onClick={() => cycleMediaStyle(selectedElement as MediaCanvasElement)}
                className="flex items-center gap-1 px-2.5 h-8 rounded-full bg-[#F8D57E] text-[#162844] font-mono text-[10px] font-semibold cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3" />
                <span>{STYLE_MODE_LABELS[(selectedElement as MediaCanvasElement).styleMode]}</span>
              </button>
              {(selectedElement as MediaCanvasElement).styleMode === 'polaroid' && (
                <button
                  type="button"
                  onClick={() => setEditingCaptionId(selectedElement.id)}
                  className="px-2.5 h-8 rounded-full bg-white/12 hover:bg-white/20 font-mono text-[10px] cursor-pointer whitespace-nowrap"
                >
                  Caption
                </button>
              )}
            </>
          )}

          {selectedElement.type === 'text' && (() => {
            const t = selectedElement as TextCanvasElement;
            const fonts: { id: CanvasFontFamily; label: string }[] = [
              { id: 'display', label: 'Sans' },
              { id: 'serif', label: 'Serif' },
              { id: 'mono', label: 'Mono' },
              { id: 'hand', label: 'Hand' },
            ];
            const bgs: TextBgStyle[] = ['none', 'pill', 'tape', 'outline'];
            return (
              <>
                <button
                  type="button"
                  onClick={() => setEditingTextId(t.id)}
                  className="px-2.5 h-8 rounded-full bg-white/15 hover:bg-white/25 font-mono text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (fonts.findIndex((f) => f.id === t.fontFamily) + 1) % fonts.length;
                    updateElementById(t.id, { fontFamily: fonts[nextIdx].id });
                  }}
                  className="px-2 h-8 rounded-full bg-white/10 hover:bg-white/20 font-mono text-[10px] cursor-pointer whitespace-nowrap"
                >
                  {fonts.find((f) => f.id === t.fontFamily)?.label || 'Font'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextBg = bgs[(bgs.indexOf(t.bgStyle) + 1) % bgs.length];
                    updateElementById(t.id, { bgStyle: nextBg });
                  }}
                  className="px-2 h-8 rounded-full bg-white/10 hover:bg-white/20 font-mono text-[10px] cursor-pointer whitespace-nowrap"
                >
                  Bg:{t.bgStyle}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextAlign = t.align === 'left' ? 'center' : t.align === 'center' ? 'right' : 'left';
                    updateElementById(t.id, { align: nextAlign });
                  }}
                  aria-label="Toggle alignment"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  {t.align === 'left' ? (
                    <AlignLeft className="w-3.5 h-3.5" />
                  ) : t.align === 'right' ? (
                    <AlignRight className="w-3.5 h-3.5" />
                  ) : (
                    <AlignCenter className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => updateElementById(t.id, { bold: !t.bold })}
                  className={`w-8 h-8 rounded-full font-display text-[12px] font-bold cursor-pointer ${
                    t.bold ? 'bg-white text-[#162844]' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  B
                </button>
                <div className="flex items-center gap-1 px-1">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateElementById(t.id, { color: c })}
                      className={`w-5 h-5 rounded-full border cursor-pointer shrink-0 ${
                        t.color === c ? 'border-[#F8D57E] scale-110' : 'border-white/40'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </>
            );
          })()}

          {selectedElement.type === 'stat' && (() => {
            const s = selectedElement as StatCanvasElement;
            return (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={s.value}
                  onChange={(e) => updateElementById(s.id, { value: e.target.value })}
                  aria-label="Stat value"
                  placeholder="365"
                  className="w-16 px-2 h-8 rounded-full bg-white/15 text-[#FBF7EE] font-mono text-[11px] font-bold text-center outline-none focus:ring-1 focus:ring-[#F8D57E]"
                />
                <input
                  type="text"
                  value={s.label}
                  onChange={(e) => updateElementById(s.id, { label: e.target.value })}
                  aria-label="Stat label"
                  placeholder="Label"
                  className="w-28 px-2.5 h-8 rounded-full bg-white/15 text-[#FBF7EE] font-mono text-[10px] outline-none focus:ring-1 focus:ring-[#F8D57E]"
                />
              </div>
            );
          })()}

          {selectedElement.type === 'badge' && (() => {
            const b = selectedElement as BadgeCanvasElement;
            const variants: BadgeCanvasElement['variant'][] = ['pill', 'stamp', 'tape'];
            return (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={b.label}
                  onChange={(e) => updateElementById(b.id, { label: e.target.value })}
                  aria-label="Badge label"
                  placeholder="Badge text"
                  className="w-32 px-2.5 h-8 rounded-full bg-white/15 text-[#FBF7EE] font-display text-[11px] outline-none focus:ring-1 focus:ring-[#F8D57E]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nextV = variants[(variants.indexOf(b.variant) + 1) % variants.length];
                    updateElementById(b.id, { variant: nextV });
                  }}
                  className="px-2.5 h-8 rounded-full bg-white/12 hover:bg-white/20 font-mono text-[10px] cursor-pointer whitespace-nowrap"
                >
                  {b.variant}
                </button>
              </div>
            );
          })()}

          {/* Customizable interactive click action for visitors! */}
          <button
            type="button"
            title="Atur interaksi saat diklik pengunjung"
            onClick={() => {
              const curr = selectedElement.clickAction?.type || 'none';
              const nextType = ACTION_ORDER[(ACTION_ORDER.indexOf(curr) + 1) % ACTION_ORDER.length];
              updateElementById(selectedElement.id, {
                clickAction: {
                  type: nextType,
                  value:
                    selectedElement.clickAction?.value ||
                    (nextType === 'note'
                      ? 'Momen paling berkesan di 2026!'
                      : nextType === 'link'
                      ? 'https://'
                      : ''),
                },
              });
            }}
            className={`flex items-center gap-1 px-2.5 h-8 rounded-full font-mono text-[10px] cursor-pointer whitespace-nowrap shrink-0 ${
              selectedElement.clickAction && selectedElement.clickAction.type !== 'none'
                ? 'bg-[#22C55E]/25 text-[#DCFCE7] border border-[#22C55E]/40'
                : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <PartyPopper className="w-3 h-3" />
            <span>{ACTION_LABELS[selectedElement.clickAction?.type || 'none']}</span>
          </button>

          {(selectedElement.clickAction?.type === 'note' ||
            selectedElement.clickAction?.type === 'link') && (
            <input
              type="text"
              value={selectedElement.clickAction.value || ''}
              onChange={(e) =>
                updateElementById(selectedElement.id, {
                  clickAction: {
                    type: selectedElement.clickAction!.type,
                    value: e.target.value,
                  },
                })
              }
              placeholder={
                selectedElement.clickAction.type === 'link'
                  ? 'https://...'
                  : 'Tulis catatan popup…'
              }
              className="w-36 px-2.5 h-8 rounded-full bg-white/15 text-[#FBF7EE] font-display text-[10.5px] outline-none focus:ring-1 focus:ring-[#F8D57E] shrink-0"
            />
          )}

          {/* Animation Panel Toggle */}
          <button
            type="button"
            title="Atur animasi masuk, keluar & loop"
            onClick={() => setAnimPanelOpen((v) => !v)}
            className={`flex items-center gap-1 px-2.5 h-8 rounded-full font-mono text-[10px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              animPanelOpen
                ? 'bg-[#F8D57E] text-[#162844]'
                : 'bg-white/15 hover:bg-white/25 text-[#FBF7EE]'
            }`}
          >
            <Wand2 className="w-3 h-3" />
            <span>Anim</span>
          </button>

          <button
            type="button"
            title="Bring to front"
            onClick={() => bringToFront(selectedElement.id)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Duplicate"
            onClick={() => duplicateElement(selectedElement)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={() => deleteElement(selectedElement.id)}
            className="w-8 h-8 rounded-full bg-[#D24937]/85 hover:bg-[#D24937] text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Compact Popover Animation Customizer right above the mini-toolbar */}
      {selectedElement && animPanelOpen && (() => {
        const currIdx = elements.findIndex((item) => item.id === selectedElement.id);
        const eff = resolveElementAnimation(selectedElement, Math.max(0, currIdx));
        const inOptions = ANIM_IN_PRESETS.filter(
          (p) => !p.textOnly || selectedElement.type === 'text'
        );

        return (
          <div
            data-interactive="true"
            onClick={(e) => e.stopPropagation()}
            className="fixed left-1/2 -translate-x-1/2 z-50 w-[min(340px,94vw)] rounded-2xl bg-[#12261c]/96 backdrop-blur-md border border-[#F8D57E]/30 shadow-[0_18px_48px_rgba(4,12,8,0.58)] p-3.5 text-[#FBF7EE] space-y-2.5 pointer-events-auto"
            style={{ bottom: 'max(8.7rem, calc(env(safe-area-inset-bottom) + 7.9rem))' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#F8D57E]">
                Animasi Elemen
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerElementPreview(selectedElement.id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F8D57E] text-[#162844] font-mono text-[9.5px] font-bold cursor-pointer hover:bg-[#fae29f]"
                >
                  <Play className="w-2.5 h-2.5" />
                  <span>Putar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAnimPanelOpen(false)}
                  aria-label="Tutup animasi"
                  className="w-6 h-6 rounded-full hover:bg-white/14 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Masuk (Enter) */}
            <div className="space-y-1">
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#EEF6EF]/70">
                Masuk (In)
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {inOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateElementAnim(selectedElement, { in: opt.id })}
                    className={`px-2 py-1 rounded-full font-mono text-[9.5px] cursor-pointer transition-colors ${
                      eff.in === opt.id
                        ? 'bg-[#F8D57E] text-[#162844] font-semibold'
                        : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Keluar (Exit) */}
            <div className="space-y-1">
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#EEF6EF]/70">
                Keluar (Out)
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {ANIM_OUT_PRESETS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateElementAnim(selectedElement, { out: opt.id })}
                    className={`px-2 py-1 rounded-full font-mono text-[9.5px] cursor-pointer transition-colors ${
                      eff.out === opt.id
                        ? 'bg-[#D24937] text-white font-semibold'
                        : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Loop */}
            <div className="space-y-1">
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#EEF6EF]/70">
                Loop (Terus-menerus)
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {ANIM_LOOP_PRESETS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateElementAnim(selectedElement, { loop: opt.id })}
                    className={`px-2 py-1 rounded-full font-mono text-[9.5px] cursor-pointer transition-colors ${
                      eff.loop === opt.id
                        ? 'bg-[#22C55E] text-[#0b2316] font-semibold'
                        : 'bg-white/10 text-[#EEF6EF] hover:bg-white/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Timing Sliders */}
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-white/12">
              <label className="space-y-0.5">
                <div className="flex justify-between font-mono text-[9px] text-[#EEF6EF]/75 tabular-nums">
                  <span>Durasi</span>
                  <span>{eff.durationMs}ms</span>
                </div>
                <input
                  type="range"
                  min={250}
                  max={1600}
                  step={50}
                  value={eff.durationMs}
                  onChange={(e) =>
                    updateElementAnim(selectedElement, { durationMs: Number(e.target.value) })
                  }
                  className="w-full accent-[#F8D57E]"
                />
              </label>
              <label className="space-y-0.5">
                <div className="flex justify-between font-mono text-[9px] text-[#EEF6EF]/75 tabular-nums">
                  <span>Delay</span>
                  <span>{eff.delayMs}ms</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1500}
                  step={50}
                  value={eff.delayMs}
                  onChange={(e) =>
                    updateElementAnim(selectedElement, { delayMs: Number(e.target.value) })
                  }
                  className="w-full accent-[#F8D57E]"
                />
              </label>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
