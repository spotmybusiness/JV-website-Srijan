import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import {
  createFirebaseNotice,
  isNoticeReleasedNow,
  listFirebaseNotices,
} from '@/lib/firebase/notices';
import {
  FIREBASE_SECTION_IDS,
  getFirebaseSectionMeta,
  type FirebaseNoticeSectionId,
} from '@/lib/firebase/sections';
import { sendNoticePushBroadcast } from '@/lib/notifications/push-server';

const MAX_EXTERNAL_OR_DRIVE_PDF_BYTES = 150 * 1024 * 1024; // 150 MB (Google Drive / external)

const createNoticeSchema = z
  .object({
    section: z.enum(FIREBASE_SECTION_IDS),
    customNoticeType: z.string().trim().max(80).optional().nullable(),
    title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(240),
    titleBn: z.string().trim().max(240).optional().nullable(),
    description: z.string().trim().max(8000).optional().nullable(),
    descriptionBn: z.string().trim().max(8000).optional().nullable(),
    pdfUrl: z
      .string()
      .trim()
      .refine(
        (url) =>
          url.startsWith('/api/firebase/pdf/') ||
          url.startsWith('https://firebasestorage.googleapis.com/') ||
          url.startsWith('https://storage.googleapis.com/') ||
          url.startsWith('https://'),
        'PDF URL must be a valid uploaded PDF or HTTPS URL.'
      )
      .optional()
      .nullable(),
    storagePath: z
      .string()
      .regex(
        /^(google-drive:[a-zA-Z0-9_-]{8,120}|firestore-pdf:[0-9a-f-]{16,64}|firebase-notices\/[a-z0-9-]+\/\d{4}\/\d{2}\/[a-zA-Z0-9._-]+\.pdf)$/i
      )
      .optional()
      .nullable(),
    fileName: z.string().trim().max(200).optional().nullable(),
    fileSizeBytes: z
      .number()
      .int()
      .positive()
      .max(MAX_EXTERNAL_OR_DRIVE_PDF_BYTES)
      .optional()
      .nullable(),
    isPinned: z.boolean().optional().default(false),
    showInTicker: z.boolean().optional().default(true),
    referenceNo: z.string().trim().max(100).optional().nullable(),
    tenderDeadline: z.string().trim().max(64).optional().nullable(),
    publishedAt: z.string().trim().max(64).optional().nullable(),
    scheduledFor: z.string().trim().max(64).optional().nullable(),
  })
  .refine(
    (data) => Boolean(data.pdfUrl || (data.description && data.description.trim().length > 0)),
    {
      message: 'Please attach a PDF document or enter a notice description.',
    }
  )
  .refine(
    (data) =>
      data.section !== 'other' ||
      Boolean(data.customNoticeType && data.customNoticeType.trim().length >= 2),
    {
      message: 'Please specify a custom notice type when "Other Notice Type" is selected.',
    }
  );

export async function GET(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, notices: [] });
  }

  const { searchParams } = new URL(request.url);
  const sectionParam = searchParams.get('section');
  const includeScheduled = searchParams.get('includeScheduled') === '1';
  const section =
    sectionParam && FIREBASE_SECTION_IDS.includes(sectionParam as FirebaseNoticeSectionId)
      ? (sectionParam as FirebaseNoticeSectionId)
      : undefined;

  const notices = await listFirebaseNotices(section);
  if (includeScheduled && (await getVerifiedFirebaseSession())) {
    return NextResponse.json({ ok: true, notices });
  }
  return NextResponse.json({
    ok: true,
    notices: notices.filter((n) => isNoticeReleasedNow(n)),
  });
}

export async function POST(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured on this server.' },
      { status: 500 }
    );
  }

  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required. Please sign in as Headmaster or Admin.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = createNoticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid notice input.' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const notice = await createFirebaseNotice({
    section: payload.section,
    customNoticeType: payload.customNoticeType || null,
    title: payload.title,
    titleBn: payload.titleBn || null,
    description: payload.description || null,
    descriptionBn: payload.descriptionBn || null,
    pdfUrl: payload.pdfUrl || null,
    storagePath: payload.storagePath || null,
    fileName: payload.fileName || null,
    fileSizeBytes: payload.fileSizeBytes || null,
    isPinned: payload.isPinned,
    showInTicker: payload.showInTicker,
    referenceNo: payload.referenceNo || null,
    tenderDeadline: payload.tenderDeadline || null,
    publishedAt: payload.publishedAt || null,
    scheduledFor: payload.scheduledFor || null,
    authorUid: session.uid,
    authorEmail: session.email,
    authorName: session.name,
    authorRole: session.role,
  });

  revalidatePath('/notices');
  revalidatePath('/tenders');
  revalidatePath('/portal');
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/staff-portal/notices');
  revalidatePath('/staff-portal/dashboard');

  const sectionMeta = getFirebaseSectionMeta(notice.section);
  const noticePublicId = `fb-${notice.id}`;
  let notificationStats = { total: 0, sent: 0, removed: 0, failed: 0, configured: false };
  const isImmediateRelease = isNoticeReleasedNow(notice);
  if (isImmediateRelease) {
    try {
      notificationStats = await sendNoticePushBroadcast({
        id: noticePublicId,
        title: notice.title,
        titleBn: notice.titleBn,
        body: notice.description || notice.customNoticeType || sectionMeta?.label || null,
        category: sectionMeta?.defaultCategory ?? 'general',
        referenceNo: notice.referenceNo,
        url:
          notice.section === 'tender-notice'
            ? '/tenders'
            : `/notices?notice=${encodeURIComponent(noticePublicId)}`,
        publishedAt: notice.publishedAt,
      });
    } catch {
      // Never fail notice publishing due to Web Push errors
    }
  }

  return NextResponse.json({ ok: true, notice, notificationStats }, { status: 201 });
}
