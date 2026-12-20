import { useCallback, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { X } from 'lucide-react';
import {
  DEFAULT_AVATAR_URL,
  DEFAULT_PASSPORT_DATA,
  DEFAULT_POSTCARD_URL,
  createCustomPage,
} from './data/defaultPassport';
import {
  BadgeCanvasElement,
  MediaCanvasElement,
  PageCanvasData,
  PageStyleOverride,
  PassportData,
  StatCanvasElement,
  StrokeAnimIn,
  StrokeAnimOut,
  TextCanvasElement,
} from './types/passport';
import { decodeShareHash } from './utils/exportUtils';
import {
  MAX_CLOUD_VIDEO_BYTES,
  MAX_LOCAL_VIDEO_BYTES,
  formatBytes,
  generateMediaId,
  prepareStickerImage,
  probeVideoAspectRatio,
} from './utils/mediaUtils';
import {
  getInitialMuteState,
  playPageFlipSound,
  setStoredMuteState,
  unlockAudioEngine,
} from './utils/soundEffects';
import {
  auth,
  googleProvider,
  isVerifiedOwnerEmail,
  testConnection,
} from './lib/firebase';
import { putLocalMedia } from './lib/localMediaStore';
import {
  preloadAllNotebookAssets,
  setCachedMediaUrl,
} from './lib/mediaCache';
import {
  fetchDraftNotebook,
  fetchPublicNotebook,
  publishNotebook,
  saveDraftNotebook,
  syncPrivateUserProfile,
} from './lib/notebookCloud';
import {
  PassportBook3D,
  getActivePageKeyForSpread,
  getSpreadLabels,
  getTotalSpreads,
} from './components/PassportBook3D';
import { BookControls } from './components/BookControls';
import { FloatingToolRail } from './components/FloatingToolRail';
import { ActiveBrushConfig } from './components/PageCanvasOverlay';
import { CoverExportModal } from './components/CoverExportModal';
import { PreloaderScreen } from './components/PreloaderScreen';
import { InlineEditProvider } from './components/InlineEditContext';

const STORAGE_KEY = 'recap-notebook-2026-v3';

interface ConfettiParticle {
  id: string;
  x: number;
  y: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
}

const CONFETTI_COLORS = ['#F8D57E', '#D93829', '#4E79A7', '#FBF7EE', '#E07A5F', '#2F9E66'];

function loadLocalDraftFallback(): PassportData {
  try {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#passport=')) {
      const shared = decodeShareHash(
        window.location.hash,
        DEFAULT_AVATAR_URL,
        DEFAULT_POSTCARD_URL
      );
      if (shared) return shared;
    }
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('recap-notebook-2026-v2');
    if (raw) {
      const parsed = JSON.parse(raw) as PassportData;
      if (parsed?.cover?.title && parsed?.profile?.stamps) {
        if (!Array.isArray(parsed.customPages)) parsed.customPages = [];
        if (!parsed.canvasPages) parsed.canvasPages = {};
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly
  }
  return { ...DEFAULT_PASSPORT_DATA, canvasPages: {} };
}

export default function App() {
  const [data, setData] = useState<PassportData>(loadLocalDraftFallback);
  const [publishedData, setPublishedData] = useState<PassportData | null>(null);
  const [lastPublishedAt, setLastPublishedAt] = useState<Date | null>(null);
  const [cloudVersion, setCloudVersion] = useState(1);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);

  // Zero-delay startup preloader state
  const [bootLoading, setBootLoading] = useState(true);
  const [bootProgress, setBootProgress] = useState(12);
  const [bootStatus, setBootStatus] = useState('Memuat notebook…');

  // Sound state (Web Audio API instant paper-flip synth)
  const [isMuted, setIsMuted] = useState<boolean>(getInitialMuteState);

  // Interactive element feedback (Popup Note & Confetti burst)
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [confetti, setConfetti] = useState<ConfettiParticle[]>([]);

  // Auth & Studio vs Public mode
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatusText, setPublishStatusText] = useState<string | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Pure 2P Spread Reader & Unified Camera state
  const [spread, setSpread] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Canvas Studio state
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [activeCanvasPageKey, setActiveCanvasPageKey] = useState('cover-front');
  const [brush, setBrush] = useState<ActiveBrushConfig>({
    enabled: false,
    color: '#D93829',
    width: 5,
    style: 'pen',
  });

  const isOwnerSignedIn = isVerifiedOwnerEmail(authUser?.email, authUser?.emailVerified);
  const isEditMode = isOwnerSignedIn && !isPreviewMode;

  const displayedData = isOwnerSignedIn ? data : publishedData || data;

  const customCount = (displayedData.customPages || []).length;
  const totalSpreads = getTotalSpreads(customCount);

  const showToast = useCallback((msg: string, ms = 2800) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), ms);
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      setStoredMuteState(next);
      if (!next) unlockAudioEngine();
      return next;
    });
  }, []);

  const handleTriggerConfetti = useCallback((clientX: number, clientY: number) => {
    const batchId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const burst: ConfettiParticle[] = Array.from({ length: 18 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.35;
      const dist = 48 + Math.random() * 88;
      return {
        id: `${batchId}_${i}`,
        x: clientX,
        y: clientY,
        tx: `${Math.round(Math.cos(angle) * dist)}px`,
        ty: `${Math.round(Math.sin(angle) * dist - 24)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 420)}deg`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 6 + Math.round(Math.random() * 6),
      };
    });
    setConfetti((prev) => [...prev, ...burst]);
    window.setTimeout(() => {
      setConfetti((prev) => prev.filter((p) => !p.id.startsWith(batchId)));
    }, 820);
  }, []);

  // Pre-warm Web Audio engine on the very first user gesture for 0ms flip SFX
  useEffect(() => {
    const warm = () => {
      unlockAudioEngine();
      window.removeEventListener('pointerdown', warm);
      window.removeEventListener('keydown', warm);
    };
    window.addEventListener('pointerdown', warm, { passive: true });
    window.addEventListener('keydown', warm, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', warm);
      window.removeEventListener('keydown', warm);
    };
  }, []);

  // Keep active canvas key synced when user flips spreads
  useEffect(() => {
    const key = getActivePageKeyForSpread(displayedData, spread);
    setActiveCanvasPageKey(key);
    setSelectedElementId(null);
  }, [spread, displayedData.customPages?.length]);

  // 1. Connectivity probe, Public Showcase fetch, and Zero-Delay Asset Preloader on boot
  useEffect(() => {
    void testConnection();
    let mounted = true;
    let finished = false;

    const finishBoot = () => {
      if (finished || !mounted) return;
      finished = true;
      setBootProgress(100);
      setBootStatus('Siap dibuka!');
      window.setTimeout(() => {
        if (mounted) setBootLoading(false);
      }, 220);
    };

    // Safety cap so slow connections never trap visitors on the preloader
    const safetyTimer = window.setTimeout(finishBoot, 4500);

    const bootstrap = async () => {
      let targetData = data;
      try {
        setBootProgress(18);
        setBootStatus('Mengambil edisi terbaru…');
        const pub = await fetchPublicNotebook();
        if (mounted && pub) {
          setPublishedData(pub.data);
          setLastPublishedAt(pub.publishedAt || pub.updatedAt || null);
          setCloudVersion(pub.version || 1);
          if (!isVerifiedOwnerEmail(auth.currentUser?.email, auth.currentUser?.emailVerified)) {
            setData(pub.data);
            targetData = pub.data;
          }
        }
      } catch {
        // Use local fallback cleanly
      }

      if (!mounted) return;
      const allowUnpub = isVerifiedOwnerEmail(auth.currentUser?.email, auth.currentUser?.emailVerified);
      setBootProgress(32);
      setBootStatus('Menyiapkan aset & stiker…');
      await preloadAllNotebookAssets(targetData, allowUnpub, (pct, label) => {
        if (!mounted || finished) return;
        const scaled = Math.min(99, 32 + Math.round(pct * 0.67));
        setBootProgress(scaled);
        setBootStatus(label);
      });

      window.clearTimeout(safetyTimer);
      finishBoot();
    };

    void bootstrap();
    return () => {
      mounted = false;
      window.clearTimeout(safetyTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Auth readiness gate & Owner draft hydration (+ RAM preload for draft stickers)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user && isVerifiedOwnerEmail(user.email, user.emailVerified)) {
        try {
          await syncPrivateUserProfile(user.uid, user.email || '', user.displayName || 'Owner');
          const draft = await fetchDraftNotebook(user.uid);
          if (draft?.data) {
            setData(draft.data);
            setCloudVersion(draft.version || 1);
            void preloadAllNotebookAssets(draft.data, true);
          }
        } catch (err) {
          console.warn('Could not load owner draft yet:', err);
        }
      }
    });
    return unsub;
  }, []);

  // 3. Persist local draft automatically + debounced cloud draft save for owner
  const draftSaveTimerRef = useRef<number | null>(null);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (!isEditMode) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors (large blobs are safely in IndexedDB)
    }

    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }

    setHasUnpublishedChanges(true);
    if (!authReady || !authUser || !isOwnerSignedIn) return;

    if (draftSaveTimerRef.current) window.clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = window.setTimeout(() => {
      void saveDraftNotebook(authUser.uid, data, cloudVersion).catch((err) => {
        console.warn('Cloud draft autosave failed:', err);
      });
    }, 1600);

    return () => {
      if (draftSaveTimerRef.current) window.clearTimeout(draftSaveTimerRef.current);
    };
  }, [data, isEditMode, authReady, authUser, isOwnerSignedIn, cloudVersion]);

  // Reset pan when zooming back to fit
  useEffect(() => {
    if (zoom <= 1.02) setPan({ x: 0, y: 0 });
  }, [zoom]);

  // Keep spread index valid
  useEffect(() => {
    setSpread((s) => Math.min(s, totalSpreads));
  }, [totalSpreads]);

  // Update HTML document title to match live recap
  useEffect(() => {
    document.title = `${displayedData.cover.title || '2026 Recap'} — ${
      displayedData.cover.ownerName || 'Notebook'
    }`;
  }, [displayedData.cover.title, displayedData.cover.ownerName]);

  const handleNext = useCallback(() => {
    setSelectedElementId(null);
    setSpread((s) => (s >= totalSpreads ? s : Math.min(totalSpreads, s + 1)));
  }, [totalSpreads]);

  const handlePrev = useCallback(() => {
    setSelectedElementId(null);
    setSpread((s) => (s <= 0 ? s : Math.max(0, s - 1)));
  }, []);

  const handleJumpSpread = useCallback(
    (targetSpread: number) => {
      setSelectedElementId(null);
      setSpread(Math.max(0, Math.min(totalSpreads, targetSpread)));
    },
    [totalSpreads]
  );

  const handleFlipStart = useCallback(
    (direction: 'next' | 'prev') => {
      playPageFlipSound(direction, isMuted);
    },
    [isMuted]
  );

  const handleResetCamera = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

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
      } else if (e.key === '0') {
        handleResetCamera();
      } else if (e.key === 'Escape') {
        setCoverModalOpen(false);
        setActiveNote(null);
        setSelectedElementId(null);
        setBrush((b) => ({ ...b, enabled: false }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, handleResetCamera]);

  // Auth actions
  const handleSignIn = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isVerifiedOwnerEmail(result.user.email, result.user.emailVerified)) {
        await signOut(auth);
        showToast('Akun ini hanya memiliki akses baca publik.', 3600);
        return;
      }
      setIsPreviewMode(false);
      showToast('Masuk ke Owner Studio ✨');
    } catch (err) {
      console.warn('Sign in cancelled or failed:', err);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setCoverModalOpen(false);
    setIsPreviewMode(false);
    setBrush((b) => ({ ...b, enabled: false }));
    setSelectedElementId(null);
    if (publishedData) setData(publishedData);
    showToast('Keluar ke mode baca publik');
  }, [publishedData, showToast]);

  const handlePublish = useCallback(async () => {
    if (!authUser || !isOwnerSignedIn) return;
    setIsPublishing(true);
    setPublishStatusText('Mempersiapkan…');
    try {
      const nextVersion = cloudVersion + 1;
      const { skippedLargeMedia } = await publishNotebook(
        authUser.uid,
        data,
        nextVersion,
        (msg) => setPublishStatusText(msg)
      );
      setPublishedData(data);
      setCloudVersion(nextVersion);
      setLastPublishedAt(new Date());
      setHasUnpublishedChanges(false);
      if (skippedLargeMedia > 0) {
        showToast(`Published! (${skippedLargeMedia} video > 4 MB hanya tampil lokal)`, 4200);
      } else {
        showToast('Berhasil di-publish! Semua orang bisa melihat recap Anda 🎉', 3800);
      }
    } catch (err) {
      console.error('Publish failed:', err);
      showToast('Gagal publish. Periksa koneksi lalu coba lagi.', 3600);
    } finally {
      setIsPublishing(false);
      setPublishStatusText(null);
    }
  }, [authUser, isOwnerSignedIn, cloudVersion, data, showToast]);

  const handleSharePublicLink = useCallback(async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: displayedData.cover.title || '2026 Recap Notebook',
          text: `Lihat ${displayedData.cover.title || '2026 Recap Notebook'} milik ${displayedData.cover.ownerName}!`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast('Link publik disalin!');
    } catch {
      showToast('Salin alamat dari browser untuk membagikan');
    }
  }, [displayedData.cover.title, displayedData.cover.ownerName, showToast]);

  // Canvas mutation helpers
  const updateCanvasPage = useCallback((pageKey: string, next: PageCanvasData) => {
    setData((prev) => ({
      ...prev,
      canvasPages: {
        ...(prev.canvasPages || {}),
        [pageKey]: next,
      },
    }));
  }, []);

  const currentPageCanvas: PageCanvasData = data.canvasPages?.[activeCanvasPageKey] || {
    elements: [],
    strokes: [],
  };

  const addElementToActivePage = useCallback(
    (el: MediaCanvasElement | TextCanvasElement | StatCanvasElement | BadgeCanvasElement) => {
      const existing = data.canvasPages?.[activeCanvasPageKey] || { elements: [], strokes: [] };
      const maxZ = existing.elements.reduce((m, item) => Math.max(m, item.zIndex || 1), 1);
      const item = { ...el, zIndex: maxZ + 1 };
      updateCanvasPage(activeCanvasPageKey, {
        ...existing,
        elements: [...existing.elements, item],
      });
      setSelectedElementId(item.id);
    },
    [data.canvasPages, activeCanvasPageKey, updateCanvasPage]
  );

  const handleAddText = useCallback(() => {
    const el: TextCanvasElement = {
      id: `txt_${Date.now()}`,
      type: 'text',
      x: 50,
      y: 44,
      width: 62,
      rotation: -2,
      zIndex: 10,
      content: 'Ketuk lagi untuk edit ✨',
      fontFamily: 'hand',
      fontSize: 32,
      color: '#162844',
      bgStyle: 'pill',
      bgColor: '#FBF7EE',
      bold: true,
      italic: false,
      align: 'center',
    };
    addElementToActivePage(el);
  }, [addElementToActivePage]);

  const handleUploadPhoto = useCallback(
    async (file: File) => {
      setIsUploadingMedia(true);
      try {
        const prepared = await prepareStickerImage(file);
        const mediaId = generateMediaId('photo');
        const objUrl = URL.createObjectURL(prepared.blob);
        setCachedMediaUrl(mediaId, objUrl, prepared.mimeType);
        await putLocalMedia({
          id: mediaId,
          blob: prepared.blob,
          mimeType: prepared.mimeType,
          kind: 'photo',
          pageKey: activeCanvasPageKey,
          updatedAt: Date.now(),
        });

        const el: MediaCanvasElement = {
          id: `ph_${Date.now()}`,
          type: 'photo',
          mediaId,
          src: objUrl,
          aspectRatio: prepared.aspectRatio,
          hasTransparency: prepared.hasTransparency,
          x: 50,
          y: 48,
          width: 48,
          rotation: -3,
          zIndex: 10,
          styleMode: prepared.hasTransparency ? 'sticker' : 'plain',
          caption: '2026 Moment',
          tapeColor: '#E6DCB8',
        };
        addElementToActivePage(el);
        showToast(
          prepared.hasTransparency
            ? 'PNG transparan ditambahkan sebagai stiker! Ketuk lagi untuk ganti gaya.'
            : 'Foto ditambahkan! Ketuk lagi untuk gaya Stiker / Polaroid.'
        );
      } catch {
        showToast('Gagal memproses foto tersebut.');
      } finally {
        setIsUploadingMedia(false);
      }
    },
    [activeCanvasPageKey, addElementToActivePage, showToast]
  );

  const handleUploadVideo = useCallback(
    async (file: File) => {
      if (file.size > MAX_LOCAL_VIDEO_BYTES) {
        showToast(`Video terlalu besar (${formatBytes(file.size)}). Maks 15 MB.`, 3600);
        return;
      }
      setIsUploadingMedia(true);
      try {
        const ratio = await probeVideoAspectRatio(file);
        const mediaId = generateMediaId('video');
        const objUrl = URL.createObjectURL(file);
        setCachedMediaUrl(mediaId, objUrl, file.type || 'video/mp4');
        await putLocalMedia({
          id: mediaId,
          blob: file,
          mimeType: file.type || 'video/mp4',
          kind: 'video',
          pageKey: activeCanvasPageKey,
          updatedAt: Date.now(),
        });

        const el: MediaCanvasElement = {
          id: `vd_${Date.now()}`,
          type: 'video',
          mediaId,
          src: objUrl,
          aspectRatio: ratio,
          x: 50,
          y: 48,
          width: 44,
          rotation: 2,
          zIndex: 10,
          styleMode: 'polaroid',
          caption: 'Live clip · 2026',
          tapeColor: '#E6DCB8',
          muted: true,
        };
        addElementToActivePage(el);
        if (file.size > MAX_CLOUD_VIDEO_BYTES) {
          showToast(
            `Video (${formatBytes(file.size)}) tersimpan lokal. Untuk tampil di semua orang, gunakan klip ≤ 4 MB.`,
            4500
          );
        } else {
          showToast('Video ditambahkan! Ketuk lagi untuk gaya Stiker / Polaroid.');
        }
      } catch {
        showToast('Gagal memproses video.');
      } finally {
        setIsUploadingMedia(false);
      }
    },
    [activeCanvasPageKey, addElementToActivePage, showToast]
  );

  const handleAddStat = useCallback(
    (variant: 'coral' | 'navy' | 'cream') => {
      const palette =
        variant === 'coral'
          ? { bg: '#D24937', text: '#FDF7EC', accent: '#F8D57E' }
          : variant === 'navy'
          ? { bg: '#162844', text: '#FBF7EE', accent: '#F8D57E' }
          : { bg: '#FBF7EE', text: '#162844', accent: '#D24937' };
      const el: StatCanvasElement = {
        id: `st_${Date.now()}`,
        type: 'stat',
        x: 50,
        y: 52,
        width: 36,
        rotation: 2,
        zIndex: 10,
        value: '365',
        label: 'DAYS IN 2026',
        bgColor: palette.bg,
        textColor: palette.text,
        accentColor: palette.accent,
      };
      addElementToActivePage(el);
    },
    [addElementToActivePage]
  );

  const handleAddBadge = useCallback(
    (variant: 'pill' | 'stamp' | 'tape', label: string) => {
      const el: BadgeCanvasElement = {
        id: `bg_${Date.now()}`,
        type: 'badge',
        x: 50,
        y: 34,
        width: variant === 'stamp' ? 42 : 46,
        rotation: variant === 'stamp' ? -8 : 3,
        zIndex: 10,
        label,
        sublabel: variant === 'stamp' ? 'EDITION 2026' : undefined,
        bgColor:
          variant === 'stamp' ? '#D93829' : variant === 'tape' ? '#E6DCB8' : '#162844',
        textColor: variant === 'tape' ? '#162844' : '#FBF7EE',
        variant,
      };
      addElementToActivePage(el);
    },
    [addElementToActivePage]
  );

  const handleUndoStroke = useCallback(() => {
    const existing = data.canvasPages?.[activeCanvasPageKey];
    if (!existing?.strokes?.length) return;
    updateCanvasPage(activeCanvasPageKey, {
      ...existing,
      strokes: existing.strokes.slice(0, -1),
    });
  }, [data.canvasPages, activeCanvasPageKey, updateCanvasPage]);

  const handleClearStrokes = useCallback(() => {
    const existing = data.canvasPages?.[activeCanvasPageKey];
    if (!existing) return;
    updateCanvasPage(activeCanvasPageKey, { ...existing, strokes: [] });
  }, [data.canvasPages, activeCanvasPageKey, updateCanvasPage]);

  const handleChangePageOverride = useCallback(
    (nextOverride: PageStyleOverride) => {
      const existing = data.canvasPages?.[activeCanvasPageKey] || { elements: [], strokes: [] };
      updateCanvasPage(activeCanvasPageKey, { ...existing, override: nextOverride });
    },
    [data.canvasPages, activeCanvasPageKey, updateCanvasPage]
  );

  const handleApplyStrokeAnimToPage = useCallback(
    (inAnim: StrokeAnimIn, outAnim: StrokeAnimOut) => {
      const existing = data.canvasPages?.[activeCanvasPageKey] || { elements: [], strokes: [] };
      const nextDefault = {
        in: inAnim,
        out: outAnim,
        durationMs: existing.defaultStrokeAnim?.durationMs || 720,
      };
      updateCanvasPage(activeCanvasPageKey, {
        ...existing,
        defaultStrokeAnim: nextDefault,
        strokes: existing.strokes.map((st) => ({
          ...st,
          animation: { ...nextDefault },
        })),
      });
    },
    [data.canvasPages, activeCanvasPageKey, updateCanvasPage]
  );

  const handleAddCustomPage = useCallback(() => {
    const nextIdx = (data.customPages || []).length;
    const newPage = createCustomPage('journal', nextIdx + 1);
    setData((prev) => ({
      ...prev,
      customPages: [...(prev.customPages || []), newPage],
    }));
    const targetSpread = 5 + Math.floor((nextIdx + 1) / 2);
    setSpread(targetSpread);
    showToast('Halaman baru ditambahkan!');
  }, [data.customPages, showToast]);

  const isCurrentCustomPage = activeCanvasPageKey.startsWith('cp-');
  const handleDeleteCurrentCustomPage = useCallback(() => {
    if (!isCurrentCustomPage) return;
    const targetId = activeCanvasPageKey.replace(/^cp-/, '');
    setData((prev) => ({
      ...prev,
      customPages: (prev.customPages || []).filter((cp) => cp.id !== targetId),
    }));
    showToast('Halaman kustom dihapus');
  }, [isCurrentCustomPage, activeCanvasPageKey, showToast]);

  const handleToggleStamp = useCallback(
    (id: string) => {
      // Public visitors can playfully toggle stamps locally without mutating owner's published cloud data
      setData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          stamps: prev.profile.stamps.map((s) =>
            s.id === id ? { ...s, stamped: !s.stamped } : s
          ),
        },
      }));
      if (isPreviewMode && publishedData) {
        setPublishedData((prev) =>
          prev
            ? {
                ...prev,
                profile: {
                  ...prev.profile,
                  stamps: prev.profile.stamps.map((s) =>
                    s.id === id ? { ...s, stamped: !s.stamped } : s
                  ),
                },
              }
            : prev
        );
      }
    },
    [isPreviewMode, publishedData]
  );

  const handleReset = useCallback(() => {
    setData({ ...DEFAULT_PASSPORT_DATA, canvasPages: {} });
    setSpread(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Reset ke notebook default 2026');
  }, [showToast]);

  const isOnCover = spread === 0;
  const spreadLabels = getSpreadLabels(customCount);
  const liveAnnouncement = `${spreadLabels[spread] || 'Spread'}`;

  return (
    <main
      className="relative w-full h-[100dvh] overflow-hidden"
      style={{ backgroundColor: displayedData.colors.matColor }}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Zero-Delay Asset Preloader Screen */}
      <PreloaderScreen
        visible={bootLoading}
        progress={bootProgress}
        statusLabel={bootStatus}
        title={displayedData.cover.title}
        year={displayedData.cover.year}
      />

      {/* Unified Camera World: Cutting Mat Background + Pure 2P 3D Notebook */}
      <InlineEditProvider isEditMode={isEditMode} patchData={setData}>
        <div className="relative z-10 w-full h-full">
          <PassportBook3D
            data={displayedData}
            spread={spread}
            zoom={zoom}
            onZoomChange={setZoom}
            pan={pan}
            onPanChange={setPan}
            onResetCamera={handleResetCamera}
            onNext={handleNext}
            onPrev={handlePrev}
            onJumpSpread={handleJumpSpread}
            onToggleStamp={handleToggleStamp}
            onAddCustomPage={handleAddCustomPage}
            isEditMode={isEditMode}
            allowUnpublishedMedia={isOwnerSignedIn}
            brush={brush}
            selectedElementId={selectedElementId}
            onSelectElement={setSelectedElementId}
            activeCanvasPageKey={activeCanvasPageKey}
            onActivePageKeyChange={setActiveCanvasPageKey}
            onUpdateCanvasPage={updateCanvasPage}
            onTriggerNote={(text) => setActiveNote(text)}
            onTriggerConfetti={handleTriggerConfetti}
            onFlipStart={handleFlipStart}
          />
        </div>
      </InlineEditProvider>

      {/* Lightweight Confetti Burst Overlay for interactive stickers */}
      {confetti.length > 0 && (
        <div className="fixed inset-0 z-[70] pointer-events-none overflow-hidden" aria-hidden="true">
          {confetti.map((p) => (
            <span
              key={p.id}
              className="confetti-dot fixed rounded-[2px]"
              style={
                {
                  left: p.x,
                  top: p.y,
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Popup Note Card for interactive stickers */}
      {activeNote && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-5 bg-black/45 backdrop-blur-[2px]"
          onClick={() => setActiveNote(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[340px] rounded-2xl bg-[#FBF7EE] text-[#162844] p-6 shadow-[0_24px_60px_rgba(6,16,10,0.48)] border border-[#E2C173]/60"
          >
            <button
              type="button"
              onClick={() => setActiveNote(null)}
              aria-label="Tutup catatan"
              className="absolute right-3 top-3 w-8 h-8 rounded-full bg-[#162844]/8 hover:bg-[#162844]/16 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#A63A2B] mb-2">
              Catatan Interaktif
            </p>
            <p className="font-serif italic text-[17px] leading-relaxed whitespace-pre-wrap">
              {activeNote}
            </p>
          </div>
        </div>
      )}

      {/* Subtle contextual prompt below closed front cover */}
      {isOnCover && zoom <= 1.05 && !selectedElementId && !brush.enabled && !bootLoading && (
        <div className="fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none whitespace-nowrap bottom-[5.4rem]">
          <span className="font-mono text-[10px] sm:text-[10.5px] tracking-[0.12em] uppercase text-[#eef6ef]/82">
            {isEditMode
              ? 'Ketuk teks untuk edit · Rail kanan untuk stiker'
              : 'Klik cover untuk buka · Cubit / scroll untuk zoom'}
          </span>
        </div>
      )}

      {/* Clean floating feedback toast */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#12261c]/95 text-[#FBF7EE] border border-[#F8D57E]/35 shadow-2xl font-display text-[12px] font-medium whitespace-nowrap max-w-[90vw] truncate"
          style={{ top: 'max(4.4rem, calc(env(safe-area-inset-top) + 3.6rem))' }}
        >
          {toast}
        </div>
      )}

      {/* Floating desk controls (Pure 2P, Pinch Zoom, Sound Mute Toggle) */}
      <BookControls
        data={displayedData}
        spread={spread}
        onJumpSpread={handleJumpSpread}
        onPrev={handlePrev}
        onNext={handleNext}
        isOwnerSignedIn={isOwnerSignedIn}
        isPreviewMode={isPreviewMode}
        onTogglePreview={() => {
          setSelectedElementId(null);
          setBrush((b) => ({ ...b, enabled: false }));
          setIsPreviewMode((p) => !p);
        }}
        onSignInClick={() => void handleSignIn()}
        onShareClick={() => void handleSharePublicLink()}
        onPublishClick={() => void handlePublish()}
        isPublishing={isPublishing}
        hasUnpublishedChanges={hasUnpublishedChanges}
        isPublishedLive={Boolean(publishedData || lastPublishedAt)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
      />

      {/* Instagram Story–Style Floating Circular Right Tool Rail (Owner Studio ONLY!) */}
      {isEditMode && (
        <FloatingToolRail
          brush={brush}
          onBrushChange={(next) => {
            if (next.enabled) setSelectedElementId(null);
            setBrush(next);
          }}
          onUndoStroke={handleUndoStroke}
          onClearStrokes={handleClearStrokes}
          hasStrokes={(currentPageCanvas.strokes || []).length > 0}
          onAddText={handleAddText}
          onUploadPhoto={(file) => void handleUploadPhoto(file)}
          onUploadVideo={(file) => void handleUploadVideo(file)}
          onAddStat={handleAddStat}
          onAddBadge={handleAddBadge}
          pageOverride={currentPageCanvas.override}
          onChangePageOverride={handleChangePageOverride}
          onAddCustomPage={handleAddCustomPage}
          canDeleteCurrentCustomPage={isCurrentCustomPage}
          onDeleteCurrentCustomPage={handleDeleteCurrentCustomPage}
          onOpenCoverModal={() => setCoverModalOpen(true)}
          isUploadingMedia={isUploadingMedia}
          onApplyStrokeAnimToPage={handleApplyStrokeAnimToPage}
        />
      )}

      {/* Compact Cover, Publish & Export Modal (Owner Studio ONLY!) */}
      {isOwnerSignedIn && (
        <CoverExportModal
          open={coverModalOpen}
          onClose={() => setCoverModalOpen(false)}
          data={data}
          onChange={setData}
          onReset={handleReset}
          onPublish={handlePublish}
          isPublishing={isPublishing}
          publishStatusText={publishStatusText}
          hasUnpublishedChanges={hasUnpublishedChanges}
          lastPublishedAt={lastPublishedAt}
          ownerEmail={authUser?.email}
          onSignOut={() => void handleSignOut()}
          onCopyPublicLink={() => void handleSharePublicLink()}
        />
      )}
    </main>
  );
}
