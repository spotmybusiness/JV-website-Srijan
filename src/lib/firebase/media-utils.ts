'use client';

export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw input before client compression
export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB stored payload ceiling
const IMAGE_CHUNK_SIZE_BYTES = 500 * 1024; // 500 KB chunks (< 1 MiB Firestore document cap on Spark plan)
const MAX_DIMENSION_PX = 1600;
const SINGLE_DOC_TARGET_BYTES = 520 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/gif',
] as const;

export interface PreparedImageResult {
  file: File;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
}

export interface UploadedMediaAsset {
  mediaId: string;
  imageUrl: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
}

export function isSupportedImageFile(file: File): boolean {
  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return true;
  }
  return /\.(jpe?g|png|webp|gif)$/i.test(file.name);
}

/**
 * Optimizes high-resolution photos on the client using HTMLCanvasElement so most uploads
 * fit within a single Firestore document (< 520 KB), maximizing Firebase Spark free-plan capacity.
 */
export async function optimizeImageForSparkPlan(file: File): Promise<PreparedImageResult> {
  const originalBytes = file.size;

  // Preserve small PNG/JPEG/WebP or animated GIFs as-is when already lightweight
  if (file.type === 'image/gif' || originalBytes <= 220 * 1024) {
    return {
      file,
      originalBytes,
      finalBytes: originalBytes,
      compressed: false,
    };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { file, originalBytes, finalBytes: originalBytes, compressed: false };
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new window.Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error('Failed to decode image for optimization.'));
        element.src = objectUrl;
      });

      const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.naturalWidth, img.naturalHeight));
      const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
      const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return { file, originalBytes, finalBytes: originalBytes, compressed: false };
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const encodeCanvas = (mimeType: 'image/webp' | 'image/jpeg', quality: number) =>
        new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mimeType, quality));

      let encoded = await encodeCanvas('image/webp', 0.84);
      if (encoded && encoded.size > SINGLE_DOC_TARGET_BYTES) {
        const tighter = await encodeCanvas('image/webp', 0.72);
        if (tighter) encoded = tighter;
      }

      if (!encoded || encoded.type !== 'image/webp') {
        encoded = await encodeCanvas('image/jpeg', 0.84);
        if (encoded && encoded.size > SINGLE_DOC_TARGET_BYTES) {
          const tighterJpg = await encodeCanvas('image/jpeg', 0.72);
          if (tighterJpg) encoded = tighterJpg;
        }
      }

      if (!encoded || encoded.size >= originalBytes) {
        return { file, originalBytes, finalBytes: originalBytes, compressed: false };
      }

      const ext = encoded.type === 'image/webp' ? '.webp' : '.jpg';
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
      const optimizedFile = new File([encoded], `${baseName}${ext}`, {
        type: encoded.type,
        lastModified: Date.now(),
      });

      return {
        file: optimizedFile,
        originalBytes,
        finalBytes: optimizedFile.size,
        compressed: true,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return { file, originalBytes, finalBytes: originalBytes, compressed: false };
  }
}

export async function uploadImageToFirestoreChunks(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedMediaAsset> {
  const prepared = await optimizeImageForSparkPlan(file);
  const uploadFile = prepared.file;

  if (uploadFile.size > MAX_UPLOAD_IMAGE_BYTES) {
    throw new Error(`"${file.name}" is still over 5 MB after compression. Please use a smaller photo.`);
  }

  const mimeType = uploadFile.type || 'image/jpeg';
  const mediaId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const totalChunks = Math.max(1, Math.ceil(uploadFile.size / IMAGE_CHUNK_SIZE_BYTES));
  let finalImageUrl = `/api/firebase/media/${mediaId}`;

  for (let index = 0; index < totalChunks; index += 1) {
    const start = index * IMAGE_CHUNK_SIZE_BYTES;
    const end = Math.min(uploadFile.size, start + IMAGE_CHUNK_SIZE_BYTES);
    const chunkBlob = uploadFile.slice(start, end, mimeType);

    const form = new FormData();
    form.append('mediaId', mediaId);
    form.append('chunkIndex', String(index));
    form.append('totalChunks', String(totalChunks));
    form.append('fileName', uploadFile.name);
    form.append('fileSizeBytes', String(uploadFile.size));
    form.append('mimeType', mimeType);
    form.append('chunk', chunkBlob, uploadFile.name);

    const res = await fetch('/api/firebase/media/chunk', {
      method: 'POST',
      body: form,
    });

    const data = (await res.json()) as {
      ok: boolean;
      imageUrl?: string;
      error?: string;
    };

    if (!res.ok || !data.ok) {
      throw new Error(data.error ?? `Image chunk upload failed at part ${index + 1}/${totalChunks}.`);
    }

    if (data.imageUrl) {
      finalImageUrl = data.imageUrl;
    }

    onProgress?.(Math.round(((index + 1) / totalChunks) * 100));
  }

  return {
    mediaId,
    imageUrl: finalImageUrl,
    storagePath: `firestore-media:${mediaId}`,
    fileName: uploadFile.name,
    fileSizeBytes: uploadFile.size,
    mimeType,
  };
}
