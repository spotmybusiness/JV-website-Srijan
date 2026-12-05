import { NextResponse } from 'next/server';
import { getPublicVapidKey } from '@/lib/notifications/push-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const vapidPublicKey = await getPublicVapidKey();

  return NextResponse.json(
    {
      ok: true,
      webPushReady: Boolean(vapidPublicKey),
      vapidPublicKey,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
