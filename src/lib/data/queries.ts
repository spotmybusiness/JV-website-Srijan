import { isFirebaseAdminConfigured } from '@/lib/firebase/config';
import { CAMPUS_GALLERY_PHOTOS } from '@/lib/gallery/seed';
import type { GalleryPhotoItem } from '@/lib/gallery/types';
import {
  SEED_CLASSES,
  SEED_EVENTS,
  SEED_FACULTY,
  SEED_NOTICES,
  SEED_TENDERS,
  SEED_TOPPERS,
  SEED_URGENT_ALERT,
} from '@/lib/data/school-seed';
import type {
  EventItem,
  FacultyMember,
  Notice,
  SchoolClass,
  Tender,
  TickerNoticeItem,
  Topper,
  UrgentAlertConfig,
} from '@/types/database';

export async function getPublicNotices(): Promise<{
  notices: Notice[];
  source: 'firebase' | 'seed';
}> {
  if (!isFirebaseAdminConfigured()) {
    return { notices: SEED_NOTICES, source: 'seed' };
  }

  try {
    const { listFirebaseNotices, mapFirebaseNoticesToPublicNotices } = await import(
      '@/lib/firebase/notices'
    );
    const records = await listFirebaseNotices();
    const firebaseNotices = mapFirebaseNoticesToPublicNotices(records);
    if (firebaseNotices.length > 0) {
      return { notices: firebaseNotices, source: 'firebase' };
    }
    return { notices: SEED_NOTICES, source: 'seed' };
  } catch {
    return { notices: SEED_NOTICES, source: 'seed' };
  }
}

export async function getPublicEvents(): Promise<{
  events: EventItem[];
  source: 'firebase' | 'seed';
}> {
  if (!isFirebaseAdminConfigured()) {
    return { events: SEED_EVENTS, source: 'seed' };
  }

  try {
    const { listFirebaseEvents, mapFirebaseEventsToPublicEvents } = await import(
      '@/lib/firebase/media-content'
    );
    const records = await listFirebaseEvents();
    const firebaseEvents = mapFirebaseEventsToPublicEvents(records);

    if (firebaseEvents.length === 0) {
      return { events: SEED_EVENTS, source: 'seed' };
    }

    const firebaseSlugs = new Set(firebaseEvents.map((e) => e.slug));
    const merged = [
      ...firebaseEvents,
      ...SEED_EVENTS.filter((e) => !firebaseSlugs.has(e.slug)),
    ].sort(
      (a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()
    );

    return { events: merged, source: 'firebase' };
  } catch {
    return { events: SEED_EVENTS, source: 'seed' };
  }
}

export async function getEventBySlug(slug: string): Promise<EventItem | null> {
  if (isFirebaseAdminConfigured()) {
    try {
      const { getFirebaseEventBySlug, mapFirebaseEventsToPublicEvents } = await import(
        '@/lib/firebase/media-content'
      );
      const record = await getFirebaseEventBySlug(slug);
      if (record) {
        return mapFirebaseEventsToPublicEvents([record])[0] ?? null;
      }
    } catch {
      // Fall back to seed lookup
    }
  }

  return SEED_EVENTS.find((event) => event.slug === slug) ?? null;
}

export async function getPublicGalleryPhotos(): Promise<{
  photos: GalleryPhotoItem[];
  source: 'firebase' | 'seed';
}> {
  if (!isFirebaseAdminConfigured()) {
    return { photos: CAMPUS_GALLERY_PHOTOS, source: 'seed' };
  }

  try {
    const { listFirebaseGalleryPhotos, mapFirebaseGalleryToPublicPhotos } = await import(
      '@/lib/firebase/media-content'
    );
    const records = await listFirebaseGalleryPhotos();
    const firebasePhotos = mapFirebaseGalleryToPublicPhotos(records);

    if (firebasePhotos.length === 0) {
      return { photos: CAMPUS_GALLERY_PHOTOS, source: 'seed' };
    }

    return {
      photos: [...firebasePhotos, ...CAMPUS_GALLERY_PHOTOS],
      source: 'firebase',
    };
  } catch {
    return { photos: CAMPUS_GALLERY_PHOTOS, source: 'seed' };
  }
}

export async function getPublicClasses(): Promise<SchoolClass[]> {
  return SEED_CLASSES;
}

export async function getPublicToppers(): Promise<Topper[]> {
  return SEED_TOPPERS;
}

export async function getPublicFaculty(): Promise<FacultyMember[]> {
  return SEED_FACULTY;
}

export async function getPublicTenders(): Promise<Tender[]> {
  if (!isFirebaseAdminConfigured()) {
    return SEED_TENDERS;
  }

  try {
    const { listFirebaseNotices, mapFirebaseNoticesToPublicTenders } = await import(
      '@/lib/firebase/notices'
    );
    const records = await listFirebaseNotices('tender-notice');
    const firebaseTenders = mapFirebaseNoticesToPublicTenders(records);
    return firebaseTenders.length > 0 ? firebaseTenders : SEED_TENDERS;
  } catch {
    return SEED_TENDERS;
  }
}

export async function getUrgentAlertConfig(): Promise<UrgentAlertConfig> {
  return SEED_URGENT_ALERT;
}

export async function getRollingTickerNotices(): Promise<TickerNoticeItem[]> {
  if (!isFirebaseAdminConfigured()) {
    return [];
  }

  try {
    const { listFirebaseNotices, mapFirebaseNoticesToTickerItems } = await import(
      '@/lib/firebase/notices'
    );
    const records = await listFirebaseNotices(undefined, 100);
    return mapFirebaseNoticesToTickerItems(records);
  } catch {
    return [];
  }
}
