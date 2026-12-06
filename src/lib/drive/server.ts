import 'server-only';

import { cleanEnvValue } from '@/lib/firebase/config';

export interface ServerDriveTokenResult {
  configured: boolean;
  accessToken?: string;
  expiresInSec?: number;
  rootFolderId?: string | null;
}

export function isServerGoogleDriveConfigured(): boolean {
  const clientId = cleanEnvValue(process.env.GOOGLE_DRIVE_CLIENT_ID);
  const clientSecret = cleanEnvValue(process.env.GOOGLE_DRIVE_CLIENT_SECRET);
  const refreshToken = cleanEnvValue(process.env.GOOGLE_DRIVE_REFRESH_TOKEN);
  return Boolean(clientId && clientSecret && refreshToken);
}

export async function mintServerGoogleDriveAccessToken(): Promise<ServerDriveTokenResult> {
  if (!isServerGoogleDriveConfigured()) {
    return { configured: false };
  }

  const clientId = cleanEnvValue(process.env.GOOGLE_DRIVE_CLIENT_ID);
  const clientSecret = cleanEnvValue(process.env.GOOGLE_DRIVE_CLIENT_SECRET);
  const refreshToken = cleanEnvValue(process.env.GOOGLE_DRIVE_REFRESH_TOKEN);
  const rootFolderId = cleanEnvValue(process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID) || null;

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Failed to mint Google Drive token (${res.status}).`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) {
    throw new Error('Google OAuth response did not include an access_token.');
  }

  return {
    configured: true,
    accessToken: data.access_token,
    expiresInSec: typeof data.expires_in === 'number' ? data.expires_in : 3500,
    rootFolderId,
  };
}

export async function deleteServerGoogleDriveFile(fileId: string): Promise<boolean> {
  if (!fileId || !isServerGoogleDriveConfigured()) {
    return false;
  }

  try {
    const tokenRes = await mintServerGoogleDriveAccessToken();
    if (!tokenRes.configured || !tokenRes.accessToken) {
      return false;
    }

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${tokenRes.accessToken}`,
        },
      }
    );

    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}
