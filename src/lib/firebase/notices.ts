import 'server-only';

import { deleteServerGoogleDriveFile } from '@/lib/drive/server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import {
  getFirebaseSectionMeta,
  type FirebaseNoticeSectionId,
} from '@/lib/firebase/sections';
import type { Notice, Tender, TickerNoticeItem } from '@/types/database';

export const FIREBASE_NOTICES_COLLECTION = 'firebase_notices';

export interface FirebaseNoticeRecord {
  id: string;
  section: FirebaseNoticeSectionId;
  customNoticeType: string | null;
  title: string;
  titleBn: string | null;
  description: string | null;
  descriptionBn: string | null;
  pdfUrl: string | null;
  storagePath: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  isPinned: boolean;
  showInTicker: boolean;
  referenceNo: string | null;
  tenderDeadline: string | null;
  scheduledFor: string | null;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  authorRole: 'headmaster' | 'admin';
  publishedAt: string;
  updatedAt: string;
}

export interface CreateFirebaseNoticeInput {
  section: FirebaseNoticeSectionId;
  customNoticeType?: string | null;
  title: string;
  titleBn?: string | null;
  description?: string | null;
  descriptionBn?: string | null;
  pdfUrl?: string | null;
  storagePath?: string | null;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  isPinned?: boolean;
  showInTicker?: boolean;
  referenceNo?: string | null;
  tenderDeadline?: string | null;
  publishedAt?: string | null;
  scheduledFor?: string | null;
  authorUid: string;
  authorEmail: string;
  authorName: string;
  authorRole: 'headmaster' | 'admin';
}

