'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  FirebaseEventImageAsset,
  FirebaseEventRecord,
  FirebaseGalleryRecord,
} from '@/lib/firebase/media-content';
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
import { GALLERY_CATEGORY_OPTIONS, type GallerySectionId } from '@/lib/gallery/types';
import type { EventAudience, EventCategory } from '@/types/database';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateIST, formatFileSize } from '@/lib/utils';

interface StagedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

interface StaffEventsStudioProps {
  events: FirebaseEventRecord[];
  onEventsChange: (updater: (prev: FirebaseEventRecord[]) => FirebaseEventRecord[]) => void;
  onSyncedGalleryPhotos: (photos: FirebaseGalleryRecord[]) => void;
}

const EVENT_CATEGORY_OPTIONS: { id: EventCategory; label: string }[] = [
  { id: 'cultural', label: 'Cultural' },
  { id: 'academic', label: 'Academic' },
  { id: 'sports', label: 'Sports' },
  { id: 'ceremony', label: 'Ceremony' },
  { id: 'media', label: 'Media Coverage' },
  { id: 'holiday', label: 'Holiday / Special Day' },
];

const AUDIENCE_OPTIONS: { id: EventAudience; label: string }[] = [
  { id: 'all', label: 'All Students & Parents' },
  { id: 'secondary', label: 'Secondary (Classes V–X)' },
  { id: 'higher_secondary', label: 'Higher Secondary (XI–XII)' },
  { id: 'parents', label: 'Parents & Guardians' },
  { id: 'alumni', label: 'Alumni & Guests' },
];

