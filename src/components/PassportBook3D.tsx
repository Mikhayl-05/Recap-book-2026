import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CanvasElement,
  PageCanvasData,
  PassportData,
} from '../types/passport';
import { FrontCover, BackCover } from './pages/CoverPage';
import { ProfileLeftPage, MonthlyStampsRightPage } from './pages/ProfileStampSpread';
import { HighlightLeftPage, HighlightRightPage } from './pages/HighlightSpread';
import { MilestonesLeftPage, MilestonesRightPage } from './pages/MilestonesSpread';
import { RhythmLeftPage, RhythmRightPage } from './pages/RhythmSpread';
import { SummaryLeftPage, ExitStampRightPage } from './pages/SummaryExitSpread';
import { BlankNotesSheet, CustomPageSheet } from './pages/CustomPageSheet';
import {
  ActiveBrushConfig,
  CanvasAnimPhase,
  CanvasElementVisual,
  PageCanvasOverlay,
} from './PageCanvasOverlay';
import { CuttingMatBackground } from './CuttingMatBackground';

export function getTotalSpreads(customCount: number): number {
  const extraSheets = customCount > 0 ? Math.ceil(customCount / 2) : 0;
  return 6 + extraSheets;
}

export function getSpreadLabels(customCount: number): string[] {
  const labels = [
    'Cover',
    '01 · Profile',
    '02 · Highlight',
    '03 · Memories',
    '04 · Rhythm',
  ];
  const extraSheets = customCount > 0 ? Math.ceil(customCount / 2) : 0;
  if (extraSheets === 0) {
    labels.push('05 · Closing');
  } else {
    labels.push('05 · Summary');
    for (let i = 0; i < extraSheets; i++) {
      labels.push(`${String(6 + i).padStart(2, '0')} · Custom`);
    }
  }
  labels.push('Back');
  return labels;
}

export interface BookPageDescriptor {
  key: string;
  node: React.ReactNode;
  isCover?: boolean;
  backColor: string;
}

export interface SpreadDescriptor {
  left: BookPageDescriptor | null;
  right: BookPageDescriptor | null;
}

export function getActivePageKeyForSpread(data: PassportData, spread: number): string {
  const customPages = data.customPages || [];
  const totalSpreads = getTotalSpreads(customPages.length);
  if (spread <= 0) return 'cover-front';
  if (spread >= totalSpreads) return 'cover-back';
  if (spread === 1) return 'page-stamps';
  if (spread === 2) return 'page-highlight-r';
  if (spread === 3) return 'page-milestones-r';
  if (spread === 4) return 'page-rhythm-r';
  if (spread === 5) return customPages[0] ? `cp-${customPages[0].id}` : 'page-closing';
  const pairStart = (spread - 5) * 2;
  const target = customPages[pairStart];
  return target ? `cp-${target.id}` : 'page-closing';
}

export const PAGE_W = 430;
export const PAGE_H = 580;

interface PassportBook3DProps {
  data: PassportData;
  spread: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  pan: { x: number; y: number };
  onPanChange: (pan: { x: number; y: number }) => void;
  onResetCamera: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleStamp: (id: string) => void;
  onAddCustomPage: () => void;
  onJumpSpread: (spread: number) => void;
  isEditMode: boolean;
  allowUnpublishedMedia: boolean;
  brush: ActiveBrushConfig;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  activeCanvasPageKey: string;
  onActivePageKeyChange: (key: string) => void;
  onUpdateCanvasPage: (pageKey: string, next: PageCanvasData) => void;
  onTriggerNote: (text: string) => void;
  onTriggerConfetti: (clientX: number, clientY: number) => void;
  onFlipStart?: (direction: 'next' | 'prev') => void;
}

interface FlipTransitionState {
  direction: 'next' | 'prev';
  fromIdx: number;
  toIdx: number;
  token: number;
}

interface OverhangItem {
  pageKey: string;
  spreadIdx: number;
  side: 'left' | 'right';
  el: CanvasElement;
}

/** Detect any element sticking out beyond the paper border so it stays visible even when closed! */
function isOverhangingElement(el: CanvasElement): boolean {
  const halfW = (el.width || 30) / 2;
  return (
    el.x - halfW < 2 ||
    el.x + halfW > 98 ||
    el.y < 10 ||
    el.y > 90
  );
}

