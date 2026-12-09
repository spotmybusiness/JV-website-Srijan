import { NextResponse } from 'next/server';
import { listAllAlumniApplications } from '@/lib/firebase/alumni-donations';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export async function GET() {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, requests: [] });
  }

  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required. Please sign in as Headmaster or Admin.' },
      { status: 401 }
    );
  }

  const requests = await listAllAlumniApplications();
  return NextResponse.json({ ok: true, requests });
}
