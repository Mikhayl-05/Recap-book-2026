import { PassportData } from '../types/passport';

/**
 * Deterministic PRNG for stable 52-week heatmap rendering
 */
export function seededRandom(seed: number): () => number {
  let s = Math.floor(seed) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateHeatmapMatrix(seed: number, density: number): number[][] {
  const rand = seededRandom(seed);
  const weeks = 26; // crisp half-year dense ledger (26x7 = 182 cells, reads super clearly on a book page)
  const days = 7;
  const matrix: number[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: number[] = [];
    // Subtle seasonal wave so patterns feel organic
    const seasonalWave = 0.72 + 0.35 * Math.sin((w / weeks) * Math.PI * 2.2 - 0.6);
    for (let d = 0; d < days; d++) {
      const r = rand();
      const threshold = (1 - density) * 0.85;
      if (r < threshold * 0.7) {
        col.push(0);
      } else {
        const val = r * seasonalWave;
        if (val > 0.88) col.push(4);
        else if (val > 0.68) col.push(3);
        else if (val > 0.45) col.push(2);
        else col.push(1);
      }
    }
    matrix.push(col);
  }
  return matrix;
}

/**
 * Formats an authentic 2-line passport MRZ zone from owner name & year
 */
export function buildMrzLines(ownerName: string, passportNo: string, year: string): [string, string] {
  const clean = (s: string) =>
    s
      .toUpperCase()
      .replace(/[^A-Z0-9 ]/g, '')
      .trim()
      .replace(/\s+/g, '<');

  const parts = ownerName.trim().split(/\s+/);
  const surname = clean(parts.length > 1 ? parts[parts.length - 1] : parts[0] || 'TRAVELER');
  const given = clean(parts.length > 1 ? parts.slice(0, -1).join(' ') : 'FIELD');

  const line1Raw = `P<FLD${surname}<<${given}`;
  const line1 = line1Raw.padEnd(36, '<').slice(0, 36);

  const noClean = clean(passportNo).replace(/</g, '').padEnd(10, '0').slice(0, 10);
  const yrClean = (year.replace(/[^0-9]/g, '') || '2026').slice(-2);
  const line2Raw = `${noClean}3FLD${yrClean}01018F${yrClean}12319<<<<`;
  const line2 = line2Raw.padEnd(36, '<').slice(0, 36);

  return [line1, line2];
}

/**
 * Safe UTF-8 base64 encoding for shareable URL hashes (strips uploaded data URLs so links remain compact)
 */
export function encodeShareHash(data: PassportData): { hash: string; strippedImages: boolean } {
  let strippedImages = false;
  const clone: PassportData = JSON.parse(JSON.stringify(data));
  if (clone.profile.avatarUrl.startsWith('data:')) {
    clone.profile.avatarUrl = '';
    strippedImages = true;
  }
  if (clone.highlight.postcardUrl.startsWith('data:')) {
    clone.highlight.postcardUrl = '';
    strippedImages = true;
  }
  if (Array.isArray(clone.customPages)) {
    clone.customPages = clone.customPages.map((p) => {
      if (p.photoUrl && p.photoUrl.startsWith('data:')) {
        strippedImages = true;
        return { ...p, photoUrl: '' };
      }
      return p;
    });
  }
  const json = JSON.stringify(clone);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return { hash: btoa(binary), strippedImages };
}

export function decodeShareHash(
  hash: string,
  fallbackAvatar: string,
  fallbackPostcard: string
): PassportData | null {
  try {
    const clean = hash.replace(/^#passport=/, '');
    if (!clean) return null;
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as PassportData;
    if (!parsed?.cover?.title || !parsed?.profile?.stamps) return null;
    if (!parsed.profile.avatarUrl) parsed.profile.avatarUrl = fallbackAvatar;
    if (!parsed.highlight.postcardUrl) parsed.highlight.postcardUrl = fallbackPostcard;
    if (!Array.isArray(parsed.customPages)) parsed.customPages = [];
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Compresses an uploaded image file to a tidy data URL so localStorage stays happy
 */
export function compressImageFile(file: File, maxSize = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Renders a crisp high-resolution keepsake PNG card of the passport cover + year summary
 */
export async function exportPassportCardPng(data: PassportData): Promise<void> {
  const w = 1400;
  const h = 920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Cutting mat background
  ctx.fillStyle = data.colors.matColor || '#2B5941';
  ctx.fillRect(0, 0, w, h);

  // Subtle cutting mat grid
  ctx.strokeStyle = 'rgba(228, 243, 232, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Book shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.filter = 'blur(26px)';
  ctx.fillRect(150, 115, 1110, 705);
  ctx.restore();

  // Open Passport spread card
  const leftX = 140;
  const topY = 95;
  const halfW = 560;
  const cardH = 710;

  // Left side: Navy cover
  ctx.fillStyle = data.colors.coverTint || '#162844';
  ctx.fillRect(leftX, topY, halfW, cardH);

  // Stitched border
  ctx.strokeStyle = 'rgba(232, 198, 128, 0.42)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.strokeRect(leftX + 26, topY + 26, halfW - 52, cardH - 52);
  ctx.setLineDash([]);

  // Foil tone
  const foilColor =
    data.cover.foil === 'silver'
      ? '#E4EBF2'
      : data.cover.foil === 'copper'
      ? '#E5A98A'
      : '#E8C678';

  ctx.fillStyle = foilColor;
  ctx.textAlign = 'center';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText(data.cover.eyebrow.toUpperCase(), leftX + halfW / 2, topY + 125);

  ctx.font = '700 62px "Bricolage Grotesque", sans-serif';
  ctx.fillText(data.cover.title, leftX + halfW / 2, topY + 225);

  ctx.font = 'italic 400 24px "Fraunces", serif';
  ctx.fillText(data.cover.subtitle, leftX + halfW / 2, topY + 272);

  // Dot-matrix globe emblem
  const cx = leftX + halfW / 2;
  const cy = topY + 410;
  for (let row = -5; row <= 5; row++) {
    for (let col = -5; col <= 5; col++) {
      const dist = Math.hypot(col, row);
      if (dist <= 5.05 && ((Math.abs(col) + Math.abs(row)) % 1 === 0)) {
        const edge = Math.abs(dist - 4.8) < 0.7 || row === 0 || col === 0 || Math.abs(col) === 2;
        ctx.beginPath();
        ctx.arc(cx + col * 15, cy + row * 15, edge ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fillStyle = edge ? foilColor : 'rgba(232,198,120,0.38)';
        ctx.fill();
      }
    }
  }

  ctx.fillStyle = foilColor;
  ctx.font = '700 44px "IBM Plex Mono", monospace';
  ctx.fillText(data.cover.year, leftX + halfW / 2, topY + 565);

  ctx.font = '500 22px "Bricolage Grotesque", sans-serif';
  ctx.fillText(data.cover.ownerName.toUpperCase(), leftX + halfW / 2, topY + 615);

  ctx.font = '400 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(232, 198, 128, 0.75)';
  ctx.fillText(data.cover.passportNo, leftX + halfW / 2, topY + 650);

  // Right side: Summary Highlight archival sheet
  const rightX = leftX + halfW;
  ctx.fillStyle = data.colors.highlightBg || '#D24937';
  ctx.fillRect(rightX, topY, halfW, cardH);

  // Spine crease shadow
  const crease = ctx.createLinearGradient(rightX - 16, 0, rightX + 22, 0);
  crease.addColorStop(0, 'rgba(0,0,0,0.22)');
  crease.addColorStop(0.5, 'rgba(0,0,0,0.08)');
  crease.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = crease;
  ctx.fillRect(rightX - 16, topY, 38, cardH);

  ctx.textAlign = 'left';
  ctx.fillStyle = data.colors.highlightText || '#FDF7EC';
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(data.highlight.eyebrow.toUpperCase(), rightX + 48, topY + 95);

  ctx.font = '700 116px "Fraunces", serif';
  ctx.fillStyle = data.colors.highlightAccent || '#F8D57E';
  ctx.fillText(data.highlight.heroNumber, rightX + 46, topY + 235);

  ctx.font = '600 24px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = data.colors.highlightText || '#FDF7EC';
  ctx.fillText(data.highlight.heroUnit, rightX + 48, topY + 280);

  ctx.font = 'italic 400 22px "Fraunces", serif';
  ctx.fillText(`“${data.summary.title}”`, rightX + 48, topY + 350);

  // Key stats row
  data.highlight.metrics.slice(0, 3).forEach((m, idx) => {
    const mx = rightX + 48 + idx * 160;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(mx, topY + 400, 140, 88);
    ctx.fillStyle = data.colors.highlightText || '#FDF7EC';
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.fillText(m.value, mx + 14, topY + 444);
    ctx.font = '400 13px "IBM Plex Mono", monospace';
    ctx.fillText(m.label.toUpperCase(), mx + 14, topY + 470);
  });

  // Exit stamp circle
  const scx = rightX + 405;
  const scy = topY + 595;
  ctx.save();
  ctx.translate(scx, scy);
  ctx.rotate(-0.18);
  ctx.strokeStyle = data.colors.highlightAccent || '#F8D57E';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = data.colors.highlightAccent || '#F8D57E';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText(data.summary.exitPort.slice(0, 12), 0, -18);
  ctx.font = '700 18px "IBM Plex Mono", monospace';
  ctx.fillText(data.summary.exitStatus, 0, 6);
  ctx.font = '400 12px "IBM Plex Mono", monospace';
  ctx.fillText(data.summary.exitDate, 0, 26);
  ctx.restore();

  // Bottom notebook colophon & subtle barcode
  ctx.strokeStyle = 'rgba(253, 247, 236, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rightX + 48, topY + 612);
  ctx.lineTo(rightX + halfW - 48, topY + 612);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(253, 247, 236, 0.8)';
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${(data.cover.title || '2026 RECAP').toUpperCase()} · ${data.cover.year}`,
    rightX + 48,
    topY + 642
  );
  ctx.fillStyle = 'rgba(253, 247, 236, 0.56)';
  ctx.font = '400 12px "IBM Plex Mono", monospace';
  ctx.fillText(data.cover.passportNo || 'VOL. 2026 · NO. 01', rightX + 48, topY + 664);

  // Decorative barcode stripes on right
  const barWidths = [3, 1, 2, 1, 4, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2];
  let bx = rightX + halfW - 48 - barWidths.reduce((s, w) => s + w + 2, 0);
  ctx.fillStyle = 'rgba(253, 247, 236, 0.48)';
  barWidths.forEach((w) => {
    ctx.fillRect(bx, topY + 626, w, 34);
    bx += w + 2;
  });

  // Download trigger
  const link = document.createElement('a');
  const safeName = (data.cover.ownerName || 'recap').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `${safeName}-${data.cover.year}-notebook.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
