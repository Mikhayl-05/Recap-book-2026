import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_AVATAR_URL,
  DEFAULT_PASSPORT_DATA,
  DEFAULT_POSTCARD_URL,
  createCustomPage,
} from './data/defaultPassport';
import { PassportData } from './types/passport';
import { decodeShareHash } from './utils/exportUtils';
import { CuttingMatBackground } from './components/CuttingMatBackground';
import {
  PassportBook3D,
  getMobilePageLabels,
  getSpreadLabels,
  getTotalMobilePages,
  getTotalSpreads,
  mobilePageToSpread,
  spreadToMobilePage,
} from './components/PassportBook3D';
import { BookControls } from './components/BookControls';
import { CustomizePanel } from './components/CustomizePanel';

const STORAGE_KEY = 'recap-notebook-2026-v2';
const MOBILE_BREAKPOINT_PX = 820;

function loadInitialNotebook(): PassportData {
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#passport=')) {
      const shared = decodeShareHash(
        window.location.hash,
        DEFAULT_AVATAR_URL,
        DEFAULT_POSTCARD_URL
      );
      if (shared) return shared;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PassportData;
      if (parsed?.cover?.title && parsed?.profile?.stamps) {
        if (!Array.isArray(parsed.customPages)) parsed.customPages = [];
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly to default 2026 recap notebook
  }
  return DEFAULT_PASSPORT_DATA;
}

