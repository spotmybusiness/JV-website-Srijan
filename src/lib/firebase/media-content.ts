import 'server-only';

import { deleteServerGoogleDriveFile } from '@/lib/drive/server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import {
  getGalleryCategoryLabel,
  type GalleryPhotoItem,
  type GallerySectionId,
} from '@/lib/gallery/types';
import type { EventAudience, EventCategory, EventItem } from '@/types/database';

export const FIREBASE_EVENTS_COLLECTION = 'firebase_events';
export const FIREBASE_GALLERY_COLLECTION = 'firebase_gallery';
export const FIREBASE_MEDIA_FILES_COLLECTION = 'firebase_media_files';
export const SPARK_FIRESTORE_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GiB free Spark tier

export interface FirebaseEventImageAsset {
  imageUrl: string;
  storagePath: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
}

export interface FirebaseEventRecord {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string | null;
  summaryEn: string;
  summaryBn: string | null;
  descriptionEn: string;
  descriptionBn: string | null;
  category: EventCategory;
  audience: EventAudience;
  startsAt: string;
  location: string | null;
  sourceLabel: string | null;
  coverImageUrl: string;
  galleryImages: FirebaseEventImageAsset[];
  isFeatured: boolean;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  authorRole: 'headmaster' | 'admin';
  publishedAt: string;
  updatedAt: string;
}

export interface CreateFirebaseEventInput {
  titleEn: string;
  titleBn?: string | null;
  summaryEn?: string | null;
  summaryBn?: string | null;
  descriptionEn: string;
  descriptionBn?: string | null;
  category: EventCategory;
  audience?: EventAudience;
  startsAt: string;
  location?: string | null;
  sourceLabel?: string | null;
  coverImageUrl: string;
  galleryImages: FirebaseEventImageAsset[];
  isFeatured?: boolean;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  authorRole: 'headmaster' | 'admin';
}

export interface FirebaseGalleryRecord {
  id: string;
  title: string;
  titleBn: string | null;
  description: string | null;
  category: GallerySectionId;
  imageUrl: string;
  storagePath: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  linkedEventId: string | null;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  authorRole: 'headmaster' | 'admin';
  publishedAt: string;
  updatedAt: string;
}

export interface CreateFirebaseGalleryInput {
  title: string;
  titleBn?: string | null;
  description?: string | null;
  category: GallerySectionId;
  imageUrl: string;
  storagePath?: string | null;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  linkedEventId?: string | null;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  authorRole: 'headmaster' | 'admin';
}

export interface SparkMediaStats {
  pdfBytes: number;
  pdfCount: number;
  mediaBytes: number;
  mediaCount: number;
  totalBytes: number;
  quotaBytes: number;
}

function toIsoString(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'campus-event'}-${suffix}`;
}

function deriveSummary(text: string, maxLength = 175): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, maxLength - 1).trimEnd()}…`;
}

function normalizeImageAssets(raw: unknown, fallbackCover: string): FirebaseEventImageAsset[] {
  if (!Array.isArray(raw)) {
    return fallbackCover
      ? [{ imageUrl: fallbackCover, storagePath: null, fileName: null, fileSizeBytes: null }]
      : [];
  }

  return raw
    .map((entry): FirebaseEventImageAsset | null => {
      if (!entry || typeof entry !== 'object') return null;
      const obj = entry as Record<string, unknown>;
      const imageUrl = typeof obj.imageUrl === 'string' ? obj.imageUrl.trim() : '';
      if (!imageUrl) return null;
      return {
        imageUrl,
        storagePath: typeof obj.storagePath === 'string' ? obj.storagePath : null,
        fileName: typeof obj.fileName === 'string' ? obj.fileName : null,
        fileSizeBytes: typeof obj.fileSizeBytes === 'number' ? obj.fileSizeBytes : null,
      };
    })
    .filter((item): item is FirebaseEventImageAsset => item !== null);
}