export const PassportBook3D: React.FC<PassportBook3DProps> = React.memo(
  ({
    data,
    spread,
    zoom,
    onZoomChange,
    pan,
    onPanChange,
    onResetCamera,
    onNext,
    onPrev,
    onToggleStamp,
    onAddCustomPage,
    onJumpSpread,
    isEditMode,
    allowUnpublishedMedia,
    brush,
    selectedElementId,
    onSelectElement,
    activeCanvasPageKey,
    onActivePageKeyChange,
    onUpdateCanvasPage,
    onTriggerNote,
    onTriggerConfetti,
    onFlipStart,
  }) => {
    const customPages = data.customPages || [];
    const totalSpreads = getTotalSpreads(customPages.length);

    const [baseScale, setBaseScale] = useState(1);
    const [restIdx, setRestIdx] = useState(spread);
    const [flip, setFlip] = useState<FlipTransitionState | null>(null);
    const [animPhase, setAnimPhase] = useState<CanvasAnimPhase>('enter');
    const [animToken, setAnimToken] = useState(1);

    const flipTokenRef = useRef(0);
    const safetyTimerRef = useRef<number | null>(null);
    const exitTimerRef = useRef<number | null>(null);
    const settleIdleTimerRef = useRef<number | null>(null);
    const onFlipStartRef = useRef(onFlipStart);
    onFlipStartRef.current = onFlipStart;

    const getSpreadHasAnimatedContent = (idx: number): boolean => {
      const keys: string[] = [];
      if (idx === 0) keys.push('cover-front');
      else if (idx >= totalSpreads) keys.push('cover-back');
      else if (idx === 1) keys.push('page-profile', 'page-stamps');
      else if (idx === 2) keys.push('page-highlight-l', 'page-highlight-r');
      else if (idx === 3) keys.push('page-milestones-l', 'page-milestones-r');
      else if (idx === 4) keys.push('page-rhythm-l', 'page-rhythm-r');
      else if (idx === 5) {
        keys.push('page-summary');
        keys.push(customPages[0] ? `cp-${customPages[0].id}` : 'page-closing');
      } else {
        const pairStart = (idx - 5) * 2;
        if (customPages[pairStart - 1]) keys.push(`cp-${customPages[pairStart - 1].id}`);
        if (customPages[pairStart]) keys.push(`cp-${customPages[pairStart].id}`);
        else keys.push('page-closing');
      }
      return keys.some((k) => {
        const c = data.canvasPages?.[k];
        return Boolean((c?.elements?.length || 0) > 0 || (c?.strokes?.length || 0) > 0);
      });
    };

    const startFlipNow = (fromIdx: number, toIdx: number) => {
      const direction: 'next' | 'prev' = toIdx > fromIdx ? 'next' : 'prev';
      const token = ++flipTokenRef.current;
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      setAnimPhase('hidden');
      setFlip({ direction, fromIdx, toIdx, token });
      onFlipStartRef.current?.(direction);

      safetyTimerRef.current = window.setTimeout(() => {
        setFlip((curr) => {
          if (curr?.token === token) {
            setRestIdx(toIdx);
            setAnimToken((t) => t + 1);
            setAnimPhase('enter');
            return null;
          }
          return curr;
        });
      }, 720);
    };

    // Choreograph clean 2-phase transitions:
    // 1) Elements play custom EXIT animation while page rests flat
    // 2) Bare 3D paper leaf turns smoothly (zero sticker glitch/clipping!)
    // 3) Once settled, newly opened spread elements play custom ENTER (+ Loop)!
    useEffect(() => {
      const clampedTarget = Math.max(0, Math.min(totalSpreads, spread));
      if (clampedTarget === restIdx && !flip) return;
      if (flip && flip.toIdx === clampedTarget) return;

      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      if (settleIdleTimerRef.current) {
        window.clearTimeout(settleIdleTimerRef.current);
        settleIdleTimerRef.current = null;
      }

      // If already mid-flip, jump cleanly right away
      if (flip) {
        startFlipNow(flip.toIdx, clampedTarget);
        return;
      }

      const hasContent = getSpreadHasAnimatedContent(restIdx);
      if (!hasContent) {
        startFlipNow(restIdx, clampedTarget);
        return;
      }

      // Play snappy exit animations first, THEN flip the clean sheet!
      setAnimPhase('exit');
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        startFlipNow(restIdx, clampedTarget);
      }, 310);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [spread, totalSpreads]);

    // After enter animation plays out, settle cleanly into idle (keeping loops running)
    useEffect(() => {
      if (animPhase !== 'enter') return;
      if (settleIdleTimerRef.current) window.clearTimeout(settleIdleTimerRef.current);
      settleIdleTimerRef.current = window.setTimeout(() => {
        setAnimPhase((curr) => (curr === 'enter' ? 'idle' : curr));
      }, 1750);
      return () => {
        if (settleIdleTimerRef.current) window.clearTimeout(settleIdleTimerRef.current);
      };
    }, [animPhase, animToken]);

    useEffect(() => {
      return () => {
        if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
        if (settleIdleTimerRef.current) window.clearTimeout(settleIdleTimerRef.current);
      };
    }, []);

    const handleFlipEnd = (token: number, toIdx: number) => {
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
      setFlip((curr) => {
        if (curr?.token === token) {
          setRestIdx(toIdx);
          setAnimToken((t) => t + 1);
          setAnimPhase('enter');
          return null;
        }
        return curr;
      });
    };

    // Fit 2-page spread cleanly in every viewport (320px mobile -> 1440px+ desktop!)
    useEffect(() => {
      const updateScale = () => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rightReserve = isEditMode && vw < 640 ? 44 : isEditMode ? 68 : 0;
        const horizPad = (vw < 640 ? 24 : vw < 1024 ? 54 : 112) + rightReserve;
        const vertPad = vw < 640 ? 164 : 182;
        const availW = Math.max(250, vw - horizPad);
        const availH = Math.max(240, vh - vertPad);
        const activeSpread = flip ? flip.toIdx : restIdx;
        const isClosed = activeSpread === 0 || activeSpread === totalSpreads;
        const neededW = isClosed ? PAGE_W + 96 : PAGE_W * 2 + 120;
        const neededH = PAGE_H + 80;
        const nextScale = Math.min(1.04, availW / neededW, availH / neededH);
        setBaseScale(Math.max(0.32, Number(nextScale.toFixed(3))));
      };

      updateScale();
      window.addEventListener('resize', updateScale);
      return () => window.removeEventListener('resize', updateScale);
    }, [restIdx, flip, totalSpreads, isEditMode]);

    // Gesture tracking: 2-finger pinch zoom, wheel/trackpad pinch zoom, drag pan, double-tap reset
    const touchStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
    const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
    const mouseDragRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
    const lastTapRef = useRef<number>(0);

    const maxPan = useMemo(() => {
      if (zoom <= 1.02) return { x: 0, y: 0 };
      const extraW = window.innerWidth * (zoom - 1) * 0.6;
      const extraH = window.innerHeight * (zoom - 1) * 0.6;
      return {
        x: Math.max(160, Math.round(extraW + 140)),
        y: Math.max(120, Math.round(extraH + 110)),
      };
    }, [zoom]);

    const clampPan = (nx: number, ny: number) => ({
      x: Math.max(-maxPan.x, Math.min(maxPan.x, nx)),
      y: Math.max(-maxPan.y, Math.min(maxPan.y, ny)),
    });

    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
      if (brush.enabled) return;
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchStartRef.current = { dist: Math.hypot(dx, dy), zoom };
        touchStartRef.current = null;
        return;
      }
      const target = e.target as HTMLElement;
      if (target.closest('[data-interactive="true"]')) {
        touchStartRef.current = null;
        return;
      }
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: pan.x,
        panY: pan.y,
      };
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
      if (brush.enabled) return;
      if (e.touches.length === 2 && pinchStartRef.current) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (pinchStartRef.current.dist > 10) {
          const nextZoom = Math.max(
            0.78,
            Math.min(3.0, pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist))
          );
          onZoomChange(Number(nextZoom.toFixed(2)));
        }
        return;
      }
      if (e.touches.length === 1 && touchStartRef.current && zoom > 1.03) {
        const dx = e.touches[0].clientX - touchStartRef.current.x;
        const dy = e.touches[0].clientY - touchStartRef.current.y;
        onPanChange(clampPan(touchStartRef.current.panX + dx, touchStartRef.current.panY + dy));
      }
    };

    const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
      if (pinchStartRef.current && e.touches.length < 2) {
        pinchStartRef.current = null;
      }
      if (!touchStartRef.current) return;
      const start = touchStartRef.current;
      touchStartRef.current = null;

      // Double-tap empty background resets zoom cleanly
      if (e.changedTouches.length > 0) {
        const dx = Math.abs(e.changedTouches[0].clientX - start.x);
        const dy = Math.abs(e.changedTouches[0].clientY - start.y);
        if (dx < 10 && dy < 10) {
          const now = Date.now();
          if (now - lastTapRef.current < 280) {
            onResetCamera();
            lastTapRef.current = 0;
            return;
          }
          lastTapRef.current = now;
        } else if (!isEditMode && zoom <= 1.04) {
          const sdx = e.changedTouches[0].clientX - start.x;
          const sdy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(sdx) > 40 && Math.abs(sdx) > Math.abs(sdy) * 1.15) {
            if (sdx < 0) onNext();
            else onPrev();
          }
        }
      }
    };

    // Desktop trackpad pinch / mouse wheel zoom
    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
      if (brush.enabled) return;
      if (Math.abs(e.deltaY) < 1) return;
      const factor = e.ctrlKey ? -0.012 : -0.0022;
      const nextZoom = Math.max(0.78, Math.min(3.0, zoom + e.deltaY * factor));
      onZoomChange(Number(nextZoom.toFixed(2)));
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
      if (brush.enabled || zoom <= 1.03) return;
      const target = e.target as HTMLElement;
      if (target.closest('[data-interactive="true"]')) return;
      mouseDragRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
        moved: false,
      };
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!mouseDragRef.current) return;
      const dx = e.clientX - mouseDragRef.current.x;
      const dy = e.clientY - mouseDragRef.current.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) mouseDragRef.current.moved = true;
      onPanChange(clampPan(mouseDragRef.current.panX + dx, mouseDragRef.current.panY + dy));
    };

    const handleMouseUp = () => {
      window.setTimeout(() => {
        mouseDragRef.current = null;
      }, 0);
    };

    const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (mouseDragRef.current?.moved || brush.enabled) return;
      const target = e.target as HTMLElement;
      if (target.closest('[data-interactive="true"]')) return;

      if (isEditMode) {
        onSelectElement(null);
        return;
      }

      if (zoom > 1.08) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const center = rect.width / 2;
      if (spread === 0) onNext();
      else if (spread === totalSpreads) onPrev();
      else if (clickX >= center) onNext();
      else onPrev();
    };

    const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-interactive="true"]')) return;
      if (zoom > 1.05 || pan.x !== 0 || pan.y !== 0) {
        onResetCamera();
      }
    };

    // Assemble pure 2P spreads
    const spreads: SpreadDescriptor[] = useMemo(() => {
      const sheets: { front: BookPageDescriptor; back: BookPageDescriptor }[] = [
        {
          front: { key: 'cover-front', node: <FrontCover data={data} />, isCover: true, backColor: data.colors.coverTint },
          back: { key: 'page-profile', node: <ProfileLeftPage data={data} />, backColor: '#FBF7EE' },
        },
        {
          front: { key: 'page-stamps', node: <MonthlyStampsRightPage data={data} onToggleStamp={onToggleStamp} />, backColor: '#FBF7EE' },
          back: { key: 'page-highlight-l', node: <HighlightLeftPage data={data} />, backColor: data.colors.highlightBg },
        },
        {
          front: { key: 'page-highlight-r', node: <HighlightRightPage data={data} />, backColor: data.colors.highlightBg },
          back: { key: 'page-milestones-l', node: <MilestonesLeftPage data={data} />, backColor: '#F7F1E3' },
        },
        {
          front: { key: 'page-milestones-r', node: <MilestonesRightPage data={data} />, backColor: '#F7F1E3' },
          back: { key: 'page-rhythm-l', node: <RhythmLeftPage data={data} />, backColor: data.colors.rhythmBg },
        },
        {
          front: { key: 'page-rhythm-r', node: <RhythmRightPage data={data} />, backColor: data.colors.rhythmBg },
          back: { key: 'page-summary', node: <SummaryLeftPage data={data} />, backColor: '#FBF7EE' },
        },
      ];

      for (let i = 0; i < customPages.length; i += 2) {
        const rightPage = customPages[i];
        const leftPage = customPages[i + 1];
        sheets.push({
          front: {
            key: `cp-${rightPage.id}`,
            node: <CustomPageSheet page={rightPage} pageNumber={10 + i} side="right" />,
            backColor: rightPage.paperColor,
          },
          back: leftPage
            ? {
                key: `cp-${leftPage.id}`,
                node: <CustomPageSheet page={leftPage} pageNumber={11 + i} side="left" />,
                backColor: leftPage.paperColor,
              }
            : {
                key: `blank-${i}`,
                node: <BlankNotesSheet pageNumber={11 + i} side="left" onAddPage={onAddCustomPage} />,
                backColor: '#FBF7EE',
              },
        });
      }

      sheets.push({
        front: { key: 'page-closing', node: <ExitStampRightPage data={data} />, backColor: '#FBF7EE' },
        back: { key: 'cover-back', node: <BackCover data={data} />, isCover: true, backColor: data.colors.coverTint },
      });

      const list: SpreadDescriptor[] = [];
      for (let s = 0; s <= sheets.length; s++) {
        list.push({
          left: s === 0 ? null : sheets[s - 1].back,
          right: s === sheets.length ? null : sheets[s].front,
        });
      }
      return list;
    }, [data, customPages, onToggleStamp, onAddCustomPage]);

    const activeSpreadIdx = Math.max(0, Math.min(spreads.length - 1, flip ? flip.toIdx : restIdx));
    const fromSpread = spreads[Math.max(0, Math.min(spreads.length - 1, flip ? flip.fromIdx : restIdx))];
    const toSpread = spreads[activeSpreadIdx];

    const leftResting = flip
      ? flip.direction === 'next'
        ? fromSpread.left
        : toSpread.left
      : toSpread.left;
    const rightResting = flip
      ? flip.direction === 'next'
        ? toSpread.right
        : fromSpread.right
      : toSpread.right;

    const flipFrontFace = flip
      ? flip.direction === 'next'
        ? fromSpread.right
        : fromSpread.left
      : null;
    const flipBackFace = flip
      ? flip.direction === 'next'
        ? toSpread.left
        : toSpread.right
      : null;

    // Collect EVERY overhanging element from OTHER pages (visible even when closed!)
    const persistentOverhangs: OverhangItem[] = useMemo(() => {
      const visibleKeys = new Set<string>();
      if (leftResting) visibleKeys.add(leftResting.key);
      if (rightResting) visibleKeys.add(rightResting.key);
      if (flipFrontFace) visibleKeys.add(flipFrontFace.key);
      if (flipBackFace) visibleKeys.add(flipBackFace.key);

      const items: OverhangItem[] = [];
      spreads.forEach((sp, sIdx) => {
        if (sp.left && !visibleKeys.has(sp.left.key)) {
          const c = data.canvasPages?.[sp.left.key];
          (c?.elements || []).forEach((el) => {
            if (isOverhangingElement(el)) {
              items.push({ pageKey: sp.left!.key, spreadIdx: sIdx, side: 'left', el });
            }
          });
        }
        if (sp.right && !visibleKeys.has(sp.right.key)) {
          const c = data.canvasPages?.[sp.right.key];
          (c?.elements || []).forEach((el) => {
            if (isOverhangingElement(el)) {
              items.push({ pageKey: sp.right!.key, spreadIdx: sIdx, side: 'right', el });
            }
          });
        }
      });
      return items;
    }, [spreads, data.canvasPages, leftResting, rightResting, flipFrontFace, flipBackFace]);

    const renderPageSurface = (
      page: BookPageDescriptor,
      side: 'left' | 'right',
      interactive: boolean,
      isFlipSnapshot = false
    ) => {
      const pageCanvas = data.canvasPages?.[page.key];
      const override = pageCanvas?.override;
      const patternClass =
        override?.pattern === 'lined'
          ? 'pattern-lined'
          : override?.pattern === 'grid'
          ? 'pattern-grid'
          : override?.pattern === 'dots'
          ? 'pattern-dots'
          : override?.pattern === 'blueprint'
          ? 'pattern-blueprint'
          : '';

      const radiusClass = page.isCover
        ? side === 'left'
          ? 'rounded-l-[18px] rounded-r-[4px]'
          : 'rounded-r-[18px] rounded-l-[4px]'
        : side === 'left'
        ? 'rounded-l-[12px] rounded-r-[2px]'
        : 'rounded-r-[12px] rounded-l-[2px]';

      const isActiveTarget = isEditMode && interactive && activeCanvasPageKey === page.key;

      return (
        <div
          className={`relative w-full h-full overflow-visible ${radiusClass}`}
          style={{
            backgroundColor: override?.paperColor || (page.isCover ? data.colors.coverTint : '#FBF7EE'),
          }}
          onPointerDown={() => {
            if (isEditMode && interactive && !isFlipSnapshot) {
              onActivePageKeyChange(page.key);
            }
          }}
        >
          {/* Base template content */}
          <div className={`relative w-full h-full ${radiusClass}`}>
            {page.node}
          </div>

          {override?.paperColor && !page.isCover && (
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ${radiusClass}`}
              style={{
                backgroundColor: override.paperColor,
                opacity: 0.42,
                mixBlendMode: 'multiply',
                zIndex: 4,
              }}
            />
          )}

          {patternClass && !page.isCover && (
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ${patternClass} ${radiusClass}`}
              style={{ zIndex: 5 }}
            />
          )}

          {isActiveTarget && (
            <div
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none ring-2 ring-[#F8D57E]/55 ${radiusClass}`}
              style={{ zIndex: 6 }}
            />
          )}

          {/* Freeform elements & vector SVG doodles — cleanly hidden while paper flips, then animated IN once settled! */}
          <PageCanvasOverlay
            pageKey={page.key}
            canvasData={pageCanvas}
            isEditable={isEditMode && interactive && !isFlipSnapshot}
            brush={brush}
            selectedId={selectedElementId}
            onSelect={onSelectElement}
            onUpdatePage={onUpdateCanvasPage}
            pageWidth={PAGE_W}
            pageHeight={PAGE_H}
            allowUnpublishedMedia={allowUnpublishedMedia}
            isFlipSnapshot={isFlipSnapshot}
            animPhase={isFlipSnapshot || flip ? 'hidden' : animPhase}
            animToken={animToken}
            onTriggerNote={onTriggerNote}
            onTriggerConfetti={onTriggerConfetti}
          />
        </div>
      );
    };

    const isClosedFront = activeSpreadIdx === 0 && !flip;
    const isClosedBack = activeSpreadIdx === spreads.length - 1 && !flip;
    const bookTranslateX = isClosedFront ? '-25%' : isClosedBack ? '25%' : '0%';
    const leftThickness = Math.max(0, Math.min(16, activeSpreadIdx * 2.2));
    const rightThickness = Math.max(0, Math.min(16, (spreads.length - 1 - activeSpreadIdx) * 2.2));

    const cursorClass = brush.enabled
      ? 'cursor-crosshair'
      : zoom > 1.03
      ? 'cursor-grab active:cursor-grabbing'
      : isEditMode
      ? 'cursor-default'
      : 'cursor-pointer';

    return (
      <div
        className="relative w-full h-full overflow-hidden touch-none select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleStageClick}
        onDoubleClick={handleDoubleClick}
      >
        {/* UNIFIED CAMERA WORLD: Background cutting mat + overhangs + 2P book zoom & pan together! */}
        <div
          className="absolute inset-0 will-change-transform"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          {/* Cutting mat desk world moves seamlessly with camera */}
          <CuttingMatBackground matColor={data.colors.matColor} />

          {/* 3D Book viewport centered inside the camera world */}
          <div className="flip-stage absolute inset-0">
            <div
              className={`absolute left-1/2 top-1/2 ${cursorClass}`}
              style={{
                width: `${PAGE_W * 2}px`,
                height: `${PAGE_H}px`,
                transform: `translate3d(-50%, -50%, 0) scale(${baseScale})`,
                transformOrigin: 'center center',
              }}
              role="region"
              aria-label="Interactive 3D 2026 Recap Notebook"
            >
              <div
                className="relative w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateX(${bookTranslateX})` }}
              >
                {/* Soft cast shadow underneath book */}
                <div
                  aria-hidden="true"
                  className="absolute pointer-events-none transition-all duration-500"
                  style={{
                    top: '18px',
                    bottom: '-22px',
                    left: isClosedFront ? `${PAGE_W - 8}px` : '-4px',
                    right: isClosedBack ? `${PAGE_W - 8}px` : '-4px',
                    borderRadius: '20px',
                    background: 'rgba(5, 16, 10, 0.54)',
                    filter: 'blur(28px)',
                  }}
                />

                {/* Persistent Overhang Layer — stays subtly visible when settled, neatly hides during page exit/flip */}
                {persistentOverhangs.length > 0 && !flip && animPhase !== 'exit' && (
                  <div
                    className="absolute inset-0 pointer-events-none overflow-visible anim-in-fade"
                    style={{ zIndex: 2, animationDuration: '360ms' }}
                  >
                    {persistentOverhangs.map(({ pageKey, spreadIdx, side, el }) => {
                      // When front cover is closed, project left-page overhangs mirrored so they stick out past the closed book too
                      const effectiveSide = isClosedFront
                        ? 'right'
                        : isClosedBack
                        ? 'left'
                        : side;
                      const localX =
                        isClosedFront && side === 'left'
                          ? 100 - el.x
                          : isClosedBack && side === 'right'
                          ? 100 - el.x
                          : el.x;
                      const globalLeftPx =
                        (effectiveSide === 'right' ? PAGE_W : 0) + (localX / 100) * PAGE_W;
                      const globalTopPx = (el.y / 100) * PAGE_H;
                      const widthPx = (el.width / 100) * PAGE_W;

                      return (
                        <div
                          key={`oh-${pageKey}-${el.id}`}
                          data-interactive="true"
                          title={`Buka halaman dengan elemen ini`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onJumpSpread(spreadIdx);
                          }}
                          className="absolute pointer-events-auto cursor-pointer select-none transition-transform duration-200 hover:scale-105"
                          style={{
                            left: `${globalLeftPx}px`,
                            top: `${globalTopPx}px`,
                            width: `${widthPx}px`,
                            transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
                            zIndex: 2 + (el.zIndex || 1),
                          }}
                        >
                          <CanvasElementVisual
                            el={el}
                            allowUnpublishedMedia={allowUnpublishedMedia}
                            isEditable={false}
                            isFlipSnapshot={true}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Leather backboard overhang visible behind open spreads */}
                {!isClosedFront && !isClosedBack && (
                  <div
                    aria-hidden="true"
                    className="absolute -top-[5px] -bottom-[5px] -left-[6px] -right-[6px] rounded-[18px] pointer-events-none"
                    style={{
                      backgroundColor: data.colors.coverTint,
                      boxShadow: 'inset 0 0 14px rgba(0,0,0,0.48), 0 8px 18px rgba(0,0,0,0.34)',
                      zIndex: 6,
                    }}
                  />
                )}

                {/* Silk bookmark ribbon */}
                {!isClosedFront && !isClosedBack && (
                  <div
                    aria-hidden="true"
                    className="absolute left-1/2 -translate-x-1/2 -bottom-[32px] w-[16px] h-[40px] pointer-events-none"
                    style={{
                      background: 'linear-gradient(90deg, #7D1F19 0%, #B8362B 52%, #82221B 100%)',
                      clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                      boxShadow: '2px 4px 8px rgba(0,0,0,0.34)',
                      transform: 'rotate(2deg)',
                      zIndex: 7,
                    }}
                  />
                )}

                {/* Left & right cream paper stack edges */}
                {!isClosedFront && !isClosedBack && leftThickness > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute top-[5px] bottom-[5px] rounded-l-[6px] pointer-events-none transition-all duration-300"
                    style={{
                      left: `-${leftThickness}px`,
                      width: `${leftThickness + 4}px`,
                      background:
                        'repeating-linear-gradient(90deg, #EDE5D4 0px, #EDE5D4 1px, #D2C7B2 1px, #D2C7B2 2px)',
                      boxShadow: '-2px 2px 6px rgba(0,0,0,0.28)',
                      zIndex: 8,
                    }}
                  />
                )}
                {!isClosedBack && rightThickness > 0 && (
                  <div
                    aria-hidden="true"
                    className="absolute top-[5px] bottom-[5px] rounded-r-[6px] pointer-events-none transition-all duration-300"
                    style={{
                      left: `${PAGE_W * 2 - 4}px`,
                      width: `${rightThickness + 4}px`,
                      background:
                        'repeating-linear-gradient(90deg, #D5CAB5 0px, #D5CAB5 1px, #F2EADB 1px, #F2EADB 2px)',
                      boxShadow: '3px 2px 6px rgba(0,0,0,0.26)',
                      zIndex: 8,
                    }}
                  />
                )}

                {/* Static Left Page */}
                {leftResting && (
                  <div
                    className="absolute top-0 left-0 overflow-visible"
                    style={{ width: `${PAGE_W}px`, height: `${PAGE_H}px`, zIndex: 12 }}
                  >
                    {renderPageSurface(leftResting, 'left', !flip, false)}
                    {/* Dynamic shadow cast across left page while flipping backward/forward */}
                    {flip && (
                      <div
                        key={`lsh-${flip.token}`}
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none animate-facing-shadow rounded-l-[12px]"
                        style={{
                          background:
                            'linear-gradient(270deg, rgba(8,14,22,0.52) 0%, rgba(8,14,22,0.16) 46%, rgba(8,14,22,0) 100%)',
                          zIndex: 40,
                        }}
                      />
                    )}
                  </div>
                )}

                {/* Static Right Page */}
                {rightResting && (
                  <div
                    className="absolute top-0 overflow-visible"
                    style={{ left: `${PAGE_W}px`, width: `${PAGE_W}px`, height: `${PAGE_H}px`, zIndex: 12 }}
                  >
                    {renderPageSurface(rightResting, 'right', !flip, false)}
                    {/* Dynamic shadow cast across right page during flip */}
                    {flip && (
                      <div
                        key={`rsh-${flip.token}`}
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none animate-facing-shadow rounded-r-[12px]"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(8,14,22,0.52) 0%, rgba(8,14,22,0.16) 46%, rgba(8,14,22,0) 100%)',
                          zIndex: 40,
                        }}
                      />
                    )}
                  </div>
                )}

                {/* Single Realistic Turning Leaf (ALL elements/stickers/videos ride the leaf!) */}
                {flip && (flipFrontFace || flipBackFace) && (
                  <div
                    key={`sflip-${flip.token}`}
                    onAnimationEnd={() => handleFlipEnd(flip.token, flip.toIdx)}
                    className={`flip-leaf-base ${
                      flip.direction === 'next' ? 'animate-spread-next' : 'animate-spread-prev'
                    }`}
                    style={{
                      left: flip.direction === 'next' ? `${PAGE_W}px` : '0px',
                      width: `${PAGE_W}px`,
                      height: `${PAGE_H}px`,
                      zIndex: 85,
                    }}
                  >
                    {/* Outgoing Face */}
                    <div
                      className={`flip-leaf-face shadow-[0_18px_40px_rgba(0,0,0,0.34)] ${
                        flip.direction === 'next'
                          ? 'rounded-r-[12px] rounded-l-[2px]'
                          : 'rounded-l-[12px] rounded-r-[2px]'
                      }`}
                      style={{
                        backgroundColor: flipFrontFace?.isCover ? data.colors.coverTint : '#FBF7EE',
                      }}
                    >
                      {flipFrontFace ? (
                        renderPageSurface(
                          flipFrontFace,
                          flip.direction === 'next' ? 'right' : 'left',
                          false,
                          true
                        )
                      ) : (
                        <div className="w-full h-full" style={{ backgroundColor: data.colors.coverTint }} />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none animate-leaf-sheen rounded-[12px]"
                        style={{
                          background:
                            flip.direction === 'next'
                              ? 'linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.18) 38%, rgba(0,0,0,0.28) 100%)'
                              : 'linear-gradient(270deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.18) 38%, rgba(0,0,0,0.28) 100%)',
                          zIndex: 45,
                        }}
                      />
                    </div>

                    {/* Incoming Back Face */}
                    <div
                      className={`flip-leaf-face flip-leaf-back shadow-[0_18px_40px_rgba(0,0,0,0.34)] ${
                        flip.direction === 'next'
                          ? 'rounded-l-[12px] rounded-r-[2px]'
                          : 'rounded-r-[12px] rounded-l-[2px]'
                      }`}
                      style={{
                        backgroundColor: flipBackFace?.isCover ? data.colors.coverTint : '#FBF7EE',
                      }}
                    >
                      {flipBackFace ? (
                        renderPageSurface(
                          flipBackFace,
                          flip.direction === 'next' ? 'left' : 'right',
                          false,
                          true
                        )
                      ) : (
                        <div className="w-full h-full" style={{ backgroundColor: data.colors.coverTint }} />
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none animate-leaf-sheen rounded-[12px]"
                        style={{
                          background:
                            flip.direction === 'next'
                              ? 'linear-gradient(270deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.16) 38%, rgba(0,0,0,0.26) 100%)'
                              : 'linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.16) 38%, rgba(0,0,0,0.26) 100%)',
                          zIndex: 45,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

PassportBook3D.displayName = 'PassportBook3D';
