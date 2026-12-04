export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^["']+|["']+$/g, '').trim();
}

export function isFirebaseConfigured(): boolean {
  const apiKey = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
  const authDomain = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN);
  const projectId = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const appId = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID);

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
  const apiKey = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);
  const authDomain = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN);
  const projectId = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  const storageBucket =
    cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET) ||
    (projectId ? `${projectId}.firebasestorage.app` : '');
  const messagingSenderId = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID);
  const appId = cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID);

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
  if (cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) {
    return true;
  }

  const projectId = cleanEnvValue(
    process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
  const clientEmail = cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
  const privateKey = cleanEnvValue(process.env.FIREBASE_PRIVATE_KEY);

  return Boolean(
    projectId &&
      clientEmail &&
      privateKey &&
      !privateKey.includes('YOUR_PRIVATE_KEY') &&
      !clientEmail.includes('your-project-id')
  );
}

export function parseEmailAllowlist(raw: string | undefined): string[] {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return [];
  return cleaned
    .split(/[\s,;]+/)
    .map((item) => cleanEnvValue(item).toLowerCase())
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

  if (!cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY)) {
    missing.push('NEXT_PUBLIC_FIREBASE_API_KEY');
  }
  if (!cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN)) {
    missing.push('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
  }
  if (!cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)) {
    missing.push('NEXT_PUBLIC_FIREBASE_PROJECT_ID');
  }
  if (!cleanEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID)) {
    missing.push('NEXT_PUBLIC_FIREBASE_APP_ID');
  }

  if (!cleanEnvValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) {
    if (
      !cleanEnvValue(
        process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
      )
    ) {
      missing.push('FIREBASE_PROJECT_ID');
    }
    if (!cleanEnvValue(process.env.FIREBASE_CLIENT_EMAIL)) {
      missing.push('FIREBASE_CLIENT_EMAIL');
    }
    if (!cleanEnvValue(process.env.FIREBASE_PRIVATE_KEY)) {
      missing.push('FIREBASE_PRIVATE_KEY');
    }
  }

  return missing;
}
