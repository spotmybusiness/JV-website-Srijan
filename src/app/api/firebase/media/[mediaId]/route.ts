import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { isFirebaseAdminConfigured } from '@/lib/firebase/config';

const FIREBASE_MEDIA_FILES_COLLECTION = 'firebase_media_files';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ mediaId: string }> }
) {
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Firebase Admin SDK is not configured.' },
      { status: 500 }
    );
  }

  const { mediaId } = await context.params;
  if (!mediaId || !/^[0-9a-f-]{16,64}$/i.test(mediaId)) {
    return NextResponse.json({ ok: false, error: 'Invalid media ID.' }, { status: 400 });
  }

  try {
    const db = getAdminDb();
    const fileRef = db.collection(FIREBASE_MEDIA_FILES_COLLECTION).doc(mediaId);
    const fileSnap = await fileRef.get();

    if (!fileSnap.exists) {
      return NextResponse.json({ ok: false, error: 'Image not found.' }, { status: 404 });
    }

    const meta = fileSnap.data() as {
      fileName?: string;
      fileSizeBytes?: number;
      contentType?: string;
      status?: string;
    };

    if (meta.status !== 'ready') {
      return NextResponse.json(
        { ok: false, error: 'Image upload is incomplete.' },
        { status: 404 }
      );
    }

    const chunksSnap = await fileRef.collection('chunks').orderBy('index', 'asc').get();
    if (chunksSnap.empty) {
      return NextResponse.json({ ok: false, error: 'Image data missing.' }, { status: 404 });
    }

    const contentType =
      meta.contentType && ALLOWED_IMAGE_MIME_TYPES.has(meta.contentType)
        ? meta.contentType
        : 'image/jpeg';

    const rawName = meta.fileName || 'campus-photo.webp';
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
        'Content-Disposition': `inline; filename="${safeName}"`,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        ...(typeof meta.fileSizeBytes === 'number'
          ? { 'Content-Length': String(meta.fileSizeBytes) }
          : {}),
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to load image.' }, { status: 500 });
  }
}
