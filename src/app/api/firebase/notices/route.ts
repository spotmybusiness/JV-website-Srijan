import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { createFirebaseNotice, listFirebaseNotices } from '@/lib/firebase/notices';
import { FIREBASE_SECTION_IDS, type FirebaseNoticeSectionId } from '@/lib/firebase/sections';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const createNoticeSchema = z
  .object({
    section: z.enum(FIREBASE_SECTION_IDS),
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
        /^(firestore-pdf:[0-9a-f-]{16,64}|firebase-notices\/[a-z0-9-]+\/\d{4}\/\d{2}\/[a-zA-Z0-9._-]+\.pdf)$/i
      )
      .optional()
      .nullable(),
    fileName: z.string().trim().max(200).optional().nullable(),
    fileSizeBytes: z.number().int().positive().max(MAX_PDF_BYTES).optional().nullable(),
    isPinned: z.boolean().optional().default(false),
    referenceNo: z.string().trim().max(100).optional().nullable(),
    tenderDeadline: z.string().trim().max(64).optional().nullable(),
  })
  .refine(
    (data) => Boolean(data.pdfUrl || (data.description && data.description.trim().length > 0)),
    {
      message: 'Please attach a PDF document or enter a notice description.',
    }
  );

export async function GET(request: Request) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, notices: [] });
  }

  const { searchParams } = new URL(request.url);
  const sectionParam = searchParams.get('section');
  const section =
    sectionParam && FIREBASE_SECTION_IDS.includes(sectionParam as FirebaseNoticeSectionId)
      ? (sectionParam as FirebaseNoticeSectionId)
      : undefined;

  const notices = await listFirebaseNotices(section);
  return NextResponse.json({ ok: true, notices });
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
    title: payload.title,
    titleBn: payload.titleBn || null,
    description: payload.description || null,
    descriptionBn: payload.descriptionBn || null,
    pdfUrl: payload.pdfUrl || null,
    storagePath: payload.storagePath || null,
    fileName: payload.fileName || null,
    fileSizeBytes: payload.fileSizeBytes || null,
    isPinned: payload.isPinned,
    referenceNo: payload.referenceNo || null,
    tenderDeadline: payload.tenderDeadline || null,
    authorUid: session.uid,
    authorEmail: session.email,
    authorName: session.name,
    authorRole: session.role,
  });

  revalidatePath('/notices');
  revalidatePath('/tenders');
  revalidatePath('/portal');
  revalidatePath('/');
  revalidatePath('/staff-portal/notices');
  revalidatePath('/staff-portal/dashboard');

  return NextResponse.json({ ok: true, notice }, { status: 201 });
}
