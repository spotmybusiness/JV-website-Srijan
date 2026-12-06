'use client';

import { useEffect, useState } from 'react';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  type Auth,
} from 'firebase/auth';
import { getFirebasePublicConfig } from '@/lib/firebase/config';

const DRIVE_APP_NAME = 'jv-google-drive-oauth';
const DRIVE_SESSION_STORAGE_KEY = 'jv_google_drive_token_state_v1';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const ROOT_FOLDER_NAME = 'Jadavpur Vidyapith Website Uploads';

export type DriveFolderKind = 'notices' | 'events' | 'gallery';

export interface DriveQuotaInfo {
  email: string;
  displayName: string;
  usageBytes: number;
  limitBytes: number | null;
}

export interface DriveConnectionSnapshot {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  mode: 'none' | 'server' | 'popup';
  accessToken: string | null;
  expiresAtMs: number;
  rootFolderId: string | null;
  quota: DriveQuotaInfo | null;
  error: string | null;
}

export interface DriveUploadedAsset {
  fileId: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  viewUrl: string;
  previewUrl: string;
  downloadUrl: string;
  imageUrl: string;
}

let driveState: DriveConnectionSnapshot = {
  status: 'disconnected',
  mode: 'none',
  accessToken: null,
  expiresAtMs: 0,
  rootFolderId: null,
  quota: null,
  error: null,
};

let serverProbeStarted = false;
const folderCache = new Map<string, string>();
const listeners = new Set<(snapshot: DriveConnectionSnapshot) => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener(driveState);
  }
}

