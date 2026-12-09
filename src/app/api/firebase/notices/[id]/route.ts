import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { deleteFirebaseNotice, updateFirebaseNotice } from '@/lib/firebase/notices';
import { FIREBASE_SECTION_IDS } from '@/lib/firebase/sections';

const updateSchema = z.object({
  isPinned: z.boolean().optional(),
  showInTicker: z.boolean().optional(),
  customNoticeType: z.string().trim().max(80).optional().nullable(),
  scheduledFor: z.string().trim().max(64).optional().nullable(),
  publishedAt: z.string().trim().max(64).optional(),
  title: z.string().trim().min(3).max(240).optional(),
  titleBn: z.string().trim().max(240).optional().nullable(),
  description: z.string().trim().max(8000).optional().nullable(),
  descriptionBn: z.string().trim().max(8000).optional().nullable(),
  section: z.enum(FIREBASE_SECTION_IDS).optional(),
});

function revalidateAllNoticePaths() {
  revalidatePath('/notices');
  revalidatePath('/tenders');
  revalidatePath('/portal');
  revalidatePath('/');
  revalidatePath('/', 'layout');
  revalidatePath('/staff-portal/notices');
  revalidatePath('/staff-portal/dashboard');
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured.' },
      { status: 500 }
    );
  }

  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Missing notice ID.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid update payload.' },
      { status: 400 }
    );
  }

  const updated = await updateFirebaseNotice(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ ok: false, error: 'Notice not found.' }, { status: 404 });
  }

  revalidateAllNoticePaths();
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured.' },
      { status: 500 }
    );
  }

  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Missing notice ID.' }, { status: 400 });
  }

  const deleted = await deleteFirebaseNotice(id);
  if (!deleted) {
    return NextResponse.json({ ok: false, error: 'Notice not found.' }, { status: 404 });
  }

  revalidateAllNoticePaths();
  return NextResponse.json({ ok: true });
}
