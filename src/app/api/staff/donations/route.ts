import { NextResponse } from 'next/server';
import {
  getDonationQrConfig,
  listAllDonationConfirmations,
} from '@/lib/firebase/alumni-donations';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

export async function GET() {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, qrConfig: null, confirmations: [] });
  }

  const session = await getVerifiedFirebaseSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required. Please sign in as Headmaster or Admin.' },
      { status: 401 }
    );
  }

  const [qrConfig, confirmations] = await Promise.all([
    getDonationQrConfig(),
    listAllDonationConfirmations(),
  ]);

  return NextResponse.json({ ok: true, qrConfig, confirmations });
}