function setDriveState(partial: Partial<DriveConnectionSnapshot>) {
  driveState = { ...driveState, ...partial };
  if (typeof window !== 'undefined') {
    try {
      if (driveState.status === 'connected' && driveState.accessToken) {
        window.sessionStorage.setItem(
          DRIVE_SESSION_STORAGE_KEY,
          JSON.stringify({
            mode: driveState.mode,
            accessToken: driveState.accessToken,
            expiresAtMs: driveState.expiresAtMs,
            rootFolderId: driveState.rootFolderId,
            quota: driveState.quota,
          })
        );
      } else if (driveState.status === 'disconnected') {
        window.sessionStorage.removeItem(DRIVE_SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
  notifyListeners();
}

function getDriveAuth(): Auth {
  let app: FirebaseApp;
  const existing = getApps().find((item) => item.name === DRIVE_APP_NAME);
  if (existing) {
    app = getApp(DRIVE_APP_NAME);
  } else {
    app = initializeApp(getFirebasePublicConfig(), DRIVE_APP_NAME);
  }
  return getAuth(app);
}

export function formatDriveQuotaSummary(quota: DriveQuotaInfo | null): string {
  if (!quota) return 'Connected';
  const formatGbOrTb = (bytes: number) => {
    const tb = bytes / (1024 * 1024 * 1024 * 1024);
    if (tb >= 0.9) return `${tb.toFixed(2)} TB`;
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) return `${gb.toFixed(1)} GB`;
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(0)} MB`;
  };
  const used = formatGbOrTb(quota.usageBytes);
  const total = quota.limitBytes ? formatGbOrTb(quota.limitBytes) : 'Unlimited';
  return `${quota.email} • ${used} / ${total}`;
}

async function fetchDriveAbout(accessToken: string): Promise<DriveQuotaInfo> {
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName),storageQuota(usage,limit,usageInDrive)',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    let reason = `HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as {
        error?: { message?: string; errors?: Array<{ reason?: string }> };
      };
      const apiReason = errJson.error?.errors?.[0]?.reason;
      if (apiReason === 'accessNotConfigured') {
        throw new Error(
          'Google Drive API is disabled in your Google Cloud project. Enable "Google Drive API" in Google Cloud Console and retry.'
        );
      }
      reason = errJson.error?.message || reason;
    } catch (inner) {
      if (inner instanceof Error && inner.message.includes('Google Drive API')) {
        throw inner;
      }
    }
    throw new Error(`Google Drive verification failed: ${reason}`);
  }

  const data = (await res.json()) as {
    user?: { emailAddress?: string; displayName?: string };
    storageQuota?: { usage?: string; limit?: string; usageInDrive?: string };
  };

  return {
    email: data.user?.emailAddress || 'Google Drive Account',
    displayName: data.user?.displayName || 'School Drive',
    usageBytes: Number(data.storageQuota?.usage || data.storageQuota?.usageInDrive || 0),
    limitBytes: data.storageQuota?.limit ? Number(data.storageQuota.limit) : null,
  };
}

export async function probeServerGoogleDriveSession(): Promise<boolean> {
  if (driveState.status === 'connected' && driveState.expiresAtMs > Date.now() + 60_000) {
    return true;
  }

  try {
    const res = await fetch('/api/drive/session', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      ok?: boolean;
      serverConfigured?: boolean;
      accessToken?: string | null;
      expiresInSec?: number;
      rootFolderId?: string | null;
    };

    if (!data.ok || !data.serverConfigured || !data.accessToken) {
      return false;
    }

    const quota = await fetchDriveAbout(data.accessToken);
    setDriveState({
      status: 'connected',
      mode: 'server',
      accessToken: data.accessToken,
      expiresAtMs: Date.now() + (data.expiresInSec ?? 3500) * 1000,
      rootFolderId: data.rootFolderId ?? null,
      quota,
      error: null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function connectGoogleDriveAccount(): Promise<DriveConnectionSnapshot> {
  setDriveState({ status: 'connecting', error: null });

  const serverReady = await probeServerGoogleDriveSession();
  if (serverReady) {
    return driveState;
  }

  try {
    const auth = getDriveAuth();
    const provider = new GoogleAuthProvider();
    provider.addScope(DRIVE_SCOPE);
    provider.setCustomParameters({
      prompt: 'select_account',
      include_granted_scopes: 'true',
    });

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken ?? null;

    if (!accessToken) {
      throw new Error('Google did not return a Drive upload token. Please try again and allow Google Drive access.');
    }

    const quota = await fetchDriveAbout(accessToken);
    setDriveState({
      status: 'connected',
      mode: 'popup',
      accessToken,
      expiresAtMs: Date.now() + 50 * 60 * 1000,
      rootFolderId: null,
      quota,
      error: null,
    });
    return driveState;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    let message =
      err instanceof Error ? err.message : 'Unable to connect Google Drive account.';
    if (code === 'auth/popup-closed-by-user') {
      message = 'Google Drive sign-in popup was closed before completing authorization.';
    } else if (code === 'auth/popup-blocked') {
      message = 'Popups are blocked by your browser. Allow popups for this site and try again.';
    }
    setDriveState({
      status: 'error',
      error: message,
    });
    return driveState;
  }
}

export function disconnectGoogleDriveAccount(): void {
  folderCache.clear();
  setDriveState({
    status: 'disconnected',
    mode: 'none',
    accessToken: null,
    expiresAtMs: 0,
    rootFolderId: null,
    quota: null,
    error: null,
  });
}

async function ensureValidAccessToken(): Promise<string> {
  if (driveState.accessToken && driveState.expiresAtMs > Date.now() + 60_000) {
    return driveState.accessToken;
  }

  if (driveState.mode === 'server') {
    const ok = await probeServerGoogleDriveSession();
    if (ok && driveState.accessToken) {
      return driveState.accessToken;
    }
  }

  const next = await connectGoogleDriveAccount();
  if (next.status !== 'connected' || !next.accessToken) {
    throw new Error(next.error || 'Please connect your 5 TB Google Drive account before uploading.');
  }
  return next.accessToken;
}

async function findOrCreateFolder(
  accessToken: string,
  name: string,
  parentId?: string | null
): Promise<string> {
  const cacheKey = `${parentId || 'root'}::${name}`;
  const cached = folderCache.get(cacheKey);
  if (cached) return cached;

  const escapedName = name.replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : '';
  const query = `mimeType='application/vnd.google-apps.folder' and name='${escapedName}' and trashed=false${parentClause}`;

  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&supportsAllDrives=true&includeItemsFromAllDrives=true&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (searchRes.ok) {
    const searchJson = (await searchRes.json()) as { files?: Array<{ id: string }> };
    const existingId = searchJson.files?.[0]?.id;
    if (existingId) {
      folderCache.set(cacheKey, existingId);
      return existingId;
    }
  }

  const createRes = await fetch(
    'https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.folder',
        ...(parentId ? { parents: [parentId] } : {}),
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error(`Could not prepare Google Drive folder "${name}" (${createRes.status}).`);
  }

  const created = (await createRes.json()) as { id: string };
  folderCache.set(cacheKey, created.id);
  return created.id;
}

async function resolveTargetFolderId(
  accessToken: string,
  folderKind: DriveFolderKind
): Promise<string> {
  const subName =
    folderKind === 'notices' ? 'Notices' : folderKind === 'events' ? 'Events' : 'Gallery';
  const rootId =
    driveState.rootFolderId || (await findOrCreateFolder(accessToken, ROOT_FOLDER_NAME));
  return findOrCreateFolder(accessToken, subName, rootId);
}

function uploadBytesWithProgress(
  uploadSessionUrl: string,
  file: File,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<{ id: string; name?: string; size?: string; mimeType?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadSessionUrl, true);
    xhr.setRequestHeader('Content-Type', mimeType);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(96, Math.round((event.loaded / event.total) * 96));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            id: string;
            name?: string;
            size?: string;
            mimeType?: string;
          };
          onProgress?.(100);
          resolve(parsed);
        } catch {
          reject(new Error('Invalid response received from Google Drive upload.'));
        }
      } else {
        reject(new Error(`Google Drive upload failed with status ${xhr.status}.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading file to Google Drive.'));
    };

    xhr.send(file);
  });
}

export async function uploadFileToGoogleDrive(
  file: File,
  folderKind: DriveFolderKind,
  onProgress?: (percent: number) => void
): Promise<DriveUploadedAsset> {
  const accessToken = await ensureValidAccessToken();
  const mimeType =
    file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

  onProgress?.(2);
  const folderId = await resolveTargetFolderId(accessToken, folderKind);

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,name,size,mimeType',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify({
        name: file.name,
        parents: [folderId],
        description: `Uploaded via Jadavpur Vidyapith Staff Portal (${folderKind})`,
        appProperties: {
          jvPortal: '1',
          jvCategory: folderKind,
        },
      }),
    }
  );

  if (!initRes.ok) {
    if (initRes.status === 401) {
      setDriveState({ accessToken: null, expiresAtMs: 0 });
    }
    throw new Error(`Could not start Google Drive upload session (${initRes.status}).`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new Error('Google Drive did not return a resumable upload session URL.');
  }

  const uploaded = await uploadBytesWithProgress(uploadUrl, file, mimeType, onProgress);

  const permRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(uploaded.id)}/permissions?supportsAllDrives=true`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }
  );

  if (!permRes.ok) {
    throw new Error(
      'Uploaded to Google Drive, but public link sharing ("Anyone with the link") was blocked by Drive policy.'
    );
  }

  return {
    fileId: uploaded.id,
    storagePath: `google-drive:${uploaded.id}`,
    fileName: uploaded.name || file.name,
    fileSizeBytes: Number(uploaded.size || file.size),
    mimeType: uploaded.mimeType || mimeType,
    viewUrl: `https://drive.google.com/file/d/${uploaded.id}/view?usp=sharing`,
    previewUrl: `https://drive.google.com/file/d/${uploaded.id}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${uploaded.id}`,
    imageUrl: `https://lh3.googleusercontent.com/d/${uploaded.id}=w2000`,
  };
}

export async function deleteClientGoogleDriveFile(storagePath: string | null | undefined): Promise<void> {
  if (!storagePath || !storagePath.startsWith('google-drive:')) return;
  if (!driveState.accessToken || driveState.expiresAtMs <= Date.now()) return;

  const fileId = storagePath.slice('google-drive:'.length);
  if (!fileId) return;

  try {
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${driveState.accessToken}`,
        },
      }
    );
  } catch {
    // Non-fatal client cleanup
  }
}

export function useDriveConnection() {
  const [snapshot, setSnapshot] = useState<DriveConnectionSnapshot>(driveState);

  useEffect(() => {
    const onChange = (next: DriveConnectionSnapshot) => {
      setSnapshot(next);
    };
    listeners.add(onChange);

    // Restore sessionStorage token if still valid, or probe permanent server session
    let restored = false;
    try {
      const raw = window.sessionStorage.getItem(DRIVE_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DriveConnectionSnapshot>;
        if (
          parsed.accessToken &&
          typeof parsed.expiresAtMs === 'number' &&
          parsed.expiresAtMs > Date.now() + 60_000
        ) {
          restored = true;
          queueMicrotask(() => {
            setDriveState({
              status: 'connected',
              mode: parsed.mode || 'popup',
              accessToken: parsed.accessToken || null,
              expiresAtMs: parsed.expiresAtMs || 0,
              rootFolderId: parsed.rootFolderId ?? null,
              quota: parsed.quota ?? null,
              error: null,
            });
          });
        }
      }
    } catch {
      // Ignore parse error
    }

    if (!restored && !serverProbeStarted) {
      serverProbeStarted = true;
      void probeServerGoogleDriveSession();
    }

    return () => {
      listeners.delete(onChange);
    };
  }, []);

  return {
    ...snapshot,
    connect: connectGoogleDriveAccount,
    disconnect: disconnectGoogleDriveAccount,
    quotaSummary: formatDriveQuotaSummary(snapshot.quota),
  };
}
