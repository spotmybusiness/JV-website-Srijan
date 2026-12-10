'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  FileUp,
  HeartHandshake,
  Home,
  ImagePlus,
  LayoutGrid,
  LogOut,
  Megaphone,
  Pin,
  PinOff,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase/client';
import type { FirebaseVerifiedUser } from '@/lib/firebase/auth-server';
import type { FirebaseNoticeRecord } from '@/lib/firebase/notices';
import type {
  FirebaseEventImageAsset,
  FirebaseEventRecord,
  FirebaseGalleryRecord,
} from '@/lib/firebase/media-content';
import type {
  FirebaseAlumniApplicationRecord,
  FirebaseDonationConfirmationRecord,
} from '@/lib/firebase/alumni-donations';
import {
  isSupportedImageFile,
  MAX_RAW_IMAGE_BYTES,
  uploadImageToFirestoreChunks,
} from '@/lib/firebase/media-utils';
import {
  deleteClientGoogleDriveFile,
  uploadFileToGoogleDrive,
  useDriveConnection,
} from '@/lib/drive/client';
import {
  FIREBASE_NOTICE_SECTIONS,
  getFirebaseSectionMeta,
  type FirebaseNoticeSectionId,
} from '@/lib/firebase/sections';
import { StaffPwaInstallManager } from '@/components/staff-portal/StaffPwaInstallManager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { formatDateIST, formatDateTimeIST, formatFileSize } from '@/lib/utils';
import type { AlumniRequestStatus, DonationConfirmationStatus, EventCategory } from '@/types/database';

type AppWindow = 'home' | 'notice' | 'event' | 'approvals' | 'manage';

interface HeadmasterMobileConsoleProps {
  user: FirebaseVerifiedUser;
  notices: FirebaseNoticeRecord[];
  events: FirebaseEventRecord[];
  alumniRequests: FirebaseAlumniApplicationRecord[];
  donationConfirmations: FirebaseDonationConfirmationRecord[];
  onSwitchToFullStudio: () => void;
  onNoticeCreated: (notice: FirebaseNoticeRecord) => void;
  onNoticeUpdated: (id: string, patch: Partial<FirebaseNoticeRecord>) => void;
  onNoticeDeleted: (id: string) => void;
  onEventCreated: (event: FirebaseEventRecord, syncedGallery?: FirebaseGalleryRecord[]) => void;
  onEventDeleted: (id: string) => void;
  onAlumniUpdated: (record: FirebaseAlumniApplicationRecord) => void;
  onDonationUpdated: (record: FirebaseDonationConfirmationRecord) => void;
}

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_DRIVE_PDF_BYTES = 150 * 1024 * 1024;
const CHUNK_SIZE_BYTES = 500 * 1024;

function getTodayIstDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getDefaultScheduleDateTime(): string {
  const plusOne = new Date(Date.now() + 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(plusOne);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

export function HeadmasterMobileConsole({
  user,
  notices,
  events,
  alumniRequests,
  donationConfirmations,
  onSwitchToFullStudio,
  onNoticeCreated,
  onNoticeUpdated,
  onNoticeDeleted,
  onEventCreated,
  onEventDeleted,
  onAlumniUpdated,
  onDonationUpdated,
}: HeadmasterMobileConsoleProps) {
  const router = useRouter();
  const noticePdfRef = useRef<HTMLInputElement>(null);
  const eventPhotoRef = useRef<HTMLInputElement>(null);

  const [activeWindow, setActiveWindow] = useState<AppWindow>('home');
  const drive = useDriveConnection();
  const driveConnected = drive.status === 'connected';

  // Notice Composer State
  const [noticeSection, setNoticeSection] = useState<FirebaseNoticeSectionId>('general-notice');
  const [customNoticeType, setCustomNoticeType] = useState('');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeDesc, setNoticeDesc] = useState('');
  const [noticePdf, setNoticePdf] = useState<File | null>(null);
  const [rollOnTop, setRollOnTop] = useState(true);
  const [pinToBoard, setPinToBoard] = useState(false);
  const [showMoreNoticeOptions, setShowMoreNoticeOptions] = useState(false);
  const [pubDate, setPubDate] = useState(() => getTodayIstDate());
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledFor, setScheduledFor] = useState(() => getDefaultScheduleDateTime());
  const [noticeTitleBn, setNoticeTitleBn] = useState('');
  const [noticeDescBn, setNoticeDescBn] = useState('');
  const [noticeBusy, setNoticeBusy] = useState(false);
  const [noticeProgress, setNoticeProgress] = useState<number | null>(null);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [noticeSuccessText, setNoticeSuccessText] = useState<string | null>(null);

  // Event Composer State
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(() => getTodayIstDate());
  const [eventCategory, setEventCategory] = useState<EventCategory>('cultural');
  const [eventLocation, setEventLocation] = useState('Jadavpur Vidyapith Main Campus');
  const [eventDesc, setEventDesc] = useState('');
  const [stagedPhotos, setStagedPhotos] = useState<{ id: string; file: File; previewUrl: string }[]>([]);
  const [eventBusy, setEventBusy] = useState(false);
  const [eventProgress, setEventProgress] = useState<number | null>(null);
  const [eventError, setEventError] = useState<string | null>(null);
  const [eventSuccessText, setEventSuccessText] = useState<string | null>(null);

  // Approvals & Manage State
  const [approvalsTab, setApprovalsTab] = useState<'alumni' | 'donations'>('alumni');
  const [manageTab, setManageTab] = useState<'notices' | 'events'>('notices');
  const [noticeSort, setNoticeSort] = useState<'newest' | 'oldest'>('newest');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const pendingAlumni = useMemo(
    () => alumniRequests.filter((a) => a.status === 'pending'),
    [alumniRequests]
  );
  const pendingDonations = useMemo(
    () => donationConfirmations.filter((d) => d.status === 'pending'),
    [donationConfirmations]
  );
  const totalPendingCount = pendingAlumni.length + pendingDonations.length;

  const sortedNotices = useMemo(() => {
    return [...notices].sort((a, b) => {
      const tA = new Date(a.publishedAt).getTime();
      const tB = new Date(b.publishedAt).getTime();
      return noticeSort === 'oldest' ? tA - tB : tB - tA;
    });
  }, [notices, noticeSort]);

  function openWindow(win: AppWindow) {
    setActiveWindow(win);
    setNoticeSuccessText(null);
    setEventSuccessText(null);
    setNoticeError(null);
    setEventError(null);
    setActionFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function uploadPdfToFirestore(
    file: File
  ): Promise<{ pdfUrl: string; storagePath: string; fileName: string; fileSizeBytes: number }> {
    const fileId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));
    let finalPdfUrl = `/api/firebase/pdf/${fileId}`;

    for (let index = 0; index < totalChunks; index += 1) {
      const start = index * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const form = new FormData();
      form.append('fileId', fileId);
      form.append('chunkIndex', String(index));
      form.append('totalChunks', String(totalChunks));
      form.append('fileName', file.name);
      form.append('fileSizeBytes', String(file.size));
      form.append('chunk', file.slice(start, end, 'application/pdf'), file.name);

      const res = await fetch('/api/firebase/pdf/chunk', { method: 'POST', body: form });
      const data = (await res.json()) as { ok: boolean; pdfUrl?: string; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error ?? 'PDF upload failed.');
      }
      if (data.pdfUrl) finalPdfUrl = data.pdfUrl;
      setNoticeProgress(Math.round(((index + 1) / totalChunks) * 100));
    }

    return {
      pdfUrl: finalPdfUrl,
      storagePath: `firestore-pdf:${fileId}`,
      fileName: file.name,
      fileSizeBytes: file.size,
    };
  }

  async function handlePublishNotice(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNoticeError(null);

    if (!noticePdf && !noticeDesc.trim()) {
      setNoticeError('Please write a notice message OR select a PDF document.');
      return;
    }
    if (noticeSection === 'other' && customNoticeType.trim().length < 2) {
      setNoticeError('Please type the name of the custom notice type.');
      return;
    }

    if (noticePdf) {
      if (noticePdf.type !== 'application/pdf' && !noticePdf.name.toLowerCase().endsWith('.pdf')) {
        setNoticeError('Please choose a PDF file (.pdf).');
        return;
      }
      const limit = driveConnected ? MAX_DRIVE_PDF_BYTES : MAX_PDF_BYTES;
      if (noticePdf.size > limit) {
        setNoticeError(
          driveConnected
            ? 'PDF is larger than 150 MB.'
            : 'PDF is over 10 MB. Connect Google Drive in Full View for larger PDFs.'
        );
        return;
      }
    }

    setNoticeBusy(true);
    setNoticeProgress(noticePdf ? 0 : null);

    try {
      let uploaded: {
        pdfUrl: string;
        storagePath: string | null;
        fileName: string | null;
        fileSizeBytes: number | null;
      } | null = null;

      if (noticePdf) {
        if (driveConnected) {
          const driveAsset = await uploadFileToGoogleDrive(noticePdf, 'notices', (pct) =>
            setNoticeProgress(pct)
          );
          uploaded = {
            pdfUrl: driveAsset.viewUrl,
            storagePath: driveAsset.storagePath,
            fileName: driveAsset.fileName,
            fileSizeBytes: driveAsset.fileSizeBytes,
          };
        } else {
          uploaded = await uploadPdfToFirestore(noticePdf);
        }
      }

      const scheduledForIso =
        scheduleEnabled && scheduledFor ? `${scheduledFor}:00+05:30` : null;
      const todayIst = getTodayIstDate();
      const publishedAtIso = scheduledForIso
        ? scheduledForIso
        : pubDate && pubDate !== todayIst
          ? `${pubDate}T12:00:00+05:30`
          : null;

      const res = await fetch('/api/firebase/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: noticeSection,
          customNoticeType: noticeSection === 'other' ? customNoticeType.trim() : null,
          title: noticeTitle.trim(),
          titleBn: noticeTitleBn.trim() || null,
          description: noticeDesc.trim() || null,
          descriptionBn: noticeDescBn.trim() || null,
          pdfUrl: uploaded?.pdfUrl ?? null,
          storagePath: uploaded?.storagePath ?? null,
          fileName: uploaded?.fileName ?? null,
          fileSizeBytes: uploaded?.fileSizeBytes ?? null,
          isPinned: pinToBoard,
          showInTicker: rollOnTop,
          publishedAt: publishedAtIso,
          scheduledFor: scheduledForIso,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        notice?: FirebaseNoticeRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.notice) {
        throw new Error(data.error ?? 'Could not publish notice.');
      }

      onNoticeCreated(data.notice);
      setNoticeTitle('');
      setNoticeDesc('');
      setNoticeTitleBn('');
      setNoticeDescBn('');
      setCustomNoticeType('');
      setNoticePdf(null);
      setPinToBoard(false);
      setRollOnTop(true);
      setScheduleEnabled(false);
      setPubDate(getTodayIstDate());
      if (noticePdfRef.current) noticePdfRef.current.value = '';

      setNoticeSuccessText(
        scheduleEnabled && scheduledForIso
          ? `Notice scheduled for ${formatDateTimeIST(scheduledForIso)} IST.`
          : 'Your notice is now live on the school website!'
      );
      router.refresh();
    } catch (err) {
      setNoticeError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setNoticeBusy(false);
      setNoticeProgress(null);
    }
  }

  function handleSelectEventPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    setEventError(null);
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;

    const next: { id: string; file: File; previewUrl: string }[] = [];
    for (const file of picked) {
      if (!isSupportedImageFile(file)) {
        setEventError('Only photo files (JPG, PNG, WebP) are supported.');
        continue;
      }
      if (file.size > MAX_RAW_IMAGE_BYTES) {
        setEventError('Each photo must be under 15 MB.');
        continue;
      }
      next.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }
    setStagedPhotos((prev) => [...prev, ...next].slice(0, 12));
    if (eventPhotoRef.current) eventPhotoRef.current.value = '';
  }

  async function handlePublishEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEventError(null);

    if (eventTitle.trim().length < 3) {
      setEventError('Please write an Event Title.');
      return;
    }
    if (eventDesc.trim().length < 10) {
      setEventError('Please write a short Event Description (at least 10 characters).');
      return;
    }
    if (stagedPhotos.length === 0) {
      setEventError('Please choose at least 1 event photo from your phone.');
      return;
    }

    setEventBusy(true);
    setEventProgress(0);

    try {
      const uploadedAssets: FirebaseEventImageAsset[] = [];
      for (let i = 0; i < stagedPhotos.length; i += 1) {
        const staged = stagedPhotos[i];
        if (driveConnected) {
          const driveAsset = await uploadFileToGoogleDrive(staged.file, 'events', (pct) => {
            setEventProgress(Math.round(((i + pct / 100) / stagedPhotos.length) * 100));
          });
          uploadedAssets.push({
            imageUrl: driveAsset.imageUrl,
            storagePath: driveAsset.storagePath,
            fileName: driveAsset.fileName,
            fileSizeBytes: driveAsset.fileSizeBytes,
          });
        } else {
          const asset = await uploadImageToFirestoreChunks(staged.file, (pct) => {
            setEventProgress(Math.round(((i + pct / 100) / stagedPhotos.length) * 100));
          });
          uploadedAssets.push({
            imageUrl: asset.imageUrl,
            storagePath: asset.storagePath,
            fileName: asset.fileName,
            fileSizeBytes: asset.fileSizeBytes,
          });
        }
      }

      const startsAtIso = eventDate
        ? new Date(`${eventDate}T09:00:00+05:30`).toISOString()
        : new Date().toISOString();

      const res = await fetch('/api/firebase/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titleEn: eventTitle.trim(),
          descriptionEn: eventDesc.trim(),
          category: eventCategory,
          audience: 'all',
          startsAt: startsAtIso,
          location: eventLocation.trim() || 'Jadavpur Vidyapith Main Campus',
          coverImageUrl: uploadedAssets[0].imageUrl,
          galleryImages: uploadedAssets,
          isFeatured: true,
          alsoAddToGallery: true,
          galleryCategory: 'campus_events',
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

      onEventCreated(data.event, data.syncedGalleryPhotos);
      for (const p of stagedPhotos) {
        URL.revokeObjectURL(p.previewUrl);
      }
      setEventTitle('');
      setEventDesc('');
      setEventDate(getTodayIstDate());
      setStagedPhotos([]);
      setEventSuccessText('Your event & photos are now live on the website!');
      router.refresh();
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setEventBusy(false);
      setEventProgress(null);
    }
  }

  async function handleAlumniDecision(
    item: FirebaseAlumniApplicationRecord,
    nextStatus: AlumniRequestStatus
  ) {
    setActionBusyId(item.id);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/staff/alumni/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        record?: FirebaseAlumniApplicationRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error ?? 'Could not update request.');
      }
      onAlumniUpdated(data.record);
      setActionFeedback(
        nextStatus === 'approved'
          ? `Approved! ${item.fullName} is now listed in Membership Records.`
          : `Marked ${item.fullName} as rejected.`
      );
      router.refresh();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleDonationDecision(
    item: FirebaseDonationConfirmationRecord,
    nextStatus: DonationConfirmationStatus
  ) {
    setActionBusyId(item.id);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/staff/donations/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        record?: FirebaseDonationConfirmationRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error ?? 'Could not update payment.');
      }
      onDonationUpdated(data.record);
      setActionFeedback(
        nextStatus === 'verified'
          ? `Payment ${item.confirmationCode} verified!`
          : `Payment ${item.confirmationCode} marked rejected.`
      );
      router.refresh();
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleToggleNoticeProp(
    item: FirebaseNoticeRecord,
    field: 'isPinned' | 'showInTicker'
  ) {
    const nextValue = !item[field];
    setActionBusyId(item.id);
    try {
      const res = await fetch(`/api/firebase/notices/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: nextValue }),
      });
      if (res.ok) {
        onNoticeUpdated(item.id, { [field]: nextValue });
        router.refresh();
      }
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleDeleteNotice(item: FirebaseNoticeRecord) {
    if (!window.confirm(`Delete notice "${item.title}"?`)) return;
    setActionBusyId(item.id);
    try {
      const res = await fetch(`/api/firebase/notices/${item.id}`, { method: 'DELETE' });
      if (res.ok) {
        void deleteClientGoogleDriveFile(item.storagePath);
        onNoticeDeleted(item.id);
        router.refresh();
      }
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleDeleteEvent(item: FirebaseEventRecord) {
    if (!window.confirm(`Delete event "${item.titleEn}"?`)) return;
    setActionBusyId(item.id);
    try {
      const res = await fetch(`/api/firebase/events/${item.id}`, { method: 'DELETE' });
      if (res.ok) {
        for (const img of item.galleryImages) {
          void deleteClientGoogleDriveFile(img.storagePath);
        }
        onEventDeleted(item.id);
        router.refresh();
      }
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(getFirebaseAuth());
    } catch {
      // Ignore client signout failure
    }
    await fetch('/api/firebase/auth/session', { method: 'DELETE' });
    router.push('/staff-portal');
    router.refresh();
  }

  const classSections = FIREBASE_NOTICE_SECTIONS.filter((s) => s.group === 'classes');
  const institutionalSections = FIREBASE_NOTICE_SECTIONS.filter(
    (s) => s.group === 'institutional'
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Clean Mobile-App Header */}
      <header className="sticky top-0 z-30 border-b border-[#438BC4]/30 bg-[#12284B] text-white shadow-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/pwa/staff-icon-192.png?v=1"
              alt="Headmaster Console"
              className="h-10 w-10 shrink-0 rounded-xl border border-white/25 bg-white object-contain"
            />
            <div className="min-w-0">
              <p className="truncate font-editorial text-lg font-bold leading-tight">
                {user.role === 'headmaster' ? 'Headmaster Console' : 'Admin Console'}
              </p>
              <p className="truncate text-xs text-[#8CC1E9]">{user.name}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToFullStudio}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 text-xs font-bold text-[#FFF8E7] hover:bg-white/20"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Full View</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 px-2.5 text-xs font-bold text-white hover:bg-white/15"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-5 px-4 pt-5">
        <StaffPwaInstallManager variant="dashboard" />

        {/* WINDOW 1: HOME LAUNCHER */}
        {activeWindow === 'home' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#438BC4]/30 bg-[#FFF8E7] p-5 text-[#12284B] shadow-xs">
              <p className="text-xs font-bold uppercase tracking-widest text-[#0055A0]">
                Jadavpur Vidyapith • Today: {formatDateIST(new Date().toISOString())}
              </p>
              <h1 className="mt-1 font-editorial text-2xl font-bold">
                Namaskar, {user.name.split(' ')[0]}
              </h1>
              <p className="mt-1 text-sm text-[#12284B]/80">
                Choose any button below to post a Notice, post an Event, or approve requests.
              </p>
            </div>

            {totalPendingCount > 0 && (
              <div className="rounded-2xl border-2 border-red-400 bg-red-600 p-5 text-white shadow-md">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-white animate-pulse"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-base font-bold">
                        {totalPendingCount} Request{totalPendingCount === 1 ? '' : 's'} Waiting for
                        Approval
                      </p>
                      <p className="mt-0.5 text-sm text-red-100">
                        {pendingAlumni.length} Alumni Registration
                        {pendingAlumni.length === 1 ? '' : 's'} • {pendingDonations.length}{' '}
                        Donation Confirmation{pendingDonations.length === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => openWindow('approvals')}
                    className="h-11 shrink-0 bg-white px-5 text-sm font-bold text-red-700 hover:bg-red-50"
                  >
                    <span>Review Now</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            {/* Big Senior-Friendly Action Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => openWindow('notice')}
                className="flex min-h-[144px] cursor-pointer flex-col justify-between rounded-2xl bg-[#0055A0] p-6 text-left text-white shadow-md transition-transform active:scale-[0.99] hover:bg-[#12284B]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                    <Megaphone className="h-6 w-6 text-[#FFF8E7]" aria-hidden="true" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-[#8CC1E9]" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <h2 className="font-editorial text-xl font-bold">1. Post a Notice</h2>
                  <p className="mt-1 text-sm text-white/90">
                    Write circular message or upload PDF file
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openWindow('event')}
                className="flex min-h-[144px] cursor-pointer flex-col justify-between rounded-2xl bg-[#12284B] p-6 text-left text-white shadow-md transition-transform active:scale-[0.99] hover:bg-[#0055A0]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                    <CalendarDays className="h-6 w-6 text-[#8CC1E9]" aria-hidden="true" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-[#8CC1E9]" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <h2 className="font-editorial text-xl font-bold">2. Post an Event</h2>
                  <p className="mt-1 text-sm text-[#FFF8E7]/90">
                    Add campus celebration, date &amp; photos
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openWindow('approvals')}
                className={`flex min-h-[144px] cursor-pointer flex-col justify-between rounded-2xl border-2 p-6 text-left shadow-sm transition-transform active:scale-[0.99] ${
                  totalPendingCount > 0
                    ? 'border-red-400 bg-red-50 text-[#12284B] hover:border-red-600'
                    : 'border-[#438BC4]/35 bg-white text-[#12284B] hover:border-[#0055A0]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                      totalPendingCount > 0
                        ? 'bg-red-600 text-white'
                        : 'bg-[#0055A0]/10 text-[#0055A0]'
                    }`}
                  >
                    <Users className="h-6 w-6" aria-hidden="true" />
                  </div>
                  {totalPendingCount > 0 ? (
                    <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
                      {totalPendingCount} Pending
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      All Clear
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <h2 className="font-editorial text-xl font-bold">3. Pending Requests</h2>
                  <p className="mt-1 text-sm text-[#12284B]/80">
                    Approve Alumni ({pendingAlumni.length}) &amp; Donations ({pendingDonations.length})
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openWindow('manage')}
                className="flex min-h-[144px] cursor-pointer flex-col justify-between rounded-2xl border-2 border-[#438BC4]/35 bg-[#FFF8E7]/75 p-6 text-left text-[#12284B] shadow-sm transition-transform active:scale-[0.99] hover:border-[#0055A0]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#0055A0] shadow-xs">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-[#0055A0]" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <h2 className="font-editorial text-xl font-bold">4. Posted Items</h2>
                  <p className="mt-1 text-sm text-[#12284B]/80">
                    View or remove {notices.length} notices &amp; {events.length} events
                  </p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* WINDOW 2: DEDICATED NOTICE POSTING WINDOW */}
        {activeWindow === 'notice' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => openWindow('home')}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#438BC4]/40 bg-white px-4 text-sm font-bold text-[#12284B] shadow-xs hover:bg-[#FFF8E7]"
            >
              <ArrowLeft className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>Back to Home</span>
            </button>

            {noticeSuccessText ? (
              <div className="space-y-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 text-center text-emerald-950 shadow-sm">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" aria-hidden="true" />
                <h2 className="font-editorial text-2xl font-bold">Notice Published!</h2>
                <p className="text-base">{noticeSuccessText}</p>
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    onClick={() => setNoticeSuccessText(null)}
                    className="h-12 bg-[#0055A0] text-base font-bold text-white"
                  >
                    Post Another Notice
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openWindow('home')}
                    className="h-12 text-base font-bold"
                  >
                    Go Back Home
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handlePublishNotice}
                className="space-y-5 rounded-2xl border border-[#438BC4]/30 bg-white p-5 shadow-sm sm:p-6"
              >
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
                    Post a New Notice
                  </h2>
                  <p className="text-sm text-[#12284B]/75">
                    Fill the simple steps below and tap Publish Notice.
                  </p>
                </div>

                {noticeError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-semibold text-red-900"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{noticeError}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="hm-notice-section" className="text-sm font-bold">
                    1. Select Notice Section *
                  </Label>
                  <select
                    id="hm-notice-section"
                    value={noticeSection}
                    onChange={(e) => setNoticeSection(e.target.value as FirebaseNoticeSectionId)}
                    className="h-12 w-full rounded-xl border border-[#438BC4]/45 bg-white px-3.5 text-base font-semibold text-[#12284B]"
                  >
                    <optgroup label="Institutional Notices">
                      {institutionalSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.label} ({sec.labelBn})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Class-Wise (V–XII)">
                      {classSections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {noticeSection === 'other' && (
                  <div className="space-y-2 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/60 p-4">
                    <Label htmlFor="hm-custom-type" className="text-sm font-bold">
                      Write Custom Notice Type *
                    </Label>
                    <Input
                      id="hm-custom-type"
                      required
                      value={customNoticeType}
                      onChange={(e) => setCustomNoticeType(e.target.value)}
                      placeholder="e.g., Sports Day / Guardian Meeting"
                      className="h-12 text-base"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="hm-notice-title" className="text-sm font-bold">
                    2. Notice Headline / Title *
                  </Label>
                  <Input
                    id="hm-notice-title"
                    required
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="e.g., Holiday Notice for Puja Vacation"
                    className="h-12 text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hm-notice-desc" className="text-sm font-bold">
                    3. Notice Message / Description
                  </Label>
                  <Textarea
                    id="hm-notice-desc"
                    rows={4}
                    value={noticeDesc}
                    onChange={(e) => setNoticeDesc(e.target.value)}
                    placeholder="Type full announcement details here..."
                    className="text-base leading-relaxed"
                  />
                </div>

                <div className="space-y-2 rounded-2xl border-2 border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/50 p-4">
                  <Label htmlFor="hm-notice-pdf" className="flex items-center gap-2 text-sm font-bold">
                    <FileUp className="h-5 w-5 text-[#0055A0]" aria-hidden="true" />
                    <span>4. Attach Official PDF (Optional)</span>
                  </Label>
                  <input
                    ref={noticePdfRef}
                    id="hm-notice-pdf"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setNoticePdf(e.target.files?.[0] ?? null)}
                    className="mt-2 w-full text-sm text-[#12284B]"
                  />
                  {noticePdf && (
                    <p className="text-xs font-bold text-[#0055A0]">
                      Selected: {noticePdf.name} ({formatFileSize(noticePdf.size)})
                    </p>
                  )}
                  {noticeProgress !== null && (
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#438BC4]/25">
                      <div
                        className="h-full bg-[#0055A0] transition-all"
                        style={{ width: `${noticeProgress}%` }}
                      />
                    </div>
                  )}
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#438BC4]/35 bg-[#FFF8E7]/70 p-4 text-sm font-bold text-[#12284B]">
                  <input
                    type="checkbox"
                    checked={rollOnTop}
                    onChange={(e) => setRollOnTop(e.target.checked)}
                    className="h-5 w-5 shrink-0 accent-[#0055A0]"
                  />
                  <span>Roll notice &amp; description on top of website</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowMoreNoticeOptions((prev) => !prev)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#438BC4]/30 bg-slate-50 px-4 py-3 text-sm font-bold text-[#0055A0]"
                >
                  <span>More Options (Pin, Date Calendar, Schedule, বাংলা)</span>
                  {showMoreNoticeOptions ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                {showMoreNoticeOptions && (
                  <div className="space-y-4 rounded-xl border border-[#438BC4]/25 bg-slate-50 p-4">
                    <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[#12284B]">
                      <input
                        type="checkbox"
                        checked={pinToBoard}
                        onChange={(e) => setPinToBoard(e.target.checked)}
                        className="h-5 w-5 accent-[#0055A0]"
                      />
                      <span>Pin notice to top of Notice Board</span>
                    </label>

                    <div className="space-y-1.5">
                      <Label htmlFor="hm-pub-date" className="text-sm font-bold">
                        Publication Date (Calendar)
                      </Label>
                      <Input
                        id="hm-pub-date"
                        type="date"
                        disabled={scheduleEnabled}
                        value={pubDate}
                        onChange={(e) => setPubDate(e.target.value)}
                        className="h-11 text-base"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[#12284B]">
                      <input
                        type="checkbox"
                        checked={scheduleEnabled}
                        onChange={(e) => setScheduleEnabled(e.target.checked)}
                        className="h-5 w-5 accent-[#0055A0]"
                      />
                      <Clock className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                      <span>Schedule for a future date &amp; time</span>
                    </label>

                    {scheduleEnabled && (
                      <Input
                        type="datetime-local"
                        value={scheduledFor}
                        onChange={(e) => setScheduledFor(e.target.value)}
                        className="h-11 text-base"
                      />
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="hm-title-bn" className="text-sm font-bold">
                        Title in বাংলা (Optional)
                      </Label>
                      <Input
                        id="hm-title-bn"
                        value={noticeTitleBn}
                        onChange={(e) => setNoticeTitleBn(e.target.value)}
                        placeholder="বাংলা শিরোনাম লিখুন"
                        className="font-bengali h-11 text-base"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="hm-desc-bn" className="text-sm font-bold">
                        Message in বাংলা (Optional)
                      </Label>
                      <Textarea
                        id="hm-desc-bn"
                        rows={3}
                        value={noticeDescBn}
                        onChange={(e) => setNoticeDescBn(e.target.value)}
                        placeholder="বাংলায় বিস্তারিত..."
                        className="font-bengali text-base"
                      />
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={noticeBusy}
                  className="h-14 w-full bg-[#0055A0] text-base font-bold text-white hover:bg-[#12284B]"
                >
                  {noticeBusy
                    ? 'Publishing Notice...'
                    : scheduleEnabled
                      ? 'Schedule Notice Now'
                      : 'Publish Notice Now'}
                </Button>
              </form>
            )}
          </div>
        )}

        {/* WINDOW 3: DEDICATED EVENT POSTING WINDOW */}
        {activeWindow === 'event' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => openWindow('home')}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#438BC4]/40 bg-white px-4 text-sm font-bold text-[#12284B] shadow-xs hover:bg-[#FFF8E7]"
            >
              <ArrowLeft className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>Back to Home</span>
            </button>

            {eventSuccessText ? (
              <div className="space-y-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 text-center text-emerald-950 shadow-sm">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" aria-hidden="true" />
                <h2 className="font-editorial text-2xl font-bold">Event Published!</h2>
                <p className="text-base">{eventSuccessText}</p>
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    onClick={() => setEventSuccessText(null)}
                    className="h-12 bg-[#12284B] text-base font-bold text-white"
                  >
                    Post Another Event
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openWindow('home')}
                    className="h-12 text-base font-bold"
                  >
                    Go Back Home
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handlePublishEvent}
                className="space-y-5 rounded-2xl border border-[#438BC4]/30 bg-white p-5 shadow-sm sm:p-6"
              >
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
                    Post a School Event
                  </h2>
                  <p className="text-sm text-[#12284B]/75">
                    Add event title, date, photos from phone, and story.
                  </p>
                </div>

                {eventError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-semibold text-red-900"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{eventError}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="hm-event-title" className="text-sm font-bold">
                    1. Event Title *
                  </Label>
                  <Input
                    id="hm-event-title"
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g., Annual Prize Distribution 2026"
                    className="h-12 text-base"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="hm-event-date" className="text-sm font-bold">
                      2. Event Date *
                    </Label>
                    <Input
                      id="hm-event-date"
                      type="date"
                      required
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="h-12 text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hm-event-cat" className="text-sm font-bold">
                      3. Event Type
                    </Label>
                    <select
                      id="hm-event-cat"
                      value={eventCategory}
                      onChange={(e) => setEventCategory(e.target.value as EventCategory)}
                      className="h-12 w-full rounded-xl border border-[#438BC4]/45 bg-white px-3.5 text-base font-semibold text-[#12284B]"
                    >
                      <option value="cultural">Cultural</option>
                      <option value="academic">Academic</option>
                      <option value="sports">Sports</option>
                      <option value="ceremony">Ceremony</option>
                      <option value="media">Media Coverage</option>
                      <option value="holiday">Special Day</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hm-event-location" className="text-sm font-bold">
                    4. Venue / Location
                  </Label>
                  <Input
                    id="hm-event-location"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    className="h-12 text-base"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hm-event-desc" className="text-sm font-bold">
                    5. Event Details / Story *
                  </Label>
                  <Textarea
                    id="hm-event-desc"
                    required
                    rows={4}
                    value={eventDesc}
                    onChange={(e) => setEventDesc(e.target.value)}
                    placeholder="Write about the event highlights, guests, students..."
                    className="text-base leading-relaxed"
                  />
                </div>

                <div className="space-y-3 rounded-2xl border-2 border-dashed border-[#438BC4]/50 bg-[#FFF8E7]/50 p-4">
                  <Label htmlFor="hm-event-photos" className="flex items-center gap-2 text-sm font-bold">
                    <ImagePlus className="h-5 w-5 text-[#0055A0]" aria-hidden="true" />
                    <span>6. Select Event Photos from Phone *</span>
                  </Label>
                  <input
                    ref={eventPhotoRef}
                    id="hm-event-photos"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleSelectEventPhotos}
                    className="w-full text-sm text-[#12284B]"
                  />

                  {stagedPhotos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2.5 pt-2 sm:grid-cols-4">
                      {stagedPhotos.map((p, idx) => (
                        <div
                          key={p.id}
                          className="relative aspect-square overflow-hidden rounded-xl border border-[#438BC4]/40 bg-white"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.previewUrl}
                            alt={`Selected event ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setStagedPhotos((prev) => prev.filter((item) => item.id !== p.id))
                            }
                            aria-label="Remove photo"
                            className="absolute right-1 top-1 cursor-pointer rounded-full bg-black/70 p-1 text-white"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {eventProgress !== null && (
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#438BC4]/25">
                      <div
                        className="h-full bg-[#12284B] transition-all"
                        style={{ width: `${eventProgress}%` }}
                      />
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={eventBusy}
                  className="h-14 w-full bg-[#12284B] text-base font-bold text-white hover:bg-[#0055A0]"
                >
                  {eventBusy ? 'Uploading Photos & Publishing...' : 'Publish Event Now'}
                </Button>
              </form>
            )}
          </div>
        )}

        {/* WINDOW 4: PENDING APPROVALS (ALUMNI & DONATIONS) */}
        {activeWindow === 'approvals' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openWindow('home')}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#438BC4]/40 bg-white px-4 text-sm font-bold text-[#12284B] shadow-xs hover:bg-[#FFF8E7]"
              >
                <ArrowLeft className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                <span>Back to Home</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#438BC4]/30 bg-white p-2 shadow-xs">
              <button
                type="button"
                onClick={() => setApprovalsTab('alumni')}
                className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${
                  approvalsTab === 'alumni'
                    ? 'bg-[#12284B] text-white'
                    : 'text-[#12284B] hover:bg-slate-100'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>Alumni ({pendingAlumni.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setApprovalsTab('donations')}
                className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors ${
                  approvalsTab === 'donations'
                    ? 'bg-[#12284B] text-white'
                    : 'text-[#12284B] hover:bg-slate-100'
                }`}
              >
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                <span>Donations ({pendingDonations.length})</span>
              </button>
            </div>

            {actionFeedback && (
              <div
                role="status"
                className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-emerald-900"
              >
                {actionFeedback}
              </div>
            )}

            {approvalsTab === 'alumni' ? (
              pendingAlumni.length === 0 ? (
                <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" aria-hidden="true" />
                  <h3 className="mt-2 font-editorial text-xl font-bold text-[#12284B]">
                    No Pending Alumni Requests
                  </h3>
                  <p className="mt-1 text-sm text-[#12284B]/75">
                    All submitted alumni requests have been reviewed.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingAlumni.map((item) => (
                    <div
                      key={item.id}
                      className="space-y-4 rounded-2xl border-2 border-red-300 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {item.photoUrl && (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.photoUrl}
                              alt={item.fullName}
                              className="h-14 w-14 shrink-0 rounded-xl border border-[#438BC4]/40 object-cover"
                            />
                          )}
                          <div>
                            <span className="inline-block rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                              Waiting for Approval
                            </span>
                            <h3 className="mt-1 text-lg font-bold text-[#12284B]">{item.fullName}</h3>
                            <p className="text-sm font-semibold text-[#0055A0]">
                              Enrolled {item.enrolledYear} ({item.yearsAtJv} yrs @ JV)
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 rounded-xl bg-[#FFF8E7]/75 p-4 text-sm text-[#12284B]">
                        <p>
                          <strong>Class X from JV?</strong>{' '}
                          {item.passedMadhyamikFromJv
                            ? `Yes (${item.madhyamikYear}) — Roll No: ${item.madhyamikRollNo || 'N/A'}`
                            : `No (${item.madhyamikSchool}, ${item.madhyamikYear})`}
                        </p>
                        <p>
                          <strong>Class XII from JV?</strong>{' '}
                          {item.passedHsFromJv
                            ? `Yes (${item.hsYear}) — Roll No: ${item.hsRollNo || 'N/A'}`
                            : item.hsYear
                              ? `No (${item.hsSchool || 'Other'}, ${item.hsYear})`
                              : 'Not applicable'}
                        </p>
                        <p>
                          <strong>Phone:</strong> {item.phone} • <strong>Email:</strong> {item.email}
                        </p>
                        {item.memories && (
                          <p className="pt-1 italic text-[#12284B]/80">&ldquo;{item.memories}&rdquo;</p>
                        )}
                      </div>

                      {item.certificateUrl && (
                        <a
                          href={item.certificateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#438BC4]/45 bg-slate-50 px-4 text-sm font-bold text-[#12284B] hover:bg-[#8CC1E9]/25"
                        >
                          <FileCheck2 className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                          <span>Open Marksheet / Certificate</span>
                        </a>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          type="button"
                          disabled={actionBusyId === item.id}
                          onClick={() => handleAlumniDecision(item, 'approved')}
                          className="h-12 bg-emerald-700 text-base font-bold text-white hover:bg-emerald-800"
                        >
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={actionBusyId === item.id}
                          onClick={() => handleAlumniDecision(item, 'rejected')}
                          className="h-12 border-red-300 text-base font-bold text-red-800 hover:bg-red-50"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Reject</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : pendingDonations.length === 0 ? (
              <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-8 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" aria-hidden="true" />
                <h3 className="mt-2 font-editorial text-xl font-bold text-[#12284B]">
                  No Pending Donation Confirmations
                </h3>
                <p className="mt-1 text-sm text-[#12284B]/75">
                  All submitted donation confirmations are reviewed. Use Full View to update your
                  payment QR code.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingDonations.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-4 rounded-2xl border border-[#438BC4]/35 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#0055A0]">
                        {item.confirmationCode}
                      </span>
                      <h3 className="text-lg font-bold text-[#12284B]">
                        {item.donorName} • ₹{item.amountInr.toLocaleString('en-IN')}
                      </h3>
                      <p className="text-sm text-[#12284B]/80">
                        UTR / Ref: <strong className="font-mono">{item.transactionRef}</strong> •{' '}
                        {item.paymentDate}
                      </p>
                      <p className="text-sm text-[#12284B]/75">
                        {item.purpose} • {item.phone}
                      </p>
                    </div>

                    {item.receiptUrl && (
                      <a
                        href={item.receiptUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#438BC4]/45 bg-[#FFF8E7] text-sm font-bold text-[#12284B]"
                      >
                        <span>View Payment Screenshot</span>
                        <ExternalLink className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                      </a>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        type="button"
                        disabled={actionBusyId === item.id}
                        onClick={() => handleDonationDecision(item, 'verified')}
                        className="h-12 bg-emerald-700 text-base font-bold text-white hover:bg-emerald-800"
                      >
                        Verify Payment
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={actionBusyId === item.id}
                        onClick={() => handleDonationDecision(item, 'rejected')}
                        className="h-12 border-red-300 text-base font-bold text-red-800"
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* WINDOW 5: POSTED NOTICES & EVENTS LIST */}
        {activeWindow === 'manage' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => openWindow('home')}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#438BC4]/40 bg-white px-4 text-sm font-bold text-[#12284B] shadow-xs hover:bg-[#FFF8E7]"
            >
              <ArrowLeft className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>Back to Home</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#438BC4]/30 bg-white p-2 shadow-xs">
              <button
                type="button"
                onClick={() => setManageTab('notices')}
                className={`h-12 cursor-pointer rounded-xl text-sm font-bold ${
                  manageTab === 'notices' ? 'bg-[#12284B] text-white' : 'text-[#12284B]'
                }`}
              >
                Notices ({notices.length})
              </button>
              <button
                type="button"
                onClick={() => setManageTab('events')}
                className={`h-12 cursor-pointer rounded-xl text-sm font-bold ${
                  manageTab === 'events' ? 'bg-[#12284B] text-white' : 'text-[#12284B]'
                }`}
              >
                Events ({events.length})
              </button>
            </div>

            {manageTab === 'notices' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-[#438BC4]/25 bg-white px-4 py-2.5">
                  <span className="text-sm font-bold text-[#12284B]">Sort by Date</span>
                  <select
                    value={noticeSort}
                    onChange={(e) => setNoticeSort(e.target.value as 'newest' | 'oldest')}
                    className="h-9 rounded-lg border border-[#438BC4]/40 px-3 text-sm font-semibold text-[#12284B]"
                  >
                    <option value="newest">Newest First ↓</option>
                    <option value="oldest">Oldest First ↑</option>
                  </select>
                </div>

                {sortedNotices.map((item) => {
                  const secLabel =
                    item.section === 'other' && item.customNoticeType
                      ? item.customNoticeType
                      : getFirebaseSectionMeta(item.section)?.label ?? item.section;
                  return (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">{secLabel}</Badge>
                        {item.showInTicker && (
                          <Badge variant="sky">Rolling on Top</Badge>
                        )}
                        <span className="text-xs font-medium text-[#12284B]/65">
                          {formatDateIST(item.publishedAt)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#12284B]">{item.title}</h3>
                      {item.description && (
                        <p className="line-clamp-2 text-sm text-[#12284B]/80">{item.description}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={item.showInTicker ? 'default' : 'outline'}
                          disabled={actionBusyId === item.id}
                          onClick={() => handleToggleNoticeProp(item, 'showInTicker')}
                          className="h-10 text-xs font-bold"
                        >
                          <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{item.showInTicker ? 'Rolling: ON' : 'Roll on Top'}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={actionBusyId === item.id}
                          onClick={() => handleToggleNoticeProp(item, 'isPinned')}
                          className="h-10 text-xs font-bold"
                        >
                          {item.isPinned ? (
                            <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{item.isPinned ? 'Unpin' : 'Pin'}</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={actionBusyId === item.id}
                          onClick={() => handleDeleteNotice(item)}
                          className="h-10 border-red-200 text-xs font-bold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#438BC4]/25 bg-white p-4 shadow-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {ev.coverImageUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={ev.coverImageUrl}
                          alt={ev.titleEn}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-[#12284B]">{ev.titleEn}</h3>
                        <p className="text-xs text-[#0055A0]">{formatDateIST(ev.startsAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/events/${ev.slug}`}
                        target="_blank"
                        className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#438BC4]/35 px-3 text-xs font-bold text-[#12284B]"
                      >
                        <span>View</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionBusyId === ev.id}
                        onClick={() => handleDeleteEvent(ev)}
                        className="h-10 border-red-200 text-xs font-bold text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fixed Bottom Native Mobile App Bar */}
      <nav
        aria-label="Headmaster Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#438BC4]/30 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(18,40,75,0.08)]"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          <button
            type="button"
            onClick={() => openWindow('home')}
            className={`flex min-h-[62px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              activeWindow === 'home' ? 'text-[#0055A0]' : 'text-[#12284B]/70'
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => openWindow('notice')}
            className={`flex min-h-[62px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              activeWindow === 'notice' ? 'text-[#0055A0]' : 'text-[#12284B]/70'
            }`}
          >
            <Megaphone className="h-5 w-5" aria-hidden="true" />
            <span>Notice</span>
          </button>

          <button
            type="button"
            onClick={() => openWindow('event')}
            className={`flex min-h-[62px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              activeWindow === 'event' ? 'text-[#0055A0]' : 'text-[#12284B]/70'
            }`}
          >
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            <span>Event</span>
          </button>

          <button
            type="button"
            onClick={() => openWindow('approvals')}
            className={`relative flex min-h-[62px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold ${
              activeWindow === 'approvals' ? 'text-[#0055A0]' : 'text-[#12284B]/70'
            }`}
          >
            <div className="relative">
              <Users className="h-5 w-5" aria-hidden="true" />
              {totalPendingCount > 0 && (
                <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {totalPendingCount}
                </span>
              )}
            </div>
            <span>Pending</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