function getTodayDateInput(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function StaffEventsStudio({
  events,
  onEventsChange,
  onSyncedGalleryPhotos,
}: StaffEventsStudioProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stagedUrlsRef = useRef<string[]>([]);

  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [category, setCategory] = useState<EventCategory>('cultural');
  const [audience, setAudience] = useState<EventAudience>('all');
  const [eventDate, setEventDate] = useState(getTodayDateInput);
  const [location, setLocation] = useState('Jadavpur Vidyapith Main Campus');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionBn, setDescriptionBn] = useState('');
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [uploadMode, setUploadMode] = useState<UploadDestinationMode>('drive');
  const [coverIndex, setCoverIndex] = useState(0);
  const [alsoAddToGallery, setAlsoAddToGallery] = useState(true);
  const [galleryCategory, setGalleryCategory] = useState<GallerySectionId>('campus_events');

  const [submitting, setSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | EventCategory>('all');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    stagedUrlsRef.current = stagedPhotos.map((p) => p.previewUrl);
  }, [stagedPhotos]);

  useEffect(() => {
    return () => {
      for (const url of stagedUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) {
        return false;
      }
      if (q) {
        const hay = [
          item.titleEn,
          item.titleBn ?? '',
          item.descriptionEn,
          item.location ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, filterCategory, searchQuery]);

  function handleSelectFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setStatusMessage(null);

    const nextItems: StagedPhoto[] = [];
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
          text: `"${file.name}" exceeds the ${uploadMode === 'drive' ? '25 MB Drive' : '15 MB raw'} input limit.`,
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
      setStagedPhotos((prev) => [...prev, ...nextItems].slice(0, 12));
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRemoveStaged(index: number) {
    setStagedPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      const updated = prev.filter((_, idx) => idx !== index);
      if (coverIndex >= updated.length) {
        setCoverIndex(Math.max(0, updated.length - 1));
      } else if (index < coverIndex) {
        setCoverIndex((c) => Math.max(0, c - 1));
      }
      return updated;
    });
  }

  async function handlePublishEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);

    if (stagedPhotos.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Please select at least one event photo before publishing.',
      });
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      const uploadedAssets: FirebaseEventImageAsset[] = [];

      for (let i = 0; i < stagedPhotos.length; i += 1) {
        const staged = stagedPhotos[i];
        if (uploadMode === 'drive') {
          setUploadStatusText(
            `Uploading photo ${i + 1} of ${stagedPhotos.length} to 5 TB Google Drive...`
          );
          const driveAsset = await uploadFileToGoogleDrive(staged.file, 'events', (pct) => {
            const overall = Math.round(((i + pct / 100) / stagedPhotos.length) * 100);
            setUploadProgress(overall);
          });
          uploadedAssets.push({
            imageUrl: driveAsset.imageUrl,
            storagePath: driveAsset.storagePath,
            fileName: driveAsset.fileName,
            fileSizeBytes: driveAsset.fileSizeBytes,
          });
        } else {
          setUploadStatusText(
            `Optimizing & uploading photo ${i + 1} of ${stagedPhotos.length} for Spark free plan...`
          );
          const asset = await uploadImageToFirestoreChunks(staged.file, (pct) => {
            const overall = Math.round(((i + pct / 100) / stagedPhotos.length) * 100);
            setUploadProgress(overall);
          });
          uploadedAssets.push({
            imageUrl: asset.imageUrl,
            storagePath: asset.storagePath,
            fileName: asset.fileName,
            fileSizeBytes: asset.fileSizeBytes,
          });
        }
      }

      setUploadStatusText('Publishing event to website...');
      const coverAsset = uploadedAssets[coverIndex] ?? uploadedAssets[0];
      const startsAtIso = eventDate
        ? new Date(`${eventDate}T09:00:00+05:30`).toISOString()
        : new Date().toISOString();

      const res = await fetch('/api/firebase/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titleEn: titleEn.trim(),
          titleBn: titleBn.trim() || null,
          descriptionEn: descriptionEn.trim(),
          descriptionBn: descriptionBn.trim() || null,
          category,
          audience,
          startsAt: startsAtIso,
          location: location.trim() || 'Jadavpur Vidyapith Main Campus',
          coverImageUrl: coverAsset.imageUrl,
          galleryImages: uploadedAssets,
          isFeatured: true,
          alsoAddToGallery,
          galleryCategory,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        event?: FirebaseEventRecord;
        syncedGalleryPhotos?: FirebaseGalleryRecord[];
        error?: string;
      };

      if (!res.ok || !data.ok || !data.event) {
        throw new Error(data.error ?? 'Failed to publish event.');
      }

      onEventsChange((prev) => [data.event!, ...prev]);
      if (data.syncedGalleryPhotos && data.syncedGalleryPhotos.length > 0) {
        onSyncedGalleryPhotos(data.syncedGalleryPhotos);
      }

      for (const item of stagedPhotos) {
        URL.revokeObjectURL(item.previewUrl);
      }
      setTitleEn('');
      setTitleBn('');
      setDescriptionEn('');
      setDescriptionBn('');
      setStagedPhotos([]);
      setCoverIndex(0);

      setStatusMessage({
        type: 'success',
        text: alsoAddToGallery
          ? `Event published to /events and ${uploadedAssets.length} photo(s) added to /gallery!`
          : 'Event published live to /events and the Homepage Events Strip!',
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unexpected error publishing event.',
      });
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
      setUploadStatusText(null);
    }
  }

  async function handleDeleteEvent(item: FirebaseEventRecord) {
    const confirmed = window.confirm(
      `Delete event "${item.titleEn}"? Any image chunks not referenced in Gallery will also be freed from Firestore.`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/firebase/events/${item.id}`, { method: 'DELETE' });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (res.ok && data.ok) {
      for (const img of item.galleryImages) {
        void deleteClientGoogleDriveFile(img.storagePath);
      }
      onEventsChange((prev) => prev.filter((ev) => ev.id !== item.id));
      router.refresh();
    } else {
      setStatusMessage({ type: 'error', text: data.error ?? 'Failed to delete event.' });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Event Publish Form */}
      <Card className="lg:col-span-5">
        <CardHeader className="rounded-t-2xl border-b border-[#438BC4]/15 bg-[#FFF8E7]/70">
          <CardTitle className="font-editorial text-xl">
            Add Event with Photos &amp; Description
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

          <form onSubmit={handlePublishEvent} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ev-title">Event Title (English) *</Label>
              <Input
                id="ev-title"
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g., Annual Science Exhibition 2026"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev-title-bn">Event Title (বাংলা — Optional)</Label>
              <Input
                id="ev-title-bn"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                placeholder="বাংলা শিরোনাম লিখুন"
                className="font-bengali"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-category">Category *</Label>
                <select
                  id="ev-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventCategory)}
                  className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
                >
                  {EVENT_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-date">Event Date *</Label>
                <Input
                  id="ev-date"
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ev-location">Venue / Channel</Label>
                <Input
                  id="ev-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Room 308 Ananda Parisar"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-audience">Audience</Label>
                <select
                  id="ev-audience"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as EventAudience)}
                  className="h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 text-sm font-semibold text-[#12284B]"
                >
                  {AUDIENCE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev-desc">Event Description *</Label>
              <Textarea
                id="ev-desc"
                required
                rows={4}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                placeholder="Write highlights, winners, chief guests, or programme summary..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev-desc-bn">Event Description (বাংলা — Optional)</Label>
              <Textarea
                id="ev-desc-bn"
                rows={3}
                value={descriptionBn}
                onChange={(e) => setDescriptionBn(e.target.value)}
                placeholder="অনুষ্ঠানের সংক্ষিপ্ত বিবরণ বাংলায় লিখুন..."
                className="font-bengali"
              />
            </div>

            {/* Multiple Photo Picker */}
            <div className="space-y-2">
              <Label htmlFor="ev-photos">
                Event Photos * (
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
                    id="ev-photos"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
                    onChange={(e) => handleSelectFiles(e.target.files)}
                    className="w-full text-xs text-[#12284B]"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#12284B]/65">
                  {uploadMode === 'drive'
                    ? 'Select 1 to 12 photos (up to 25 MB each). Uploads straight into Google Drive and links automatically on the website.'
                    : 'Select 1 to 12 photos. Large camera photos are resized cleanly before saving to Firestore.'}
                </p>

                {stagedPhotos.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {stagedPhotos.map((photo, idx) => {
                      const isCover = idx === coverIndex;
                      return (
                        <div
                          key={photo.id}
                          className={`group relative overflow-hidden rounded-lg border ${
                            isCover
                              ? 'border-[#0055A0] ring-2 ring-[#0055A0]/30'
                              : 'border-[#438BC4]/30'
                          } bg-white`}
                        >
                          <div className="relative aspect-[4/3] w-full bg-[#12284B]">
                            <Image
                              src={photo.previewUrl}
                              alt={photo.file.name}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1 px-1.5 py-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => setCoverIndex(idx)}
                              className={`inline-flex items-center gap-0.5 font-bold cursor-pointer ${
                                isCover ? 'text-[#0055A0]' : 'text-[#12284B]/60 hover:text-[#0055A0]'
                              }`}
                            >
                              <Star className="h-2.5 w-2.5" aria-hidden="true" />
                              <span>{isCover ? 'Cover' : 'Set Cover'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStaged(idx)}
                              aria-label={`Remove ${photo.file.name}`}
                              className="text-red-600 hover:text-red-800 cursor-pointer"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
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

            <div className="space-y-2 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#12284B]">
                <input
                  type="checkbox"
                  checked={alsoAddToGallery}
                  onChange={(e) => setAlsoAddToGallery(e.target.checked)}
                  className="h-4 w-4 accent-[#0055A0]"
                />
                <span>Also add these photos directly to Website Gallery (/gallery)</span>
              </label>

              {alsoAddToGallery && (
                <div className="pl-6">
                  <select
                    aria-label="Gallery category for synced photos"
                    value={galleryCategory}
                    onChange={(e) => setGalleryCategory(e.target.value as GallerySectionId)}
                    className="h-9 w-full rounded-lg border border-[#438BC4]/40 bg-white px-2.5 text-xs font-semibold text-[#12284B]"
                  >
                    {GALLERY_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        Gallery Section: {opt.tabLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Optimizing & Publishing Event...' : 'Publish Event to Website'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Published Events List */}
      <Card className="lg:col-span-7">
        <CardHeader className="border-b border-[#438BC4]/15">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="font-editorial text-xl">
                Published Website Events ({filteredEvents.length})
              </CardTitle>
              <Link
                href="/events"
                className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#0055A0] hover:underline"
              >
                <span>Open Public /events Page</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <select
                aria-label="Filter events by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as 'all' | EventCategory)}
                className="h-9 w-full rounded-lg border border-[#438BC4]/35 bg-white px-2.5 text-xs font-semibold text-[#12284B] sm:w-auto"
              >
                <option value="all">All Categories</option>
                {EVENT_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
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
                  placeholder="Search events..."
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="divide-y divide-[#438BC4]/15 p-6">
          {filteredEvents.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#12284B]/70">
              No staff-published events yet. Add photos and description on the left to publish directly
              to the Events &amp; Homepage sections.
            </div>
          ) : (
            filteredEvents.map((item) => {
              const totalBytes = item.galleryImages.reduce(
                (acc, img) => acc + (img.fileSizeBytes ?? 0),
                0
              );
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                >
                  <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-[#438BC4]/25 bg-[#12284B] sm:w-40">
                    <Image
                      src={item.coverImageUrl}
                      alt={item.titleEn}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="sky" className="uppercase text-[10px]">
                        {item.category}
                      </Badge>
                      <Badge variant="clouds" className="text-[10px]">
                        {item.galleryImages.length} Photo{item.galleryImages.length === 1 ? '' : 's'}
                        {totalBytes > 0 ? ` • ${formatFileSize(totalBytes)}` : ''}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-[#12284B]/65">
                        <CalendarDays className="h-3 w-3 text-[#438BC4]" aria-hidden="true" />
                        {formatDateIST(item.startsAt)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#12284B]">{item.titleEn}</h3>
                    {item.titleBn && (
                      <p className="font-bengali text-xs font-medium text-[#0055A0]">
                        {item.titleBn}
                      </p>
                    )}
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#12284B]/80">
                      {item.descriptionEn}
                    </p>
                    <p className="text-[11px] text-[#12284B]/55">
                      Posted by {item.authorRole === 'headmaster' ? 'Headmaster' : 'Admin'} (
                      {item.authorEmail})
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      href={`/events/${item.slug}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#438BC4]/35 bg-[#FFF8E7] px-2.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete event ${item.titleEn}`}
                      onClick={() => handleDeleteEvent(item)}
                      className="h-8 w-8 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
