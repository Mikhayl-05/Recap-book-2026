import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import {
  PUBLIC_NOTEBOOK_ID,
  OperationType,
  db,
  handleFirestoreError,
} from './firebase';
import { getLocalMedia, putLocalMedia } from './localMediaStore';
import {
  base64ToBlob,
  blobToBase64,
  splitBase64IntoChunks,
} from '../utils/mediaUtils';
import { PassportData, MediaCanvasElement } from '../types/passport';

const MAX_CLOUD_MEDIA_BYTES = 4.6 * 1024 * 1024;

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

/**
 * Strips ephemeral blob: / huge data: URLs from canvas media elements before
 * storing the compact notebook snapshot in Firestore. Real blobs live in
 * `public_media/{mediaId}/chunks` and `IndexedDB`.
 */
function prepareSnapshotPayload(data: PassportData): PassportData {
  const clone: PassportData = JSON.parse(JSON.stringify(data));
  if (clone.canvasPages) {
    Object.values(clone.canvasPages).forEach((page) => {
      if (!page || !Array.isArray(page.elements)) return;
      page.elements = page.elements.map((el) => {
        if (el.type === 'photo' || el.type === 'video') {
          const mediaEl = el as MediaCanvasElement;
          const next = { ...mediaEl };
          if (
            next.src &&
            (next.src.startsWith('blob:') || next.src.startsWith('data:'))
          ) {
            delete next.src;
          }
          return next;
        }
        return el;
      });
    });
  }
  return stripUndefinedDeep(clone);
}

