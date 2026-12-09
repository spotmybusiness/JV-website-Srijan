import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { FIREBASE_ALUMNI_FILES_COLLECTION } from '@/lib/firebase/alumni-donations';
import { getVerifiedFirebaseSession } from '@/lib/firebase/auth-server';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const SAFE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured.' },
      { status: 500 }
    );
  }

  const { fileId } = await context.params;
  if (!fileId || !/^[0-9a-f-]{16,64}$/i.test(fileId)) {
    return NextResponse.json({ ok: false, error: 'Invalid file ID.' }, { status: 400 });
  }

  try {
    const db = getAdminDb();
    const fileRef = db.collection(FIREBASE_ALUMNI_FILES_COLLECTION).doc(fileId);
    const fileSnap = await fileRef.get();

    if (!fileSnap.exists) {
      return NextResponse.json({ ok: false, error: 'File not found.' }, { status: 404 });
    }

    const meta = fileSnap.data() as {
      isPublic?: boolean;
      fileName?: string;
      fileSizeBytes?: number;
      contentType?: string;
      status?: string;
    };

    // Strict confidentiality: certificates, marksheets, and payment receipts require staff auth
    if (!meta.isPublic) {
      const session = await getVerifiedFirebaseSession();
      if (!session) {
        return NextResponse.json(
          { ok: false, error: 'Staff authorization required to view confidential verification documents.' },
          { status: 401 }
        );
      }
    }

    if (meta.status !== 'ready') {
      return NextResponse.json({ ok: false, error: 'File is not ready.' }, { status: 404 });
    }

    const chunksSnap = await fileRef.collection('chunks').orderBy('index', 'asc').get();
    if (chunksSnap.empty) {
      return NextResponse.json({ ok: false, error: 'File data missing.' }, { status: 404 });
    }

    const contentType =
      meta.contentType && SAFE_MIME_TYPES.has(meta.contentType)
        ? meta.contentType
        : 'application/octet-stream';

    const { searchParams } = new URL(request.url);
    const forceDownload = searchParams.get('download') === '1';
    const rawName = meta.fileName || 'alumni-document';
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const doc of chunksSnap.docs) {
          const data = doc.data().data as Buffer | Uint8Array | undefined;
          if (data) {
            controller.enqueue(
              data instanceof Uint8Array ? data : new Uint8Array(Buffer.from(data))
            );
          }
        }
        controller.close();
      },
    });

    return new NextResponse(stream, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `${forceDownload ? 'attachment' : 'inline'}; filename="${safeName}"`,
        'Cache-Control': meta.isPublic ? 'public, max-age=31536000, immutable' : 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        ...(typeof meta.fileSizeBytes === 'number'
          ? { 'Content-Length': String(meta.fileSizeBytes) }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to load file.' }, { status: 500 });
  }
}
