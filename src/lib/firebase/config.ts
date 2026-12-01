export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export function isFirebaseConfigured(): boolean {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim();

  if (!apiKey || !authDomain || !projectId || !appId) {
    return false;
  }

  if (
    apiKey.includes('your_') ||
    projectId.includes('your-') ||
    appId.includes('your_')
  ) {
    return false;
  }

  return true;
}

export function getFirebasePublicConfig(): FirebasePublicConfig {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ?? '';
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? '';
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? '';
  const storageBucket =
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
    (projectId ? `${projectId}.firebasestorage.app` : '');
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '';
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ?? '';

  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error(
      'Firebase public environment variables are not configured. Set NEXT_PUBLIC_FIREBASE_* in .env.local or Vercel.'
    );
  }

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  };
}

export function isFirebaseAdminConfigured(): boolean {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
    return true;
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  )?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  return Boolean(
    projectId &&
      clientEmail &&
      privateKey &&
      !privateKey.includes('YOUR_PRIVATE_KEY') &&
      !clientEmail.includes('your-project-id')
  );
}

export function parseEmailAllowlist(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes('@'));
}

export function getAllowedHeadmasterEmails(): string[] {
  return parseEmailAllowlist(
    process.env.HEADMASTER_ALLOWED_EMAILS ?? process.env.NEXT_PUBLIC_HEADMASTER_ALLOWED_EMAIL
  );
}

export function getAllowedAdminEmails(): string[] {
  return parseEmailAllowlist(process.env.ADMIN_ALLOWED_EMAILS);
}

export function getMissingFirebaseEnvVars(): string[] {
  const missing: string[] = [];

  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim()) {
    missing.push('NEXT_PUBLIC_FIREBASE_API_KEY');
  }
  if (!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim()) {
    missing.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
  }
  if (!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()) {
    missing.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  }
  if (!process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim()) {
    missing.push('NEXT_PUBLIC_FIREBASE_APP_ID');
  }

  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
    if (!(process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)?.trim()) {
      missing.push('FIREBASE_PROJECT_ID');
    }
    if (!process.env.FIREBASE_CLIENT_EMAIL?.trim()) {
      missing.push('FIREBASE_CLIENT_EMAIL');
    }
    if (!process.env.FIREBASE_PRIVATE_KEY?.trim()) {
      missing.push('FIREBASE_PRIVATE_KEY');
    }
  }

  return missing;
}
