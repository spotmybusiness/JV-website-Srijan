import 'server-only';

import { createHash } from 'node:crypto';
import {
  generateVAPIDKeys,
  sendNotification,
  type PushSubscription,
} from 'web-push';
import { cleanEnvValue, isFirebaseAdminConfigured } from '@/lib/firebase/config';

const VAPID_COLLECTION = 'firebase_push_config';
const VAPID_DOC_ID = 'vapid';
export const PUSH_SUBSCRIPTIONS_COLLECTION = 'firebase_push_subscriptions';

export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export interface StoredPushSubscriptionInput {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  browserFamily?: string;
  platform?: string;
  isStandalone?: boolean;
  sourcePath?: string;
}

export interface NoticePushBroadcastInput {
  id: string;
  title: string;
  titleBn?: string | null;
  body?: string | null;
  category?: string | null;
  referenceNo?: string | null;
  url?: string;
  publishedAt?: string;
}

export interface NoticePushBroadcastResult {
  total: number;
  sent: number;
  removed: number;
  failed: number;
  configured: boolean;
}

let cachedVapidKeys: VapidKeyPair | null = null;

function getVapidSubject(): string {
  return (
    cleanEnvValue(process.env.VAPID_SUBJECT) ||
    'mailto:notices@jadavpurvidyapith.ac.in'
  );
}

function normalizeUrlBase64(key: string): string {
  return cleanEnvValue(key).replace(/=+$/g, '');
}

export function hashEndpoint(endpoint: string): string {
  return createHash('sha256').update(endpoint).digest('hex').slice(0, 48);
}