export default function App() {
  const [data, setData] = useState<PassportData>(loadInitialNotebook);
  const [spread, setSpread] = useState(0);
  const [mobilePage, setMobilePage] = useState(0);
  const [useLeafMode, setUseLeafMode] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT_PX : false
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [requestedTab, setRequestedTab] = useState<'pages' | null>(null);

  const customCount = (data.customPages || []).length;
  const totalSpreads = getTotalSpreads(customCount);
  const totalMobilePages = getTotalMobilePages(customCount);

  // Reset pan when zooming back to fit
  useEffect(() => {
    if (zoom <= 1.02) {
      setPan({ x: 0, y: 0 });
    }
  }, [zoom]);

  // Keep page indices valid if custom pages are deleted
  useEffect(() => {
    setSpread((s) => Math.min(s, totalSpreads));
    setMobilePage((p) => Math.min(p, totalMobilePages - 1));
  }, [totalSpreads, totalMobilePages]);

  // Sync mode on viewport resize/rotate
  useEffect(() => {
    const handleResize = () => {
      const shouldUseLeaf = window.innerWidth < MOBILE_BREAKPOINT_PX;
      setUseLeafMode((prev) => {
        if (prev === shouldUseLeaf) return prev;
        setZoom(1);
        setPan({ x: 0, y: 0 });
        if (shouldUseLeaf) {
          setSpread((curr) => {
            setMobilePage(spreadToMobilePage(curr, customCount));
            return curr;
          });
        } else {
          setMobilePage((curr) => {
            setSpread(mobilePageToSpread(curr, customCount));
            return curr;
          });
        }
        return shouldUseLeaf;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [customCount]);

  // Persist changes locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [data]);

  const handleNext = useCallback(() => {
    if (useLeafMode) {
      setMobilePage((p) => {
        const next = Math.min(totalMobilePages - 1, p + 1);
        setSpread(mobilePageToSpread(next, customCount));
        return next;
      });
    } else {
      setSpread((s) => {
        const next = Math.min(totalSpreads, s + 1);
        setMobilePage(spreadToMobilePage(next, customCount));
        return next;
      });
    }
  }, [useLeafMode, totalMobilePages, totalSpreads, customCount]);

  const handlePrev = useCallback(() => {
    if (useLeafMode) {
      setMobilePage((p) => {
        const prev = Math.max(0, p - 1);
        setSpread(mobilePageToSpread(prev, customCount));
        return prev;
      });
    } else {
      setSpread((s) => {
        const prev = Math.max(0, s - 1);
        setMobilePage(spreadToMobilePage(prev, customCount));
        return prev;
      });
    }
  }, [useLeafMode, customCount]);

  const handleJumpSpread = useCallback(
    (targetSpread: number) => {
      const clamped = Math.max(0, Math.min(totalSpreads, targetSpread));
      setSpread(clamped);
      setMobilePage(spreadToMobilePage(clamped, customCount));
    },
    [totalSpreads, customCount]
  );

  const handleJumpCustomPage = useCallback((customIndex: number) => {
    const targetMobile = 10 + Math.max(0, customIndex);
    const targetSpread = 5 + Math.floor((customIndex + 1) / 2);
    setMobilePage(targetMobile);
    setSpread(targetSpread);
  }, []);

  const handleToggleViewMode = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setUseLeafMode((prev) => {
      const next = !prev;
      if (next) {
        setMobilePage(spreadToMobilePage(spread, customCount));
      } else {
        setSpread(mobilePageToSpread(mobilePage, customCount));
      }
      return next;
    });
  }, [spread, mobilePage, customCount]);

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))));
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleQuickAddCustomPage = useCallback(() => {
    const newPage = createCustomPage('journal', (data.customPages || []).length + 1);
    const nextIdx = (data.customPages || []).length;
    setData((prev) => ({
      ...prev,
      customPages: [...(prev.customPages || []), newPage],
    }));
    setRequestedTab('pages');
    setDrawerOpen(true);
    setMobilePage(10 + nextIdx);
    setSpread(5 + Math.floor((nextIdx + 1) / 2));
  }, [data.customPages]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-') {
        handleZoomOut();
      } else if (e.key === '0') {
        handleZoomReset();
      } else if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, handleZoomIn, handleZoomOut, handleZoomReset, drawerOpen]);

  const handleToggleStamp = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        stamps: prev.profile.stamps.map((s) =>
          s.id === id ? { ...s, stamped: !s.stamped } : s
        ),
      },
    }));
  }, []);

  const handleReset = useCallback(() => {
    setData(DEFAULT_PASSPORT_DATA);
    setSpread(0);
    setMobilePage(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      if (window.location.hash.startsWith('#passport=')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {
      // ignore
    }
  }, []);

  const isOnCover = useLeafMode ? mobilePage === 0 : spread === 0;
  const mobileLabels = getMobilePageLabels(data);
  const spreadLabels = getSpreadLabels(customCount);
  const liveAnnouncement = useLeafMode
    ? `Page ${mobilePage + 1} of ${totalMobilePages}: ${mobileLabels[mobilePage] || 'Page'}`
    : `${spreadLabels[spread] || 'Spread'}`;

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Green architectural cutting mat + animated dappled leaf shadows */}
      <CuttingMatBackground matColor={data.colors.matColor} />

      {/* Center 3D interactive 2026 Recap Notebook */}
      <div className="relative z-10 w-full h-full">
        <PassportBook3D
          data={data}
          useLeafMode={useLeafMode}
          spread={spread}
          mobilePage={mobilePage}
          zoom={zoom}
          onZoomChange={setZoom}
          pan={pan}
          onPanChange={setPan}
          onNext={handleNext}
          onPrev={handlePrev}
          onToggleStamp={handleToggleStamp}
          onAddCustomPage={handleQuickAddCustomPage}
          drawerOpen={drawerOpen}
        />
      </div>

      {/* Subtle contextual prompt below closed front cover */}
      {isOnCover && zoom <= 1.05 && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-all duration-500 whitespace-nowrap bottom-[8.2rem] sm:bottom-[5.2rem] ${
            drawerOpen ? 'lg:-ml-[204px]' : ''
          }`}
        >
          <span className="font-mono text-[10px] sm:text-[10.5px] tracking-[0.12em] sm:tracking-[0.14em] uppercase text-[#eef6ef]/80">
            {useLeafMode ? 'Swipe or tap cover to open' : 'Click cover · Pinch or + to zoom'}
          </span>
        </div>
      )}

      {/* Floating desk controls + zoom capsule */}
      <BookControls
        data={data}
        useLeafMode={useLeafMode}
        onToggleViewMode={handleToggleViewMode}
        spread={spread}
        mobilePage={mobilePage}
        zoom={zoom}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onZoomReset={handleZoomReset}
        onJumpSpread={handleJumpSpread}
        onPrev={handlePrev}
        onNext={handleNext}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((v) => !v)}
      />

      {/* Live Notebook Studio editor & custom page builder */}
      <CustomizePanel
        open={drawerOpen}
        data={data}
        onChange={setData}
        onReset={handleReset}
        onJumpSpread={handleJumpSpread}
        onJumpCustomPage={handleJumpCustomPage}
        requestedTab={requestedTab}
        onClearRequestedTab={() => setRequestedTab(null)}
      />
    </main>
  );
}