function mapDocToEventRecord(id: string, data: Record<string, unknown>): FirebaseEventRecord {
  const coverImageUrl = String(data.coverImageUrl ?? '');
  const descriptionEn = String(data.descriptionEn ?? '');
  const summaryEn = data.summaryEn
    ? String(data.summaryEn)
    : deriveSummary(descriptionEn);

  return {
    id,
    slug: String(data.slug ?? id),
    titleEn: String(data.titleEn ?? ''),
    titleBn: data.titleBn ? String(data.titleBn) : null,
    summaryEn,
    summaryBn: data.summaryBn ? String(data.summaryBn) : null,
    descriptionEn,
    descriptionBn: data.descriptionBn ? String(data.descriptionBn) : null,
    category: (data.category ?? 'cultural') as EventCategory,
    audience: (data.audience ?? 'all') as EventAudience,
    startsAt: toIsoString(data.startsAt),
    location: data.location ? String(data.location) : null,
    sourceLabel: data.sourceLabel ? String(data.sourceLabel) : null,
    coverImageUrl,
    galleryImages: normalizeImageAssets(data.galleryImages, coverImageUrl),
    isFeatured: Boolean(data.isFeatured ?? true),
    authorUid: String(data.authorUid ?? ''),
    authorEmail: String(data.authorEmail ?? ''),
    authorName: String(data.authorName ?? 'School Administration'),
    authorRole: data.authorRole === 'headmaster' ? 'headmaster' : 'admin',
    publishedAt: toIsoString(data.publishedAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function mapDocToGalleryRecord(id: string, data: Record<string, unknown>): FirebaseGalleryRecord {
  const rawCat = String(data.category ?? 'campus_events');
  const category: GallerySectionId =
    rawCat === 'classrooms' ||
    rawCat === 'murals' ||
    rawCat === 'auditorium' ||
    rawCat === 'campus_events'
      ? rawCat
      : 'campus_events';

  return {
    id,
    title: String(data.title ?? ''),
    titleBn: data.titleBn ? String(data.titleBn) : null,
    description: data.description ? String(data.description) : null,
    category,
    imageUrl: String(data.imageUrl ?? ''),
    storagePath: data.storagePath ? String(data.storagePath) : null,
    fileName: data.fileName ? String(data.fileName) : null,
    fileSizeBytes: typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : null,
    linkedEventId: data.linkedEventId ? String(data.linkedEventId) : null,
    authorUid: String(data.authorUid ?? ''),
    authorEmail: String(data.authorEmail ?? ''),
    authorName: String(data.authorName ?? 'School Administration'),
    authorRole: data.authorRole === 'headmaster' ? 'headmaster' : 'admin',
    publishedAt: toIsoString(data.publishedAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function listFirebaseEvents(maxItems = 100): Promise<FirebaseEventRecord[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const snap = await db
      .collection(FIREBASE_EVENTS_COLLECTION)
      .orderBy('startsAt', 'desc')
      .limit(maxItems)
      .get();

    return snap.docs.map((doc) => mapDocToEventRecord(doc.id, doc.data()));
  } catch {
    return [];
  }
}

export async function getFirebaseEventBySlug(slug: string): Promise<FirebaseEventRecord | null> {
  if (!isFirebaseAdminConfigured() || !slug) {
    return null;
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const snap = await db
      .collection(FIREBASE_EVENTS_COLLECTION)
      .where('slug', '==', slug)
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    return mapDocToEventRecord(doc.id, doc.data());
  } catch {
    return null;
  }
}

export async function createFirebaseEvent(
  input: CreateFirebaseEventInput
): Promise<FirebaseEventRecord> {
  const [{ Timestamp }, { getAdminDb }] = await Promise.all([
    import('firebase-admin/firestore'),
    import('@/lib/firebase/admin'),
  ]);
  const db = getAdminDb();
  const nowIso = new Date().toISOString();
  const slug = slugifyTitle(input.titleEn);
  const summaryEn = input.summaryEn?.trim() || deriveSummary(input.descriptionEn);
  const summaryBn =
    input.summaryBn?.trim() ||
    (input.descriptionBn ? deriveSummary(input.descriptionBn) : null);

  const docPayload = {
    slug,
    titleEn: input.titleEn.trim(),
    titleBn: input.titleBn?.trim() || null,
    summaryEn,
    summaryBn,
    descriptionEn: input.descriptionEn.trim(),
    descriptionBn: input.descriptionBn?.trim() || null,
    category: input.category,
    audience: input.audience ?? 'all',
    startsAt: input.startsAt,
    location: input.location?.trim() || 'Jadavpur Vidyapith Main Campus',
    sourceLabel:
      input.sourceLabel?.trim() ||
      (input.authorRole === 'headmaster' ? 'Headmaster Desk' : 'School Administration'),
    coverImageUrl: input.coverImageUrl,
    galleryImages: input.galleryImages,
    isFeatured: input.isFeatured ?? true,
    authorUid: input.authorUid,
    authorEmail: input.authorEmail,
    authorName: input.authorName,
    authorRole: input.authorRole,
    publishedAt: nowIso,
    updatedAt: nowIso,
    publishedAtTs: Timestamp.now(),
  };

  const ref = await db.collection(FIREBASE_EVENTS_COLLECTION).add(docPayload);
  return mapDocToEventRecord(ref.id, docPayload);
}

async function isMediaStoragePathStillReferenced(
  db: FirebaseFirestore.Firestore,
  storagePath: string
): Promise<boolean> {
  const galleryRefSnap = await db
    .collection(FIREBASE_GALLERY_COLLECTION)
    .where('storagePath', '==', storagePath)
    .limit(1)
    .get();
  if (!galleryRefSnap.empty) return true;

  const eventsSnap = await db.collection(FIREBASE_EVENTS_COLLECTION).limit(200).get();
  for (const doc of eventsSnap.docs) {
    const assets = doc.data().galleryImages;
    if (
      Array.isArray(assets) &&
      assets.some(
        (asset) =>
          asset &&
          typeof asset === 'object' &&
          (asset as { storagePath?: string }).storagePath === storagePath
      )
    ) {
      return true;
    }
  }
  return false;
}

async function deleteUnusedFirestoreMedia(
  db: FirebaseFirestore.Firestore,
  storagePath: string | null | undefined
): Promise<void> {
  if (!storagePath) return;

  if (storagePath.startsWith('google-drive:')) {
    try {
      const stillUsed = await isMediaStoragePathStillReferenced(db, storagePath);
      if (stillUsed) return;
      const fileId = storagePath.slice('google-drive:'.length);
      if (fileId) {
        await deleteServerGoogleDriveFile(fileId);
      }
    } catch {
      // Non-fatal Drive cleanup
    }
    return;
  }

  if (!storagePath.startsWith('firestore-media:')) return;
  const mediaId = storagePath.slice('firestore-media:'.length);
  if (!mediaId) return;

  try {
    const stillUsed = await isMediaStoragePathStillReferenced(db, storagePath);
    if (stillUsed) return;

    const fileRef = db.collection(FIREBASE_MEDIA_FILES_COLLECTION).doc(mediaId);
    const chunksSnap = await fileRef.collection('chunks').get();
    if (!chunksSnap.empty) {
      const batch = db.batch();
      chunksSnap.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    }
    await fileRef.delete();
  } catch {
    // Do not block content deletion if media cleanup encounters an issue
  }
}

export async function deleteFirebaseEvent(
  id: string
): Promise<{ deleted: boolean; slug?: string }> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_EVENTS_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return { deleted: false };
  }

  const data = snap.data() ?? {};
  const slug = typeof data.slug === 'string' ? data.slug : undefined;
  const assets = normalizeImageAssets(data.galleryImages, '');
  const storagePaths = Array.from(
    new Set(assets.map((a) => a.storagePath).filter((p): p is string => Boolean(p)))
  );

  await ref.delete();

  for (const path of storagePaths) {
    await deleteUnusedFirestoreMedia(db, path);
  }

  return { deleted: true, slug };
}

export async function listFirebaseGalleryPhotos(maxItems = 200): Promise<FirebaseGalleryRecord[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const snap = await db
      .collection(FIREBASE_GALLERY_COLLECTION)
      .orderBy('publishedAt', 'desc')
      .limit(maxItems)
      .get();

    return snap.docs.map((doc) => mapDocToGalleryRecord(doc.id, doc.data()));
  } catch {
    return [];
  }
}

export async function createFirebaseGalleryPhoto(
  input: CreateFirebaseGalleryInput
): Promise<FirebaseGalleryRecord> {
  const [{ Timestamp }, { getAdminDb }] = await Promise.all([
    import('firebase-admin/firestore'),
    import('@/lib/firebase/admin'),
  ]);
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  const docPayload = {
    title: input.title.trim(),
    titleBn: input.titleBn?.trim() || null,
    description: input.description?.trim() || null,
    category: input.category,
    imageUrl: input.imageUrl,
    storagePath: input.storagePath ?? null,
    fileName: input.fileName ?? null,
    fileSizeBytes: input.fileSizeBytes ?? null,
    linkedEventId: input.linkedEventId ?? null,
    authorUid: input.authorUid,
    authorEmail: input.authorEmail,
    authorName: input.authorName,
    authorRole: input.authorRole,
    publishedAt: nowIso,
    updatedAt: nowIso,
    publishedAtTs: Timestamp.now(),
  };

  const ref = await db.collection(FIREBASE_GALLERY_COLLECTION).add(docPayload);
  return mapDocToGalleryRecord(ref.id, docPayload);
}

export async function deleteFirebaseGalleryPhoto(id: string): Promise<boolean> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_GALLERY_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return false;
  }

  const storagePath =
    typeof snap.data()?.storagePath === 'string' ? snap.data()?.storagePath : null;

  await ref.delete();
  await deleteUnusedFirestoreMedia(db, storagePath);

  return true;
}