export function isNoticeReleasedNow(
  record: Pick<FirebaseNoticeRecord, 'scheduledFor'>,
  nowMs = Date.now()
): boolean {
  if (!record.scheduledFor) return true;
  const scheduledMs = Date.parse(record.scheduledFor);
  if (Number.isNaN(scheduledMs)) return true;
  return scheduledMs <= nowMs;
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

function mapDocToNoticeRecord(
  id: string,
  data: Record<string, unknown>
): FirebaseNoticeRecord {
  return {
    id,
    section: (data.section ?? 'general-notice') as FirebaseNoticeSectionId,
    customNoticeType: data.customNoticeType ? String(data.customNoticeType) : null,
    title: String(data.title ?? ''),
    titleBn: data.titleBn ? String(data.titleBn) : null,
    description: data.description ? String(data.description) : null,
    descriptionBn: data.descriptionBn ? String(data.descriptionBn) : null,
    pdfUrl: data.pdfUrl ? String(data.pdfUrl) : null,
    storagePath: data.storagePath ? String(data.storagePath) : null,
    fileName: data.fileName ? String(data.fileName) : null,
    fileSizeBytes: typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : null,
    isPinned: Boolean(data.isPinned),
    showInTicker: Boolean(data.showInTicker),
    referenceNo: data.referenceNo ? String(data.referenceNo) : null,
    tenderDeadline: data.tenderDeadline ? String(data.tenderDeadline) : null,
    scheduledFor: data.scheduledFor ? toIsoString(data.scheduledFor) : null,
    authorUid: String(data.authorUid ?? ''),
    authorEmail: String(data.authorEmail ?? ''),
    authorName: String(data.authorName ?? 'School Administration'),
    authorRole: data.authorRole === 'headmaster' ? 'headmaster' : 'admin',
    publishedAt: toIsoString(data.publishedAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function listFirebaseNotices(
  section?: FirebaseNoticeSectionId,
  maxItems = 100
): Promise<FirebaseNoticeRecord[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const colRef = db.collection(FIREBASE_NOTICES_COLLECTION);
    const snap = section
      ? await colRef.where('section', '==', section).limit(maxItems).get()
      : await colRef.orderBy('publishedAt', 'desc').limit(maxItems).get();

    const items = snap.docs.map((doc) => mapDocToNoticeRecord(doc.id, doc.data()));

    items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    return items;
  } catch {
    return [];
  }
}

export async function createFirebaseNotice(
  input: CreateFirebaseNoticeInput
): Promise<FirebaseNoticeRecord> {
  const [{ Timestamp }, { getAdminDb }] = await Promise.all([
    import('firebase-admin/firestore'),
    import('@/lib/firebase/admin'),
  ]);
  const db = getAdminDb();
  const nowIso = new Date().toISOString();
  const effectivePublishedAt =
    input.scheduledFor && !Number.isNaN(Date.parse(input.scheduledFor))
      ? new Date(input.scheduledFor).toISOString()
      : input.publishedAt && !Number.isNaN(Date.parse(input.publishedAt))
        ? new Date(input.publishedAt).toISOString()
        : nowIso;

  const docPayload = {
    section: input.section,
    customNoticeType: input.customNoticeType || null,
    title: input.title,
    titleBn: input.titleBn || null,
    description: input.description || null,
    descriptionBn: input.descriptionBn || null,
    pdfUrl: input.pdfUrl || null,
    storagePath: input.storagePath || null,
    fileName: input.fileName || null,
    fileSizeBytes: input.fileSizeBytes || null,
    isPinned: Boolean(input.isPinned),
    showInTicker: Boolean(input.showInTicker),
    referenceNo: input.referenceNo || null,
    tenderDeadline: input.tenderDeadline || null,
    scheduledFor:
      input.scheduledFor && !Number.isNaN(Date.parse(input.scheduledFor))
        ? new Date(input.scheduledFor).toISOString()
        : null,
    authorUid: input.authorUid,
    authorEmail: input.authorEmail,
    authorName: input.authorName,
    authorRole: input.authorRole,
    publishedAt: effectivePublishedAt,
    updatedAt: nowIso,
    publishedAtTs: Timestamp.fromDate(new Date(effectivePublishedAt)),
  };

  const ref = await db.collection(FIREBASE_NOTICES_COLLECTION).add(docPayload);
  return mapDocToNoticeRecord(ref.id, docPayload);
}

export async function updateFirebaseNotice(
  id: string,
  updates: Partial<{
    isPinned: boolean;
    showInTicker: boolean;
    customNoticeType: string | null;
    scheduledFor: string | null;
    publishedAt: string;
    title: string;
    titleBn: string | null;
    description: string | null;
    descriptionBn: string | null;
    section: FirebaseNoticeSectionId;
  }>
): Promise<boolean> {
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_NOTICES_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return false;
  }

  await ref.update({
    ...updates,
    updatedAt: new Date().toISOString(),
  });
  return true;
}

export async function deleteFirebaseNotice(id: string): Promise<boolean> {
  const { getAdminDb, getAdminStorage } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(FIREBASE_NOTICES_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    return false;
  }

  const data = snap.data();
  const storagePath = typeof data?.storagePath === 'string' ? data.storagePath : null;

  await ref.delete();

  if (storagePath?.startsWith('google-drive:')) {
    const fileId = storagePath.slice('google-drive:'.length);
    if (fileId) {
      await deleteServerGoogleDriveFile(fileId);
    }
  } else if (storagePath?.startsWith('firestore-pdf:')) {
    const fileId = storagePath.slice('firestore-pdf:'.length);
    if (fileId) {
      try {
        const fileRef = db.collection('firebase_pdf_files').doc(fileId);
        const chunksSnap = await fileRef.collection('chunks').get();
        if (!chunksSnap.empty) {
          const batch = db.batch();
          chunksSnap.docs.forEach((doc) => batch.delete(doc.ref));
          await batch.commit();
        }
        await fileRef.delete();
      } catch {
        // Ignore cleanup errors so notice deletion still succeeds
      }
    }
  } else if (storagePath) {
    try {
      await getAdminStorage().bucket().file(storagePath).delete({ ignoreNotFound: true });
    } catch {
      // Ignore storage cleanup errors so DB deletion still succeeds
    }
  }

  return true;
}

export function mapFirebaseNoticesToPublicNotices(records: FirebaseNoticeRecord[]): Notice[] {
  return records
    .filter((item) => item.section !== 'tender-notice' && isNoticeReleasedNow(item))
    .map((item) => {
      const meta = getFirebaseSectionMeta(item.section);
      const displaySectionLabel =
        item.section === 'other' && item.customNoticeType
          ? item.customNoticeType
          : meta?.label ?? null;
      const sectionTag = displaySectionLabel ? `[${displaySectionLabel}] ` : '';
      return {
        id: `fb-${item.id}`,
        title_en: item.title,
        title_bn: item.titleBn,
        body_en: item.description ? `${sectionTag}${item.description}` : displaySectionLabel,
        body_bn: item.descriptionBn,
        category: meta?.defaultCategory ?? 'general',
        target_class_ids:
          meta && meta.mappedClassIds.length > 0 ? meta.mappedClassIds : null,
        attachment_path: item.pdfUrl,
        attachment_size_bytes: item.fileSizeBytes,
        is_pinned: item.isPinned,
        show_in_ticker: item.showInTicker,
        published_at: item.publishedAt,
        expires_at: null,
        created_by: null,
        updated_at: item.updatedAt,
        attachment_url: item.pdfUrl,
        reference_no: item.referenceNo ?? undefined,
      };
    });
}

export function mapFirebaseNoticesToTickerItems(
  records: FirebaseNoticeRecord[]
): TickerNoticeItem[] {
  return records
    .filter((item) => item.showInTicker && isNoticeReleasedNow(item))
    .map((item) => {
      const meta = getFirebaseSectionMeta(item.section);
      const noticePublicId = `fb-${item.id}`;
      const displaySectionLabel =
        item.section === 'other' && item.customNoticeType
          ? item.customNoticeType
          : meta?.label ?? null;
      return {
        id: noticePublicId,
        title_en: item.title,
        title_bn: item.titleBn,
        body_en: item.description,
        body_bn: item.descriptionBn,
        category: meta?.defaultCategory ?? 'general',
        section_label: displaySectionLabel,
        reference_no: item.referenceNo ?? null,
        href:
          item.section === 'tender-notice'
            ? '/tenders'
            : `/notices?notice=${encodeURIComponent(noticePublicId)}`,
        published_at: item.publishedAt,
      };
    });
}

export function mapFirebaseNoticesToPublicTenders(records: FirebaseNoticeRecord[]): Tender[] {
  return records
    .filter((item) => item.section === 'tender-notice' && isNoticeReleasedNow(item))
    .map((item) => {
      const deadline = item.tenderDeadline || item.publishedAt;
      const isOpen = new Date(deadline).getTime() > Date.now();
      return {
        id: `fb-${item.id}`,
        reference_no: item.referenceNo || `JV/TENDER/${item.id.slice(0, 6).toUpperCase()}`,
        title_en: item.title,
        title_bn: item.titleBn,
        submission_deadline: deadline,
        attachment_path: item.pdfUrl || '',
        status: isOpen ? 'open' : 'closed',
        created_by: null,
        created_at: item.publishedAt,
      };
    });
}
