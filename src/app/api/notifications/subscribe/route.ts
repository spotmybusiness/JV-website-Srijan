import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  deletePushSubscription,
  savePushSubscription,
} from '@/lib/notifications/push-server';

const subscribeSchema = z.object({
  endpoint: z.string().url().max(2048),
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    p256dh: z.string().min(10).max(512),
    auth: z.string().min(6).max(512),
  }),
  browserFamily: z.string().trim().max(40).optional(),
  platform: z.string().trim().max(40).optional(),
  isStandalone: z.boolean().optional(),
  sourcePath: z.string().trim().max(120).optional(),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().url().max(2048),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid push subscription.' },
      { status: 400 }
    );
  }

  try {
    const saved = await savePushSubscription(parsed.data);
    return NextResponse.json({ ok: true, persisted: saved.persisted, id: saved.id });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to save push subscription.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = unsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid endpoint.' }, { status: 400 });
  }

  try {
    await deletePushSubscription(parsed.data.endpoint);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to remove push subscription.' },
      { status: 500 }
    );
  }
}