export async function getSparkMediaStats(): Promise<SparkMediaStats> {
  const emptyStats: SparkMediaStats = {
    pdfBytes: 0,
    pdfCount: 0,
    mediaBytes: 0,
    mediaCount: 0,
    totalBytes: 0,
    quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
  };

  if (!isFirebaseAdminConfigured()) {
    return emptyStats;
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const [pdfSnap, mediaSnap] = await Promise.all([
      db.collection('firebase_pdf_files').select('fileSizeBytes').get(),
      db.collection(FIREBASE_MEDIA_FILES_COLLECTION).select('fileSizeBytes').get(),
    ]);

    let pdfBytes = 0;
    for (const doc of pdfSnap.docs) {
      const size = doc.data().fileSizeBytes;
      if (typeof size === 'number' && size > 0) pdfBytes += size;
    }

    let mediaBytes = 0;
    for (const doc of mediaSnap.docs) {
      const size = doc.data().fileSizeBytes;
      if (typeof size === 'number' && size > 0) mediaBytes += size;
    }

    return {
      pdfBytes,
      pdfCount: pdfSnap.size,
      mediaBytes,
      mediaCount: mediaSnap.size,
      totalBytes: pdfBytes + mediaBytes,
      quotaBytes: SPARK_FIRESTORE_QUOTA_BYTES,
    };
  } catch {
    return emptyStats;
  }
}

export function mapFirebaseEventsToPublicEvents(records: FirebaseEventRecord[]): EventItem[] {
  return records.map((item) => ({
    id: `fb-event-${item.id}`,
    slug: item.slug,
    title_en: item.titleEn,
    title_bn: item.titleBn,
    summary_en: item.summaryEn,
    summary_bn: item.summaryBn,
    description_en: item.descriptionEn,
    description_bn: item.descriptionBn,
    category: item.category,
    audience: item.audience,
    starts_at: item.startsAt,
    ends_at: null,
    location: item.location,
    cover_image_path: item.coverImageUrl,
    is_featured: item.isFeatured,
    created_by: null,
    created_at: item.publishedAt,
    source_label: item.sourceLabel ?? undefined,
    gallery_images: item.galleryImages.map((img) => img.imageUrl),
  }));
}

export function mapFirebaseGalleryToPublicPhotos(
  records: FirebaseGalleryRecord[]
): GalleryPhotoItem[] {
  return records.map((item) => ({
    id: `fb-photo-${item.id}`,
    src: item.imageUrl,
    title: item.title,
    titleBn: item.titleBn,
    description: item.description,
    category: item.category,
    categoryLabel: getGalleryCategoryLabel(item.category),
  }));
}