export async function getOrCreateVapidKeys(): Promise<VapidKeyPair | null> {
  if (cachedVapidKeys) {
    return cachedVapidKeys;
  }

  const envPublic = normalizeUrlBase64(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? process.env.VAPID_PUBLIC_KEY ?? ''
  );
  const envPrivate = normalizeUrlBase64(process.env.VAPID_PRIVATE_KEY ?? '');

  if (envPublic && envPrivate) {
    cachedVapidKeys = {
      publicKey: envPublic,
      privateKey: envPrivate,
      subject: getVapidSubject(),
    };
    return cachedVapidKeys;
  }

  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    const { getAdminDb } = await import('@/lib/firebase/admin');
    const db = getAdminDb();
    const docRef = db.collection(VAPID_COLLECTION).doc(VAPID_DOC_ID);

    const existingSnap = await docRef.get();
    if (existingSnap.exists) {
      const data = existingSnap.data();
      const publicKey = normalizeUrlBase64(String(data?.publicKey ?? ''));
      const privateKey = normalizeUrlBase64(String(data?.privateKey ?? ''));
      if (publicKey && privateKey) {
        cachedVapidKeys = {
          publicKey,
          privateKey,
          subject: String(data?.subject || getVapidSubject()),
        };
        return cachedVapidKeys;
      }
    }

    const keys = await db.runTransaction(async (tx) => {
      const snap = await tx.get(docRef);
      if (snap.exists) {
        const data = snap.data();
        const publicKey = normalizeUrlBase64(String(data?.publicKey ?? ''));
        const privateKey = normalizeUrlBase64(String(data?.privateKey ?? ''));
        if (publicKey && privateKey) {
          return {
            publicKey,
            privateKey,
            subject: String(data?.subject || getVapidSubject()),
          };
        }
      }

      const generated = generateVAPIDKeys();
      const record: VapidKeyPair = {
        publicKey: normalizeUrlBase64(generated.publicKey),
        privateKey: normalizeUrlBase64(generated.privateKey),
        subject: getVapidSubject(),
      };

      tx.set(docRef, {
        ...record,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return record;
    });

    cachedVapidKeys = keys;
    return cachedVapidKeys;
  } catch {
    return null;
  }
}

export async function getPublicVapidKey(): Promise<string | null> {
  const keys = await getOrCreateVapidKeys();
  return keys?.publicKey ?? null;
}

export async function savePushSubscription(
  input: StoredPushSubscriptionInput
): Promise<{ persisted: boolean; id: string }> {
  const id = hashEndpoint(input.endpoint);
  if (!isFirebaseAdminConfigured()) {
    return { persisted: false, id };
  }

  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const ref = db.collection(PUSH_SUBSCRIPTIONS_COLLECTION).doc(id);
  const existingSnap = await ref.get();
  const nowIso = new Date().toISOString();

  await ref.set(
    {
      endpoint: input.endpoint,
      expirationTime: input.expirationTime ?? null,
      keys: {
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
      },
      browserFamily: input.browserFamily ?? 'unknown',
      platform: input.platform ?? 'unknown',
      isStandalone: Boolean(input.isStandalone),
      sourcePath: input.sourcePath ?? '/notices',
      updatedAt: nowIso,
      createdAt: existingSnap.exists ? existingSnap.data()?.createdAt ?? nowIso : nowIso,
    },
    { merge: true }
  );

  return { persisted: true, id };
}

export async function deletePushSubscription(endpoint: string): Promise<boolean> {
  if (!isFirebaseAdminConfigured()) {
    return false;
  }

  const id = hashEndpoint(endpoint);
  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  await db.collection(PUSH_SUBSCRIPTIONS_COLLECTION).doc(id).delete();
  return true;
}

export async function sendNoticePushBroadcast(
  notice: NoticePushBroadcastInput
): Promise<NoticePushBroadcastResult> {
  if (!isFirebaseAdminConfigured()) {
    return { total: 0, sent: 0, removed: 0, failed: 0, configured: false };
  }

  const vapid = await getOrCreateVapidKeys();
  if (!vapid) {
    return { total: 0, sent: 0, removed: 0, failed: 0, configured: false };
  }

  const { getAdminDb } = await import('@/lib/firebase/admin');
  const db = getAdminDb();
  const snap = await db.collection(PUSH_SUBSCRIPTIONS_COLLECTION).limit(2000).get();

  if (snap.empty) {
    return { total: 0, sent: 0, removed: 0, failed: 0, configured: true };
  }

  const trimmedBody = (notice.body ?? '').trim();
  const bodyPreview =
    trimmedBody.length > 160 ? `${trimmedBody.slice(0, 157)}...` : trimmedBody;
  const fallbackBody = notice.referenceNo
    ? `Ref: ${notice.referenceNo} • Tap to read full notice.`
    : 'New official circular published on the Jadavpur Vidyapith Notice Board.';

  const payload = JSON.stringify({
    type: 'new-notice',
    id: notice.id,
    title: notice.title,
    titleBn: notice.titleBn ?? null,
    body: bodyPreview || fallbackBody,
    category: notice.category ?? 'general',
    referenceNo: notice.referenceNo ?? null,
    url: notice.url || `/notices?notice=${encodeURIComponent(notice.id)}`,
    publishedAt: notice.publishedAt || new Date().toISOString(),
    icon: '/pwa/notices-icon-192.png?v=2',
    badge: '/pwa/notices-badge-96.png?v=2',
  });

  const staleDocIds: string[] = [];
  let sent = 0;
  let failed = 0;

  const docs = snap.docs;
  const BATCH_SIZE = 25;

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map(async (doc) => {
        const data = doc.data();
        const endpoint = typeof data.endpoint === 'string' ? data.endpoint : '';
        const p256dh = typeof data.keys?.p256dh === 'string' ? data.keys.p256dh : '';
        const auth = typeof data.keys?.auth === 'string' ? data.keys.auth : '';

        if (!endpoint || !p256dh || !auth) {
          staleDocIds.push(doc.id);
          throw new Error('Malformed subscription');
        }

        const subscription: PushSubscription = {
          endpoint,
          expirationTime:
            typeof data.expirationTime === 'number' ? data.expirationTime : null,
          keys: { p256dh, auth },
        };

        try {
          await sendNotification(subscription, payload, {
            TTL: 86400,
            urgency: notice.category === 'urgent' ? 'high' : 'normal',
            vapidDetails: {
              subject: vapid.subject,
              publicKey: vapid.publicKey,
              privateKey: vapid.privateKey,
            },
          });
        } catch (error: unknown) {
          const statusCode =
            error && typeof error === 'object' && 'statusCode' in error
              ? Number((error as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            staleDocIds.push(doc.id);
          }
          throw error;
        }
      })
    );

    for (const res of results) {
      if (res.status === 'fulfilled') {
        sent += 1;
      } else {
        failed += 1;
      }
    }
  }

  if (staleDocIds.length > 0) {
    try {
      const deleteBatch = db.batch();
      for (const id of staleDocIds.slice(0, 450)) {
        deleteBatch.delete(db.collection(PUSH_SUBSCRIPTIONS_COLLECTION).doc(id));
      }
      await deleteBatch.commit();
    } catch {
      // Non-fatal cleanup failure
    }
  }

  return {
    total: docs.length,
    sent,
    removed: staleDocIds.length,
    failed,
    configured: true,
  };
}
