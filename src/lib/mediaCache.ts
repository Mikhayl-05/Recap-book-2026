import { PassportData, MediaCanvasElement } from '../types/passport';
import { fetchPublicMediaBlob } from './notebookCloud';
import navyLeatherUrl from '../assets/images/navy_leather_texture_1797688377166.jpg';
import archivalPaperUrl from '../assets/images/archival_paper_texture_1797688374539.jpg';

/**
 * Global RAM ObjectURL registry hydrated during startup PreloaderScreen.
 * Ensures photos & videos display instantly (0ms delay, zero "Loading…" flicker)
 * while flipping pages across the 2P notebook.
 */
const urlMap = new Map<string, string>();
const mimeMap = new Map<string, string>();

export function getCachedMediaUrl(mediaId: string): string | null {
  return urlMap.get(mediaId) || null;
}

export function setCachedMediaUrl(mediaId: string, url: string, mimeType = ''): void {
  urlMap.set(mediaId, url);
  if (mimeType) mimeMap.set(mediaId, mimeType);
}

export function getCachedMediaMime(mediaId: string): string {
  return mimeMap.get(mediaId) || '';
}

function preloadImageUrl(src: string): Promise<void> {
  return new Promise((resolve) => {
    if (!src) {
      resolve();
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

export async function preloadAllNotebookAssets(
  data: PassportData,
  allowUnpublishedMedia: boolean,
  onProgress?: (pct: number, label: string) => void
): Promise<void> {
  const staticUrls = [
    navyLeatherUrl,
    archivalPaperUrl,
    data.profile?.avatarUrl,
    data.highlight?.postcardUrl,
    ...(data.customPages || []).map((p) => p.photoUrl),
  ].filter((u): u is string => Boolean(u && typeof u === 'string'));

  const mediaElements: MediaCanvasElement[] = [];
  if (data.canvasPages) {
    Object.values(data.canvasPages).forEach((page) => {
      (page.elements || []).forEach((el) => {
        if ((el.type === 'photo' || el.type === 'video') && el.mediaId) {
          mediaElements.push(el as MediaCanvasElement);
        }
      });
    });
  }

  const totalTasks = 1 + staticUrls.length + mediaElements.length;
  let completed = 0;

  const bump = (label: string) => {
    completed += 1;
    const pct = Math.min(100, Math.round((completed / Math.max(1, totalTasks)) * 100));
    onProgress?.(pct, label);
  };

  // 1. Preload Google Fonts cleanly
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((res) => window.setTimeout(res, 2200)),
      ]);
    }
  } catch {
    // ignore
  }
  bump('Tipografi siap');

  // 2. Preload core textures & static images in parallel
  await Promise.all(
    staticUrls.map(async (url) => {
      await preloadImageUrl(url);
      bump('Tekstur & foto siap');
    })
  );

  // 3. Hydrate all canvas photo/video blobs into RAM ObjectURL map + IndexedDB
  await Promise.all(
    mediaElements.map(async (el) => {
      if (urlMap.has(el.mediaId)) {
        bump('Stiker siap');
        return;
      }
      if (el.src && (el.src.startsWith('blob:') || el.src.startsWith('data:'))) {
        setCachedMediaUrl(el.mediaId, el.src);
        bump('Stiker siap');
        return;
      }
      try {
        const res = await fetchPublicMediaBlob(el.mediaId, allowUnpublishedMedia);
        if (res?.blob) {
          const objUrl = URL.createObjectURL(res.blob);
          setCachedMediaUrl(el.mediaId, objUrl, res.mimeType);
          if (el.type === 'photo') {
            await preloadImageUrl(objUrl);
          }
        }
      } catch {
        // non-blocking
      }
      bump(el.type === 'video' ? 'Video stiker siap' : 'Foto stiker siap');
    })
  );

  onProgress?.(100, 'Membuka notebook…');
}
