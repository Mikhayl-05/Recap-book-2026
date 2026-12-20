export const MAX_CLOUD_VIDEO_BYTES = 4.2 * 1024 * 1024; // ~4.2 MB safe chunked publish limit
export const MAX_LOCAL_VIDEO_BYTES = 15 * 1024 * 1024;
export const CHUNK_CHAR_SIZE = 420_000; // comfortably under Firestore 1 MiB document cap

/**
 * Inspects a small canvas sample to detect if a PNG/WebP image contains real transparency
 * so die-cut stickers keep their alpha channel intact when compressed.
 */
function hasAlphaTransparency(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const data = ctx.getImageData(0, 0, w, h).data;
    const stride = Math.max(4, Math.floor(data.length / 4 / 1200) * 4);
    for (let i = 3; i < data.length; i += stride) {
      if (data[i] < 245) return true;
    }
  } catch {
    return false;
  }
  return false;
}

export interface PreparedImageResult {
  blob: Blob;
  mimeType: string;
  aspectRatio: number;
  width: number;
  height: number;
  hasTransparency: boolean;
}

/**
 * Compresses an uploaded image client-side while preserving alpha transparency
 * on PNG/WebP stickers so white die-cut outlines hug the exact object silhouette.
 */
export function prepareStickerImage(
  file: File,
  maxDimension = 960
): Promise<PreparedImageResult> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const srcW = img.naturalWidth || img.width || 400;
        const srcH = img.naturalHeight || img.height || 400;
        const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
        const w = Math.max(1, Math.round(srcW * scale));
        const h = Math.max(1, Math.round(srcH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        const isAlphaFormat = file.type === 'image/png' || file.type === 'image/webp';
        const hasTransparency = isAlphaFormat && hasAlphaTransparency(ctx, w, h);

        // Keep PNG if transparent so die-cut outline works flawlessly; otherwise crisp WebP/JPEG
        const targetMime = hasTransparency ? 'image/png' : 'image/webp';
        const quality = hasTransparency ? undefined : 0.84;

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              reject(new Error('Could not encode image.'));
              return;
            }
            // If transparent PNG is still heavy, re-scale once down to 680px
            if (hasTransparency && blob.size > 1_100_000 && maxDimension > 680) {
              prepareStickerImage(file, 680).then(resolve).catch(reject);
              return;
            }
            resolve({
              blob,
              mimeType: blob.type || targetMime,
              aspectRatio: w / h,
              width: w,
              height: h,
              hasTransparency,
            });
          },
          targetMime,
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load that image file.'));
    };
    img.src = objectUrl;
  });
}

export function probeVideoAspectRatio(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    const done = (ratio: number) => {
      URL.revokeObjectURL(url);
      resolve(ratio);
    };
    video.onloadedmetadata = () => {
      if (video.videoWidth && video.videoHeight) {
        done(video.videoWidth / video.videoHeight);
      } else {
        done(9 / 16);
      }
    };
    video.onerror = () => done(9 / 16);
    video.src = url;
  });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to encode media'));
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function splitBase64IntoChunks(base64: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += CHUNK_CHAR_SIZE) {
    chunks.push(base64.slice(i, i + CHUNK_CHAR_SIZE));
  }
  return chunks.length ? chunks : [''];
}

export function generateMediaId(kind: 'photo' | 'video'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${kind}_${Date.now()}_${rand}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
