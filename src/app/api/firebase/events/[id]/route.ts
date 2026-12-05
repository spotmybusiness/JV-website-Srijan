import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { deleteFirebaseEvent } from '@/lib/firebase/media-content';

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
    return NextResponse.json({ ok: false, error: 'Missing event ID.' }, { status: 400 });
  }

  const result = await deleteFirebaseEvent(id);
  if (!result.deleted) {
    return NextResponse.json({ ok: false, error: 'Event not found.' }, { status: 404 });
  }

  revalidatePath('/events');
  if (result.slug) {
    revalidatePath(`/events/${result.slug}`);
  }
  revalidatePath('/');
  revalidatePath('/staff-portal/dashboard');

  return NextResponse.json({ ok: true });
}
