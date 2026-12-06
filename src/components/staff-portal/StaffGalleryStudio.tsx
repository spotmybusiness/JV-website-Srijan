'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { FirebaseGalleryRecord } from '@/lib/firebase/media-content';
import {
  isSupportedImageFile,
  MAX_RAW_IMAGE_BYTES,
  uploadImageToFirestoreChunks,
} from '@/lib/firebase/media-utils';
import {
  deleteClientGoogleDriveFile,
  uploadFileToGoogleDrive,
} from '@/lib/drive/client';
import {
  UploadDestinationControl,
  type UploadDestinationMode,
} from '@/components/staff-portal/GoogleDriveStorageBar';
import {
  GALLERY_CATEGORY_OPTIONS,
  getGalleryCategoryLabel,
  type GallerySectionId,
} from '@/lib/gallery/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateIST, formatFileSize } from '@/lib/utils';

interface StagedGalleryFile {
  id: string;
  file: File;
  previewUrl: string;
}

interface StaffGalleryStudioProps {
  photos: FirebaseGalleryRecord[];
  onPhotosChange: (updater: (prev: FirebaseGalleryRecord[]) => FirebaseGalleryRecord[]) => void;
}

export function StaffGalleryStudio({ photos, onPhotosChange }: StaffGalleryStudioProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stagedUrlsRef = useRef<string[]>([]);

  const [category, setCategory] = useState<GallerySectionId>('campus_events');
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [description, setDescription] = useState('');
  const [stagedFiles, setStagedFiles] = useState<StagedGalleryFile[]>([]);
  const [uploadMode, setUploadMode] = useState<UploadDestinationMode>('drive');

  const [submitting, setSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | GallerySectionId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    stagedUrlsRef.current = stagedFiles.map((f) => f.previewUrl);
  }, [stagedFiles]);

  useEffect(() => {
    return () => {
      for (const url of stagedUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((item) => {
      if (activeFilter !== 'all' && item.category !== activeFilter) {
        return false;
      }
      if (q) {
        const hay = [item.title, item.titleBn ?? '', item.description ?? '']
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [photos, activeFilter, searchQuery]);

  function handleSelectFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setStatusMessage(null);

    const nextItems: StagedGalleryFile[] = [];
    for (const file of Array.from(files)) {
      if (!isSupportedImageFile(file)) {
        setStatusMessage({
          type: 'error',
          text: `"${file.name}" is not a supported image (JPEG, PNG, WebP, or GIF).`,
        });
        continue;
      }
      const maxSize = uploadMode === 'drive' ? 25 * 1024 * 1024 : MAX_RAW_IMAGE_BYTES;
      if (file.size > maxSize) {
        setStatusMessage({
          type: 'error',
          text: `"${file.name}" exceeds the ${uploadMode === 'drive' ? '25 MB Drive' : '15 MB raw'} file size limit.`,
        });
        continue;
      }
      nextItems.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (nextItems.length > 0) {
      setStagedFiles((prev) => [...prev, ...nextItems].slice(0, 15));
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRemoveStaged(index: number) {
    setStagedFiles((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  }

  async function handlePublishPhotos(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);

    if (stagedFiles.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Please choose at least one image to add to the Gallery.',
      });
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const uploadedPayloads = [];

      for (let i = 0; i < stagedFiles.length; i += 1) {
        const staged = stagedFiles[i];
        if (uploadMode === 'drive') {
          setUploadStatusText(
            `Uploading image ${i + 1} of ${stagedFiles.length} to 5 TB Google Drive...`
          );
          const driveAsset = await uploadFileToGoogleDrive(staged.file, 'gallery', (pct) => {
            const overall = Math.round(((i + pct / 100) / stagedFiles.length) * 100);
            setUploadProgress(overall);
          });

          uploadedPayloads.push({
            title: title.trim(),
            titleBn: titleBn.trim() || null,
            description: description.trim() || null,
            category,
            imageUrl: driveAsset.imageUrl,
            storagePath: driveAsset.storagePath,
            fileName: driveAsset.fileName,
            fileSizeBytes: driveAsset.fileSizeBytes,
          });
        } else {
          setUploadStatusText(
            `Compressing & uploading image ${i + 1} of ${stagedFiles.length} for Spark free plan...`
          );
          const asset = await uploadImageToFirestoreChunks(staged.file, (pct) => {
            const overall = Math.round(((i + pct / 100) / stagedFiles.length) * 100);
            setUploadProgress(overall);
          });

          uploadedPayloads.push({
            title: title.trim(),
            titleBn: titleBn.trim() || null,
            description: description.trim() || null,
            category,
            imageUrl: asset.imageUrl,
            storagePath: asset.storagePath,
            fileName: asset.fileName,
            fileSizeBytes: asset.fileSizeBytes,
          });
        }
      }

      setUploadStatusText('Adding photo(s) to Campus Gallery...');
      const res = await fetch('/api/firebase/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photos: uploadedPayloads }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        photos?: FirebaseGalleryRecord[];
        error?: string;
      };

      if (!res.ok || !data.ok || !data.photos) {
        throw new Error(data.error ?? 'Failed to add photo(s) to gallery.');
      }

      onPhotosChange((prev) => [...data.photos!, ...prev]);

      for (const item of stagedFiles) {
        URL.revokeObjectURL(item.previewUrl);
      }
      setTitle('');
      setTitleBn('');
      setDescription('');
      setStagedFiles([]);

      setStatusMessage({
        type: 'success',
        text: `Added ${data.photos.length} photo${data.photos.length === 1 ? '' : 's'} directly into /gallery!`,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unexpected error uploading gallery photos.',
      });
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
      setUploadStatusText(null);
    }
  }

  async function handleDeletePhoto(item: FirebaseGalleryRecord) {
    const confirmed = window.confirm(
      `Remove "${item.title}" from the Website Gallery? Unused image chunks will be freed from Firestore.`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/firebase/gallery/${item.id}`, { method: 'DELETE' });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (res.ok && data.ok) {
      void deleteClientGoogleDriveFile(item.storagePath);
      onPhotosChange((prev) => prev.filter((p) => p.id !== item.id));
      router.refresh();
    } else {
      setStatusMessage({ type: 'error', text: data.error ?? 'Failed to delete gallery photo.' });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Gallery Photo Upload Form */}
      <Card className="lg:col-span-5">
        <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#FFF8E7]/70">
          <CardTitle className="font-editorial text-xl">
            Upload Photo(s) Directly to Gallery
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {statusMessage && (
            <div
              role="alert"
              className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs font-semibold ${
                statusMessage.type === 'success'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-red-300 bg-red-50 text-red-900'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <form onSubmit={handlePublishPhotos} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="gal-category">Gallery Section *</Label>
              <select
                id="gal-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as GallerySectionId)}
                className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
              >
                {GALLERY_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.tabLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gal-title">Photo Caption / Title *</Label>
              <Input
                id="gal-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Inter-House Football Final Trophy Presentation"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gal-title-bn">Photo Caption (বাংলা — Optional)</Label>
              <Input
                id="gal-title-bn"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="বাংলা ক্যাপশন লিখুন"
                className="font-bengali"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gal-desc">Description / Context (Optional)</Label>
              <Textarea
                id="gal-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description displayed in the Gallery lightbox..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gal-files">
                Select Photo(s) * (
                {uploadMode === 'drive'
                  ? '5 TB Google Drive — Shared Link on Website'
                  : 'Auto-compressed WebP for Spark Free Plan'}
                )
              </Label>

              <UploadDestinationControl mode={uploadMode} onModeChange={setUploadMode} />

              <div className="rounded-xl border border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/45 p-3.5">
                <div className="flex items-center gap-3">
                  <ImagePlus className="h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                  <input
                    ref={fileInputRef}
                    id="gal-files"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
                    onChange={(e) => handleSelectFiles(e.target.files)}
                    className="w-full text-xs text-[#12284B]"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#12284B]/65">
                  {uploadMode === 'drive'
                    ? 'Upload up to 15 photos (up to 25 MB each) directly to your 5 TB Google Drive and publish automatically to /gallery.'
                    : 'Upload 1 or up to 15 photos at once. Automatically resized & stored on Cloud Firestore (zero paid Storage required).'}
                </p>

                {stagedFiles.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {stagedFiles.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative overflow-hidden rounded-lg border border-[#438BC4]/30 bg-white"
                      >
                        <div className="relative aspect-[4/3] w-full bg-[#12284B]">
                          <Image
                            src={item.previewUrl}
                            alt={item.file.name}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveStaged(idx)}
                          aria-label={`Remove ${item.file.name}`}
                          className="absolute right-1 top-1 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#12284B]/80 text-white hover:bg-red-700"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {uploadProgress !== null && (
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-[#12284B]">
                      <span>{uploadStatusText ?? 'Uploading photos...'}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#438BC4]/20">
                      <div
                        className="h-full bg-[#0055A0] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Optimizing & Adding to Gallery...' : 'Add Photo(s) to Live Gallery'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Published Gallery Photos Grid */}
      <Card className="lg:col-span-7">
        <CardHeader className="border-b border-[#438BC4]/15">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="font-editorial text-xl">
                Staff-Added Gallery Photos ({filteredPhotos.length})
              </CardTitle>
              <Link
                href="/gallery"
                className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#0055A0] hover:underline"
              >
                <span>Open Public /gallery Page</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <select
                aria-label="Filter gallery by section"
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value as 'all' | GallerySectionId)}
                className="h-9 w-full rounded-lg border border-[#438BC4]/35 bg-white px-2.5 text-xs font-semibold text-[#12284B] sm:w-auto"
              >
                <option value="all">All Sections</option>
                {GALLERY_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.tabLabel}
                  </option>
                ))}
              </select>
              <div className="relative w-full min-w-0 sm:w-48">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#438BC4]"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search gallery..."
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {filteredPhotos.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#12284B]/70">
              No custom gallery photos uploaded yet. Use the form on the left to add images directly
              to the Website Gallery.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredPhotos.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-[#438BC4]/25 bg-white shadow-xs"
                >
                  <div className="relative h-44 w-full bg-[#12284B]">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between space-y-2 p-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <Badge variant="clouds" className="text-[10px]">
                          {getGalleryCategoryLabel(item.category)}
                        </Badge>
                        {item.fileSizeBytes && (
                          <span className="text-[10px] font-semibold text-[#0055A0]">
                            {formatFileSize(item.fileSizeBytes)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold leading-snug text-[#12284B]">{item.title}</h3>
                      {item.description && (
                        <p className="line-clamp-2 text-[11px] text-[#12284B]/70">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#438BC4]/15 pt-2 text-[10px] text-[#12284B]/60">
                      <span>{formatDateIST(item.publishedAt)}</span>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={item.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-[#0055A0] hover:underline"
                        >
                          Full Size
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete gallery photo ${item.title}`}
                          onClick={() => handleDeletePhoto(item)}
                          className="h-7 w-7 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
