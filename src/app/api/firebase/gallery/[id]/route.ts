import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { deleteFirebaseGalleryPhoto } from '@/lib/firebase/media-content';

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
    return NextResponse.json({ ok: false, error: 'Missing gallery photo ID.' }, { status: 400 });
  }

  const deleted = await deleteFirebaseGalleryPhoto(id);
  if (!deleted) {
    return NextResponse.json({ ok: false, error: 'Gallery photo not found.' }, { status: 404 });
  }

  revalidatePath('/gallery');
  revalidatePath('/staff-portal/dashboard');

  return NextResponse.json({ ok: true });
}
