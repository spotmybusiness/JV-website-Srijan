import { NextResponse } from 'next/server';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import {
  isServerGoogleDriveConfigured,
  mintServerGoogleDriveAccessToken,
} from '@/lib/drive/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required. Please sign in as Headmaster or Admin.' },
      { status: 401 }
    );
  }

  if (!isServerGoogleDriveConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        serverConfigured: false,
        accessToken: null,
        rootFolderId: null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const token = await mintServerGoogleDriveAccessToken();
    return NextResponse.json(
      {
        ok: true,
        serverConfigured: true,
        accessToken: token.accessToken ?? null,
        expiresInSec: token.expiresInSec ?? 3500,
        rootFolderId: token.rootFolderId ?? null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        serverConfigured: true,
        error: err instanceof Error ? err.message : 'Unable to refresh server Google Drive token.',
      },
      { status: 500 }
    );
  }
}
