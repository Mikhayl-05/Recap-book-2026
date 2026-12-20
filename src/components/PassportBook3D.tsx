import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PassportData } from '../types/passport';
import { FrontCover, BackCover } from './pages/CoverPage';
import { ProfileLeftPage, MonthlyStampsRightPage } from './pages/ProfileStampSpread';
import { HighlightLeftPage, HighlightRightPage } from './pages/HighlightSpread';
import { MilestonesLeftPage, MilestonesRightPage } from './pages/MilestonesSpread';
import { RhythmLeftPage, RhythmRightPage } from './pages/RhythmSpread';
import { SummaryLeftPage, ExitStampRightPage } from './pages/SummaryExitSpread';
import { BlankNotesSheet, CustomPageSheet } from './pages/CustomPageSheet';

export function getTotalSpreads(customCount: number): number {
  const extraSheets = customCount > 0 ? Math.ceil(customCount / 2) : 0;
  return 6 + extraSheets;
}

export function getTotalMobilePages(customCount: number): number {
  return 12 + customCount;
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

export function getMobilePageLabels(data: PassportData): string[] {
  const labels = [
    'Cover',
    'About Me',
    '12 Months',
    'Hero Stat',
    'Habit Ledger',
    'Memories I',
    'Memories II',
    'Peak Hours',
    'Weekly Rhythm',
    'Keepsake',
  ];
  (data.customPages || []).forEach((cp, idx) => {
    labels.push(cp.title?.trim() || `Custom ${idx + 1}`);
  });
  labels.push('Closing');
  labels.push('Back Cover');
  return labels;
}

export const spreadToMobilePage = (spread: number, customCount: number): number => {
  const totalSpreads = getTotalSpreads(customCount);
  const totalMobile = getTotalMobilePages(customCount);
  if (spread <= 0) return 0;
  if (spread >= totalSpreads) return totalMobile - 1;
  return Math.min(totalMobile - 2, spread * 2 - 1);
};

export const mobilePageToSpread = (page: number, customCount: number): number => {
  const totalSpreads = getTotalSpreads(customCount);
  const totalMobile = getTotalMobilePages(customCount);
  if (page <= 0) return 0;
  if (page >= totalMobile - 1) return totalSpreads;
  return Math.min(totalSpreads - 1, Math.ceil(page / 2));
};

interface PassportBook3DProps {
  data: PassportData;
  useLeafMode: boolean;
  spread: number;
  mobilePage: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  pan: { x: number; y: number };
  onPanChange: (pan: { x: number; y: number }) => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleStamp: (id: string) => void;
  onAddCustomPage: () => void;
  drawerOpen: boolean;
}

const PAGE_W = 430;
const PAGE_H = 580;

export const PassportBook3D: React.FC<PassportBook3DProps> = React.memo(
  ({
    data,
    useLeafMode,
    spread,
    mobilePage,
    zoom,
    onZoomChange,
    pan,
    onPanChange,
    onNext,
    onPrev,
    onToggleStamp,
    onAddCustomPage,
    drawerOpen,
  }) => {
    const customPages = data.customPages || [];
    const totalSpreads = getTotalSpreads(customPages.length);
    const totalMobilePages = getTotalMobilePages(customPages.length);

    const prevSpreadRef = useRef(spread);
    const prevMobilePageRef = useRef(mobilePage);

    // Gesture tracking (swipe vs drag-to-pan vs 2-finger pinch zoom)
    const touchStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
    const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
    const mouseDragRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);

    const [swingingSpreadSheets, setSwingingSpreadSheets] = useState<Record<number, boolean>>({});
    const [swingingMobileLeaves, setSwingingMobileLeaves] = useState<Record<number, boolean>>({});
    const [baseScale, setBaseScale] = useState(1);

    // Elevate desktop double-spread sheets mid-flip so they sweep cleanly above neighbors
    useEffect(() => {
      const prev = prevSpreadRef.current;
      if (prev === spread) return;
      const min = Math.min(prev, spread);
      const max = Math.max(prev, spread);

      setSwingingSpreadSheets((curr) => {
        const next = { ...curr };
        for (let i = min; i < max; i++) next[i] = true;
        return next;
      });

      const t = window.setTimeout(() => {
        setSwingingSpreadSheets((curr) => {
          const next = { ...curr };
          for (let i = min; i < max; i++) delete next[i];
          return next;
        });
      }, 900);

      prevSpreadRef.current = spread;
      return () => window.clearTimeout(t);
    }, [spread]);

    // Elevate mobile 3D hinged leaves mid-flip so previous leaves never punch through
    useEffect(() => {
      const prev = prevMobilePageRef.current;
      if (prev === mobilePage) return;
      const min = Math.min(prev, mobilePage);
      const max = Math.max(prev, mobilePage);

      setSwingingMobileLeaves((curr) => {
        const next = { ...curr };
        for (let i = min; i < max; i++) next[i] = true;
        return next;
      });

      const t = window.setTimeout(() => {
        setSwingingMobileLeaves((curr) => {
          const next = { ...curr };
          for (let i = min; i < max; i++) delete next[i];
          return next;
        });
      }, 720);

      prevMobilePageRef.current = mobilePage;
      return () => window.clearTimeout(t);
    }, [mobilePage]);

    // Accurate viewport fit scale so 1P & 2P modes stay 100% centered with zero edge clipping
    useEffect(() => {
      const updateScale = () => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const isDesktop = vw >= 1024;
        const reservedRight = drawerOpen && isDesktop ? 408 : 0;

        if (useLeafMode) {
          const horizPad = vw < 400 ? 46 : 70;
          const vertPad = vh < 680 ? 156 : 186;
          const availW = Math.max(248, vw - horizPad);
          const availH = Math.max(330, vh - vertPad);
          const nextScale = Math.min(1.0, availW / (PAGE_W + 38), availH / (PAGE_H + 54));
          setBaseScale(Math.max(0.5, Number(nextScale.toFixed(3))));
          return;
        }

        // In 2P spread mode, fit BOTH full open pages cleanly inside the viewport (even on 320px phones!)
        const horizPad = vw < 640 ? 28 : vw < 1024 ? 54 : 120;
        const vertPad = vw < 640 ? 168 : 180;
        const availW = Math.max(280, vw - reservedRight - horizPad);
        const availH = Math.max(260, vh - vertPad);
        const neededW =
          spread === 0 || spread === totalSpreads ? PAGE_W + 96 : PAGE_W * 2 + 124;
        const neededH = PAGE_H + 66;
        const nextScale = Math.min(1.04, availW / neededW, availH / neededH);
        setBaseScale(Math.max(0.32, Number(nextScale.toFixed(3))));
      };

      updateScale();
      window.addEventListener('resize', updateScale);
      return () => window.removeEventListener('resize', updateScale);
    }, [drawerOpen, spread, totalSpreads, useLeafMode]);

    const finalScale = Number((baseScale * zoom).toFixed(3));
    const maxPan = useMemo(() => {
      if (zoom <= 1.02) return { x: 0, y: 0 };
      const extraW = (useLeafMode ? PAGE_W : PAGE_W * 2) * baseScale * (zoom - 1);
      const extraH = PAGE_H * baseScale * (zoom - 1);
      return {
        x: Math.max(120, Math.round(extraW * 0.65 + 80)),
        y: Math.max(90, Math.round(extraH * 0.65 + 60)),
      };
    }, [zoom, baseScale, useLeafMode]);

    const clampPan = (nx: number, ny: number) => ({
      x: Math.max(-maxPan.x, Math.min(maxPan.x, nx)),
      y: Math.max(-maxPan.y, Math.min(maxPan.y, ny)),
    });

    // Touch gestures: 2-finger pinch-to-zoom, 1-finger pan (when zoomed) or swipe-to-turn (when unzoomed)
    const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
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
      if (e.touches.length === 2 && pinchStartRef.current) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (pinchStartRef.current.dist > 10) {
          const nextZoom = Math.max(
            0.85,
            Math.min(2.6, pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist))
          );
          onZoomChange(Number(nextZoom.toFixed(2)));
        }
        return;
      }
      if (e.touches.length === 1 && touchStartRef.current && zoom > 1.04) {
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

      // Only trigger page swipe when not zoomed in
      if (zoom <= 1.04 && e.changedTouches.length > 0) {
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          if (dx < 0) onNext();
          else onPrev();
        }
      }
    };

    // Mouse drag-to-pan when zoomed in on desktop
    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
      if (zoom <= 1.04) return;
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
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        mouseDragRef.current.moved = true;
      }
      onPanChange(clampPan(mouseDragRef.current.panX + dx, mouseDragRef.current.panY + dy));
    };

    const handleMouseUp = () => {
      window.setTimeout(() => {
        mouseDragRef.current = null;
      }, 0);
    };

    const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (mouseDragRef.current?.moved) return;
      if (zoom > 1.08) return; // Keep zoomed reading steady without accidental page turns
      const target = e.target as HTMLElement;
      if (target.closest('[data-interactive="true"]')) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const center = rect.width / 2;

      if (useLeafMode) {
        if (mobilePage === 0) {
          onNext();
          return;
        }
        if (mobilePage === totalMobilePages - 1) {
          onPrev();
          return;
        }
        if (clickX >= center * 0.62) onNext();
        else onPrev();
        return;
      }

      if (spread === 0) {
        onNext();
        return;
      }
      if (spread === totalSpreads) {
        onPrev();
        return;
      }
      if (clickX >= center) onNext();
      else onPrev();
    };

    // Dynamic double-sided sheets for desktop / 2P spread mode
    const spreadSheets = useMemo(() => {
      const core: { front: React.ReactNode; back: React.ReactNode; isCover?: boolean }[] = [
        {
          front: <FrontCover data={data} />,
          back: <ProfileLeftPage data={data} />,
          isCover: true,
        },
        {
          front: <MonthlyStampsRightPage data={data} onToggleStamp={onToggleStamp} />,
          back: <HighlightLeftPage data={data} />,
        },
        {
          front: <HighlightRightPage data={data} />,
          back: <MilestonesLeftPage data={data} />,
        },
        {
          front: <MilestonesRightPage data={data} />,
          back: <RhythmLeftPage data={data} />,
        },
        {
          front: <RhythmRightPage data={data} />,
          back: <SummaryLeftPage data={data} />,
        },
      ];

      for (let i = 0; i < customPages.length; i += 2) {
        const rightPage = customPages[i];
        const leftPage = customPages[i + 1];
        core.push({
          front: <CustomPageSheet page={rightPage} pageNumber={10 + i} side="right" />,
          back: leftPage ? (
            <CustomPageSheet page={leftPage} pageNumber={11 + i} side="left" />
          ) : (
            <BlankNotesSheet pageNumber={11 + i} side="left" onAddPage={onAddCustomPage} />
          ),
        });
      }

      core.push({
        front: <ExitStampRightPage data={data} />,
        back: <BackCover data={data} />,
        isCover: true,
      });

      return core;
    }, [data, customPages, onToggleStamp, onAddCustomPage]);

    // Dynamic left-hinged 3D leaves for mobile / 1P book mode
    const mobileLeaves = useMemo(() => {
      const list: { node: React.ReactNode; isCover?: boolean; backColor: string }[] = [
        { node: <FrontCover data={data} isMobile />, isCover: true, backColor: data.colors.coverTint },
        { node: <ProfileLeftPage data={data} isMobile />, backColor: '#F1EADB' },
        { node: <MonthlyStampsRightPage data={data} onToggleStamp={onToggleStamp} isMobile />, backColor: '#EFE7D6' },
        { node: <HighlightLeftPage data={data} isMobile />, backColor: data.colors.highlightBg },
        { node: <HighlightRightPage data={data} isMobile />, backColor: data.colors.highlightBg },
        { node: <MilestonesLeftPage data={data} isMobile />, backColor: '#EFE6D5' },
        { node: <MilestonesRightPage data={data} isMobile />, backColor: '#EDE4D1' },
        { node: <RhythmLeftPage data={data} isMobile />, backColor: data.colors.rhythmBg },
        { node: <RhythmRightPage data={data} isMobile />, backColor: data.colors.rhythmBg },
        { node: <SummaryLeftPage data={data} isMobile />, backColor: '#F1EADB' },
      ];

      customPages.forEach((cp, idx) => {
        list.push({
          node: (
            <CustomPageSheet
              page={cp}
              pageNumber={10 + idx}
              side="right"
              isMobile
            />
          ),
          backColor: cp.paperColor,
        });
      });

      list.push({ node: <ExitStampRightPage data={data} isMobile />, backColor: '#EFE8D8' });
      list.push({ node: <BackCover data={data} isMobile />, isCover: true, backColor: data.colors.coverTint });
      return list;
    }, [data, customPages, onToggleStamp]);

    const cursorClass = zoom > 1.04 ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer';

    /* ------------------------------------------------------------------
     * 1P MODE: TRUE 3D LEFT-HINGED NOTEBOOK (Crisp on Mobile!)
     * ------------------------------------------------------------------ */
    if (useLeafMode) {
      const remainingRight = Math.max(0, totalMobilePages - 1 - mobilePage);
      const rightStackPx = Math.min(14, Math.max(2, remainingRight * 1.25));
      const turnedCount = mobilePage;
      const isBackCoverShown = mobilePage === totalMobilePages - 1;

      return (
        <div
          className="passport-stage-mobile relative w-full h-full overflow-hidden touch-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Absolute center anchor guarantees 100% centered book at every viewport width */}
          <div
            className="absolute left-1/2 top-1/2"
            style={{
              width: `${PAGE_W}px`,
              height: `${PAGE_H}px`,
              transform: `translate3d(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px), 0) scale(${finalScale}) rotateX(4deg) rotateZ(-0.5deg)`,
              transformStyle: 'preserve-3d',
              transformOrigin: 'center center',
            }}
          >
            {/* Soft cast shadow on cutting mat */}
            <div
              aria-hidden="true"
              className="absolute pointer-events-none rounded-[20px]"
              style={{
                inset: '14px -10px -18px -6px',
                background: 'rgba(4, 15, 9, 0.54)',
                filter: 'blur(26px)',
                transform: 'translate3d(10px, 16px, -36px)',
              }}
            />

            {/* Navy leather backboard cover lip */}
            <div
              aria-hidden="true"
              className="absolute rounded-r-[20px] rounded-l-[10px] pointer-events-none"
              style={{
                top: '-6px',
                bottom: '-6px',
                left: '-14px',
                right: '-8px',
                backgroundColor: data.colors.coverTint,
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.16), inset -2px -2px 6px rgba(0,0,0,0.45), 6px 8px 18px rgba(0,0,0,0.34)',
                transform: 'translateZ(-20px)',
              }}
            >
              <div
                className="absolute inset-y-0 left-0 w-[18px] rounded-l-[10px]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.08) 45%, rgba(0,0,0,0.35) 100%)',
                }}
              />
            </div>

            {/* Silk bookmark ribbon */}
            <div
              aria-hidden="true"
              className="absolute left-[18px] -bottom-[26px] w-[14px] h-[34px] pointer-events-none"
              style={{
                background: 'linear-gradient(90deg, #7D1F19 0%, #B8362B 52%, #82221B 100%)',
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                boxShadow: '2px 4px 8px rgba(0,0,0,0.34)',
                transform: 'translateZ(-16px) rotate(-3deg)',
              }}
            />

            {/* Right cream paper stack thickness */}
            {!isBackCoverShown && (
              <div
                aria-hidden="true"
                className="absolute top-[5px] bottom-[5px] rounded-r-[6px] pointer-events-none transition-all duration-500"
                style={{
                  left: `${PAGE_W - 4}px`,
                  width: `${rightStackPx + 4}px`,
                  background:
                    'repeating-linear-gradient(90deg, #D5CAB5 0px, #D5CAB5 1px, #F4ECE0 1px, #F4ECE0 2px)',
                  boxShadow: '3px 2px 6px rgba(0,0,0,0.28)',
                  transform: 'translateZ(-10px)',
                }}
              />
            )}

            {/* Turned-back left paper stack sliver */}
            {turnedCount > 0 && (
              <div
                aria-hidden="true"
                className="absolute top-[7px] bottom-[7px] -left-[9px] w-[10px] rounded-l-[3px] pointer-events-none"
                style={{
                  background:
                    'repeating-linear-gradient(90deg, #C7B9A0 0px, #C7B9A0 1px, #EDE4D4 1px, #EDE4D4 2px)',
                  boxShadow: '-3px 2px 8px rgba(0,0,0,0.34)',
                  transform: 'translateZ(-8px)',
                }}
              />
            )}

            {/* Real 3D hinged book leaves with strict non-overlapping Z planes */}
            <div
              className={`relative w-full h-full ${cursorClass}`}
              style={{ transformStyle: 'preserve-3d' }}
              onClick={handleStageClick}
              role="region"
              aria-label={`3D Notebook page ${mobilePage + 1} of ${totalMobilePages}`}
            >
              {mobileLeaves.map((leaf, index) => {
                const dist = index - mobilePage;
                if (dist < -2 || dist > 3) return null;

                const isFlipped = index < mobilePage;
                const isSwinging = Boolean(swingingMobileLeaves[index]);
                // Strict real 3D Z-separation eliminates ALL intersection/bleed-through bugs!
                const zPx = isSwinging
                  ? 26 + (isFlipped ? index * 0.4 : (totalMobilePages - index) * 0.4)
                  : isFlipped
                  ? Math.max(0.5, (2 + dist) * 1.6) // turned leaves sit strictly behind
                  : (4 - dist) * 2.2; // active leaf strictly highest on right stack!

                const zIndex = isSwinging ? 50 + (isFlipped ? 1 : 2) : isFlipped ? 2 + dist : 20 - dist;
                const rotateDeg = isFlipped ? -172 : 0;

                return (
                  <div
                    key={index}
                    className={`passport-leaf-mobile absolute inset-0 ${
                      isSwinging ? 'is-swinging' : ''
                    }`}
                    style={{
                      zIndex,
                      transform: `translateZ(${zPx.toFixed(1)}px) rotateY(${rotateDeg}deg)`,
                      opacity: isFlipped && !isSwinging && dist <= -2 ? 0 : 1,
                      pointerEvents: index === mobilePage ? 'auto' : 'none',
                    }}
                  >
                    {/* Front face */}
                    <div
                      className="passport-face absolute inset-0 rounded-r-[16px] rounded-l-[4px] bg-[#FBF7EE]"
                      style={{
                        boxShadow: leaf.isCover
                          ? '0 4px 12px rgba(0,0,0,0.38)'
                          : 'inset 2px 0 0 rgba(0,0,0,0.08), 2px 0 8px rgba(0,0,0,0.12)',
                      }}
                    >
                      {leaf.node}

                      {!leaf.isCover && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-[18px] rounded-l-[4px] pointer-events-none"
                          style={{
                            background:
                              'linear-gradient(90deg, rgba(16,24,38,0.22) 0%, rgba(16,24,38,0.06) 55%, rgba(16,24,38,0) 100%)',
                          }}
                        />
                      )}

                      <div
                        aria-hidden="true"
                        className="passport-flip-shade absolute inset-0 rounded-r-[16px] rounded-l-[4px]"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.24) 72%, rgba(0,0,0,0.40) 100%)',
                        }}
                      />
                    </div>

                    {/* Solid back face of the turning leaf */}
                    <div
                      className="passport-face passport-face-back absolute inset-0 rounded-l-[16px] rounded-r-[4px] overflow-hidden"
                      style={{
                        backgroundColor: leaf.backColor,
                        boxShadow: 'inset -10px 0 24px rgba(0,0,0,0.24)',
                      }}
                    >
                      <div className="absolute inset-0 paper-grain-overlay opacity-35 mix-blend-multiply" />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(270deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.06) 38%, rgba(255,255,255,0.06) 100%)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    /* ------------------------------------------------------------------
     * 2P MODE: FULL OPEN 3D DOUBLE-PAGE NOTEBOOK (Dead-center on Mobile & Desktop!)
     * ------------------------------------------------------------------ */
    const translateX =
      spread === 0 ? '-25%' : spread === totalSpreads ? '25%' : '0%';
    const leftThickness = Math.max(0, Math.min(16, spread * 2.2));
    const rightThickness = Math.max(0, Math.min(16, (totalSpreads - spread) * 2.2));
    const totalSheets = spreadSheets.length;

    return (
      <div
        className={`passport-stage relative w-full h-full overflow-hidden touch-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen ? 'lg:w-[calc(100%-408px)]' : 'lg:w-full'
        }`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Absolute 50%/50% anchor eliminates flex-overflow right clipping permanently on mobile! */}
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            width: `${PAGE_W * 2}px`,
            height: `${PAGE_H}px`,
            transform: `translate3d(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px), 0) scale(${finalScale}) rotateX(4deg)`,
            transformStyle: 'preserve-3d',
            transformOrigin: 'center center',
          }}
        >
          <div
            className={`passport-book relative w-full h-full ${cursorClass}`}
            style={{
              transform: `translateX(${translateX})`,
            }}
            onClick={handleStageClick}
            role="region"
            aria-label="Interactive 3D 2026 Recap Notebook"
          >
            {/* Soft cast shadow underneath */}
            <div
              aria-hidden="true"
              className="absolute pointer-events-none transition-all duration-700"
              style={{
                top: '18px',
                bottom: '-20px',
                left: spread === 0 ? `${PAGE_W - 8}px` : '-4px',
                right: spread === totalSpreads ? `${PAGE_W - 8}px` : '-4px',
                borderRadius: '20px',
                background: 'rgba(5, 16, 10, 0.54)',
                filter: 'blur(28px)',
                transform: 'translate3d(12px, 18px, -34px)',
              }}
            />

            {/* Tight contact shadow */}
            <div
              aria-hidden="true"
              className="absolute pointer-events-none transition-all duration-700"
              style={{
                top: '6px',
                bottom: '-6px',
                left: spread === 0 ? `${PAGE_W - 2}px` : '0px',
                right: spread === totalSpreads ? `${PAGE_W - 2}px` : '0px',
                borderRadius: '16px',
                background: 'rgba(3, 10, 6, 0.36)',
                filter: 'blur(8px)',
                transform: 'translate3d(4px, 7px, -22px)',
              }}
            />

            {/* Backboard leather cover overhang visible behind open spreads */}
            {spread > 0 && spread < totalSpreads && (
              <div
                aria-hidden="true"
                className="absolute -top-[5px] -bottom-[5px] -left-[6px] -right-[6px] rounded-[18px] pointer-events-none"
                style={{
                  backgroundColor: data.colors.coverTint,
                  boxShadow: 'inset 0 0 14px rgba(0,0,0,0.48), 0 8px 18px rgba(0,0,0,0.34)',
                  transform: 'translateZ(-18px)',
                }}
              />
            )}

            {/* Woven silk bookmark ribbon peeking from bottom of central spine */}
            {spread > 0 && spread < totalSpreads && (
              <div
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 -bottom-[32px] w-[16px] h-[40px] pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, #7D1F19 0%, #B8362B 52%, #82221B 100%)',
                  clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                  boxShadow: '2px 4px 8px rgba(0,0,0,0.34)',
                  transform: 'translateZ(-14px) rotate(2deg)',
                }}
              />
            )}

            {/* Left stacked paper edge thickness when open */}
            {spread > 0 && spread < totalSpreads && (
              <div
                aria-hidden="true"
                className="absolute top-[5px] bottom-[5px] rounded-l-[6px] pointer-events-none transition-all duration-500"
                style={{
                  left: `-${leftThickness}px`,
                  width: `${leftThickness + 4}px`,
                  background:
                    'repeating-linear-gradient(90deg, #EDE5D4 0px, #EDE5D4 1px, #D2C7B2 1px, #D2C7B2 2px)',
                  boxShadow: '-2px 2px 6px rgba(0,0,0,0.28)',
                  transform: 'translateZ(-8px)',
                }}
              />
            )}

            {/* Right stacked paper edge thickness */}
            {spread < totalSpreads && (
              <div
                aria-hidden="true"
                className="absolute top-[5px] bottom-[5px] rounded-r-[6px] pointer-events-none transition-all duration-500"
                style={{
                  left: `${PAGE_W * 2 - 4}px`,
                  width: `${rightThickness + 4}px`,
                  background:
                    'repeating-linear-gradient(90deg, #D5CAB5 0px, #D5CAB5 1px, #F2EADB 1px, #F2EADB 2px)',
                  boxShadow: '3px 2px 6px rgba(0,0,0,0.26)',
                  transform: 'translateZ(-8px)',
                }}
              />
            )}

            {/* Dynamic 3D Flipping Sheets with TRUE physical translateZ stack offsets */}
            {spreadSheets.map((sheet, index) => {
              const isFlipped = index < spread;
              const isSwinging = Boolean(swingingSpreadSheets[index]);

              // Physical stack order:
              // Right stack (unflipped): index === spread sits highest on top!
              // Left stack (flipped): index === spread - 1 sits highest on top!
              // Swinging sheet: elevated above EVERYTHING so zero intersection/bleed-through occurs!
              const zPx = isSwinging
                ? (totalSheets + 5) * 1.8
                : isFlipped
                ? (index + 1) * 1.8
                : (totalSheets - index) * 1.8;

              const zIndex = isSwinging
                ? 48 + (isFlipped ? index : totalSheets - index)
                : isFlipped
                ? index + 1
                : totalSheets - index + 1;

              const rotateDeg = isFlipped ? -180 : 0;

              // Only the active top-left and top-right faces accept pointer events
              const isTopRight = index === spread;
              const isTopLeft = index === spread - 1;

              return (
                <div
                  key={index}
                  className={`passport-sheet absolute top-0 ${isSwinging ? 'is-swinging' : ''}`}
                  style={{
                    left: `${PAGE_W}px`,
                    width: `${PAGE_W}px`,
                    height: `${PAGE_H}px`,
                    zIndex,
                    transform: `translateZ(${zPx.toFixed(1)}px) rotateY(${rotateDeg}deg)`,
                    pointerEvents: isTopRight || isTopLeft ? 'auto' : 'none',
                  }}
                >
                  {/* Front Face (Right-hand side when unflipped) */}
                  <div
                    className="passport-face absolute inset-0"
                    style={{
                      backgroundColor: sheet.isCover ? data.colors.coverTint : '#FBF7EE',
                      borderRadius: sheet.isCover ? '4px 18px 18px 4px' : '2px 12px 12px 2px',
                      boxShadow: sheet.isCover
                        ? '0 2px 10px rgba(0,0,0,0.34)'
                        : 'inset 1px 0 0 rgba(255,255,255,0.4)',
                    }}
                  >
                    {sheet.front}
                    <div
                      aria-hidden="true"
                      className="passport-flip-shade absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(90deg, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.18) 65%, rgba(0,0,0,0.32) 100%)',
                      }}
                    />
                  </div>

                  {/* Back Face (Left-hand side when flipped) */}
                  <div
                    className="passport-face passport-face-back absolute inset-0"
                    style={{
                      backgroundColor: sheet.isCover ? data.colors.coverTint : '#FBF7EE',
                      borderRadius: sheet.isCover ? '18px 4px 4px 18px' : '12px 2px 2px 12px',
                      boxShadow: sheet.isCover
                        ? '0 2px 10px rgba(0,0,0,0.34)'
                        : 'inset -1px 0 0 rgba(255,255,255,0.35)',
                    }}
                  >
                    {sheet.back}
                    <div
                      aria-hidden="true"
                      className="passport-flip-shade absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(270deg, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.18) 65%, rgba(0,0,0,0.32) 100%)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);

PassportBook3D.displayName = 'PassportBook3D';