export async function syncPrivateUserProfile(
  uid: string,
  email: string,
  displayName: string
): Promise<void> {
  const ref = doc(db, 'users', uid, 'private', 'profile');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        email: email.slice(0, 320),
        displayName: (displayName || 'Notebook Owner').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email: email.slice(0, 320),
        displayName: (displayName || 'Notebook Owner').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/private/profile`);
  }
}

export interface LoadedCloudNotebook {
  data: PassportData;
  isPublished: boolean;
  version: number;
  publishedAt?: Date | null;
  updatedAt?: Date | null;
}

export async function fetchPublicNotebook(): Promise<LoadedCloudNotebook | null> {
  const path = `public_notebooks/${PUBLIC_NOTEBOOK_ID}`;
  try {
    const snap = await getDoc(doc(db, 'public_notebooks', PUBLIC_NOTEBOOK_ID));
    if (!snap.exists()) return null;
    const raw = snap.data();
    if (!raw?.payload) return null;
    return {
      data: raw.payload as PassportData,
      isPublished: Boolean(raw.isPublished),
      version: Number(raw.version || 1),
      publishedAt: raw.publishedAt instanceof Timestamp ? raw.publishedAt.toDate() : null,
      updatedAt: raw.updatedAt instanceof Timestamp ? raw.updatedAt.toDate() : null,
    };
  } catch (err) {
    // Public read failure on missing/offline rules shouldn't crash showcase boot
    console.warn('Public notebook read skipped:', path, err);
    return null;
  }
}

export async function fetchDraftNotebook(uid: string): Promise<LoadedCloudNotebook | null> {
  const path = `draft_notebooks/${PUBLIC_NOTEBOOK_ID}`;
  try {
    const snap = await getDoc(doc(db, 'draft_notebooks', PUBLIC_NOTEBOOK_ID));
    if (!snap.exists()) return null;
    const raw = snap.data();
    if (!raw?.payload || raw.ownerUid !== uid) return null;
    return {
      data: raw.payload as PassportData,
      isPublished: Boolean(raw.isPublished),
      version: Number(raw.version || 1),
      updatedAt: raw.updatedAt instanceof Timestamp ? raw.updatedAt.toDate() : null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveDraftNotebook(
  uid: string,
  data: PassportData,
  version = 1
): Promise<void> {
  const path = `draft_notebooks/${PUBLIC_NOTEBOOK_ID}`;
  const ref = doc(db, 'draft_notebooks', PUBLIC_NOTEBOOK_ID);
  const payload = prepareSnapshotPayload(data);
  const title = (data.cover.title || '2026 Recap').slice(0, 120);
  const year = (data.cover.year || '2026').slice(0, 16);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        title,
        year,
        isPublished: false,
        version: Math.max(1, version),
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title,
        year,
        version: Math.max(1, version),
        payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function uploadMediaToCloud(
  uid: string,
  mediaId: string,
  pageKey: string,
  kind: 'photo' | 'video',
  blob: Blob,
  isPublished: boolean
): Promise<boolean> {
  if (blob.size > MAX_CLOUD_MEDIA_BYTES) {
    return false;
  }
  const metaPath = `public_media/${mediaId}`;
  const metaRef = doc(db, 'public_media', mediaId);

  try {
    const existing = await getDoc(metaRef);
    if (existing.exists()) {
      if (isPublished && !existing.data()?.isPublished) {
        await updateDoc(metaRef, { isPublished: true });
        const chunkSnap = await getDocs(
          query(collection(db, 'public_media', mediaId, 'chunks'))
        );
        if (!chunkSnap.empty) {
          const batch = writeBatch(db);
          chunkSnap.docs.forEach((d) => {
            batch.update(d.ref, { isPublished: true });
          });
          await batch.commit();
        }
      }
      return true;
    }

    const base64 = await blobToBase64(blob);
    const chunks = splitBase64IntoChunks(base64);
    if (chunks.length > 20) {
      return false;
    }

    await setDoc(metaRef, {
      ownerUid: uid,
      pageKey: pageKey.slice(0, 120),
      kind,
      mimeType: blob.type || (kind === 'photo' ? 'image/webp' : 'video/mp4'),
      chunkCount: chunks.length,
      byteSize: blob.size,
      isPublished,
      createdAt: serverTimestamp(),
    });

    // Write chunks in compact batches
    const batch = writeBatch(db);
    chunks.forEach((chunkData, idx) => {
      const chunkRef = doc(
        db,
        'public_media',
        mediaId,
        'chunks',
        `c_${String(idx).padStart(3, '0')}`
      );
      batch.set(chunkRef, {
        ownerUid: uid,
        index: idx,
        isPublished,
        data: chunkData,
      });
    });
    await batch.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, metaPath);
  }
}

export async function fetchPublicMediaBlob(
  mediaId: string,
  allowUnpublishedOwner = false
): Promise<{ blob: Blob; mimeType: string } | null> {
  // 1. Check fast local IndexedDB cache first (0 Firestore reads on repeat views!)
  const cached = await getLocalMedia(mediaId);
  if (cached?.blob) {
    return { blob: cached.blob, mimeType: cached.mimeType };
  }

  // 2. Fetch metadata + ordered chunks from Firestore
  try {
    const metaSnap = await getDoc(doc(db, 'public_media', mediaId));
    if (!metaSnap.exists()) return null;
    const meta = metaSnap.data();
    const mimeType = String(meta.mimeType || 'image/webp');
    const kind = meta.kind === 'video' ? 'video' : 'photo';

    const chunksRef = collection(db, 'public_media', mediaId, 'chunks');
    const q = allowUnpublishedOwner
      ? query(chunksRef, orderBy('index', 'asc'))
      : query(chunksRef, where('isPublished', '==', true), orderBy('index', 'asc'));

    const chunksSnap = await getDocs(q);
    if (chunksSnap.empty) return null;

    const joined = chunksSnap.docs
      .sort((a, b) => Number(a.data().index) - Number(b.data().index))
      .map((d) => String(d.data().data || ''))
      .join('');

    const blob = base64ToBlob(joined, mimeType);

    // Cache locally for instant reuse
    void putLocalMedia({
      id: mediaId,
      blob,
      mimeType,
      kind,
      pageKey: String(meta.pageKey || 'unknown'),
      updatedAt: Date.now(),
    });

    return { blob, mimeType };
  } catch (err) {
    console.warn('Could not load published media:', mediaId, err);
    return null;
  }
}

/**
 * Publishes the current notebook snapshot + all referenced local photo/video stickers
 * to `public_notebooks/recap-2026` so every visitor worldwide sees the live recap!
 */
export async function publishNotebook(
  uid: string,
  data: PassportData,
  nextVersion: number,
  onProgress?: (msg: string) => void
): Promise<{ skippedLargeMedia: number }> {
  let skippedLargeMedia = 0;
  const clone: PassportData = JSON.parse(JSON.stringify(data));
  const pages = clone.canvasPages || {};

  // Gather all referenced media items
  const mediaRefs: { pageKey: string; el: MediaCanvasElement }[] = [];
  for (const [pageKey, page] of Object.entries(pages)) {
    for (const el of page.elements || []) {
      if ((el.type === 'photo' || el.type === 'video') && el.mediaId) {
        mediaRefs.push({ pageKey, el: el as MediaCanvasElement });
      }
    }
  }

  for (let i = 0; i < mediaRefs.length; i++) {
    const { pageKey, el } = mediaRefs[i];
    if (onProgress) {
      onProgress(`Uploading media ${i + 1}/${mediaRefs.length}…`);
    }
    const local = await getLocalMedia(el.mediaId);
    if (local?.blob) {
      const ok = await uploadMediaToCloud(
        uid,
        el.mediaId,
        pageKey,
        el.type,
        local.blob,
        true
      );
      if (ok) {
        el.isCloudSynced = true;
      } else {
        skippedLargeMedia += 1;
      }
    } else {
      // Ensure already-uploaded media doc is flagged published
      try {
        const metaRef = doc(db, 'public_media', el.mediaId);
        const snap = await getDoc(metaRef);
        if (snap.exists() && !snap.data()?.isPublished) {
          await updateDoc(metaRef, { isPublished: true });
          const cSnap = await getDocs(
            query(collection(db, 'public_media', el.mediaId, 'chunks'))
          );
          if (!cSnap.empty) {
            const batch = writeBatch(db);
            cSnap.docs.forEach((d) => batch.update(d.ref, { isPublished: true }));
            await batch.commit();
          }
        }
      } catch {
        // Ignore missing metadata cleanly
      }
    }
  }

  if (onProgress) onProgress('Publishing live snapshot…');

  const path = `public_notebooks/${PUBLIC_NOTEBOOK_ID}`;
  const ref = doc(db, 'public_notebooks', PUBLIC_NOTEBOOK_ID);
  const payload = prepareSnapshotPayload(clone);
  const title = (clone.cover.title || '2026 Recap').slice(0, 120);
  const year = (clone.cover.year || '2026').slice(0, 16);

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerUid: uid,
        title,
        year,
        isPublished: true,
        version: Math.max(1, nextVersion),
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        publishedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title,
        year,
        isPublished: true,
        version: Math.max(1, nextVersion),
        payload,
        updatedAt: serverTimestamp(),
        publishedAt: serverTimestamp(),
      });
    }
    // Keep owner draft in sync too
    await saveDraftNotebook(uid, clone, nextVersion);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  return { skippedLargeMedia };
}
