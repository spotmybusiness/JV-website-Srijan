import 'server-only';

import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage, type Storage } from 'firebase-admin/storage';
import { cleanEnvValue } from '@/lib/firebase/config';

let cachedAdminApp: App | null = null;

function normalizePrivateKey(raw: string | undefined): string {
  const unquoted = cleanEnvValue(raw).replace(/\\n/g, '\n');
  if (!unquoted) return '';

  const beginMarker = '-----BEGIN PRIVATE KEY-----';
  const endMarker = '-----END PRIVATE KEY-----';
  if (unquoted.includes(beginMarker) && unquoted.includes(endMarker)) {
    const startIdx = unquoted.indexOf(beginMarker) + beginMarker.length;
    const endIdx = unquoted.indexOf(endMarker);
    const body = unquoted.slice(startIdx, endIdx).replace(/\s+/g, '');
    const wrapped = body.match(/.{1,64}/g)?.join('\n') ?? body;
    return `${beginMarker}\n${wrapped}\n${endMarker}\n`;
  }

  return unquoted;
}

function resolveServiceAccount(): ServiceAccount {
  const rawJson = cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (rawJson) {
    const jsonText = rawJson.startsWith('{')
      ? rawJson
      : Buffer.from(rawJson, 'base64').toString('utf8');
    const parsed = JSON.parse(jsonText) as ServiceAccount & {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    return {
      projectId: cleanEnvValue(parsed.projectId ?? parsed.project_id),
      clientEmail: cleanEnvValue(parsed.clientEmail ?? parsed.client_email),
      privateKey: normalizePrivateKey(parsed.privateKey ?? parsed.private_key),
    };
  }

  const projectId = cleanEnvValue(
    process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Firebase Admin SDK credentials are missing. Configure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_JSON).'
    );
  }

  return {
    projectId,
    clientEmail,
    privateKey,
  };
}

export function getFirebaseAdminApp(): App {
  if (cachedAdminApp) return cachedAdminApp;
  const existingDefault = getApps().find((app) => app.name === '[DEFAULT]');
  if (existingDefault) {
    cachedAdminApp = existingDefault;
    return cachedAdminApp;
  }

  const serviceAccount = resolveServiceAccount();
  const storageBucket = cleanEnvValue(
    process.env.FIREBASE_STORAGE_BUCKET ?? process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
  );

  cachedAdminApp = initializeApp({
    credential: cert(serviceAccount),
    storageBucket: storageBucket || undefined,
  });

  return cachedAdminApp;
}

export function getAdminAuth(): Auth {
  return getAuth(getFirebaseAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getFirebaseAdminApp());
}

export function getAdminStorage(): Storage {
  return getStorage(getFirebaseAdminApp());
}
