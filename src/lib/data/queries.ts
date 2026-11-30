import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicCredentials, isSupabaseConfigured } from '@/lib/supabase/config';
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
  Topper,
  UrgentAlertConfig,
} from '@/types/database';

function createPublicAnonClient() {
  const { url, key } = getSupabasePublicCredentials();
  return createSupabaseClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export async function getPublicNotices(): Promise<{
  notices: Notice[];
  source: 'supabase' | 'seed';
}> {
  if (!isSupabaseConfigured()) {
    return { notices: SEED_NOTICES, source: 'seed' };
  }

  try {
    const supabase = createPublicAnonClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('notices')
      .select(
        'id, title_en, title_bn, body_en, body_bn, category, target_class_ids, attachment_path, attachment_size_bytes, is_pinned, published_at, expires_at, created_by, updated_at'
      )
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('is_pinned', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(50);

    if (error || !data) {
      return { notices: SEED_NOTICES, source: 'seed' };
    }

    return { notices: data as Notice[], source: 'supabase' };
  } catch {
    return { notices: SEED_NOTICES, source: 'seed' };
  }
}

export async function getPublicEvents(): Promise<{
  events: EventItem[];
  source: 'supabase' | 'seed';
}> {
  if (!isSupabaseConfigured()) {
    return { events: SEED_EVENTS, source: 'seed' };
  }

  try {
    const supabase = createPublicAnonClient();
    const { data, error } = await supabase
      .from('events')
      .select(
        'id, slug, title_en, title_bn, summary_en, summary_bn, description_en, description_bn, category, audience, starts_at, ends_at, location, cover_image_path, is_featured, created_by, created_at'
      )
      .order('starts_at', { ascending: false })
      .limit(24);

    if (error || !data || data.length === 0) {
      return { events: SEED_EVENTS, source: 'seed' };
    }

    return { events: data as EventItem[], source: 'supabase' };
  } catch {
    return { events: SEED_EVENTS, source: 'seed' };
  }
}

export async function getEventBySlug(slug: string): Promise<EventItem | null> {
  const { events } = await getPublicEvents();
  const matched = events.find((event) => event.slug === slug);
  if (matched) return matched;
  return SEED_EVENTS.find((event) => event.slug === slug) ?? null;
}

export async function getPublicClasses(): Promise<SchoolClass[]> {
  if (!isSupabaseConfigured()) {
    return SEED_CLASSES;
  }

  try {
    const supabase = createPublicAnonClient();
    const { data, error } = await supabase
      .from('classes')
      .select('id, grade, stream, section, medium, display_name')
      .order('grade', { ascending: true })
      .order('medium', { ascending: true });

    if (error || !data || data.length === 0) {
      return SEED_CLASSES;
    }

    return data as SchoolClass[];
  } catch {
    return SEED_CLASSES;
  }
}

export async function getPublicToppers(): Promise<Topper[]> {
  if (!isSupabaseConfigured()) {
    return SEED_TOPPERS;
  }

  try {
    const supabase = createPublicAnonClient();
    const { data, error } = await supabase
      .from('toppers')
      .select('id, student_name, exam_type, exam_year, state_rank, percentage, message, photo_path')
      .order('exam_year', { ascending: false });

    if (error || !data || data.length === 0) {
      return SEED_TOPPERS;
    }

    return data as Topper[];
  } catch {
    return SEED_TOPPERS;
  }
}

export async function getPublicFaculty(): Promise<FacultyMember[]> {
  if (!isSupabaseConfigured()) {
    return SEED_FACULTY;
  }

  try {
    const supabase = createPublicAnonClient();
    const { data, error } = await supabase
      .from('faculty')
      .select('id, full_name, designation, department, medium, qualification, photo_path, sort_order, is_active')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return SEED_FACULTY;
    }

    return data as FacultyMember[];
  } catch {
    return SEED_FACULTY;
  }
}

export async function getPublicTenders(): Promise<Tender[]> {
  if (!isSupabaseConfigured()) {
    return SEED_TENDERS;
  }

  try {
    const supabase = createPublicAnonClient();
    const { data, error } = await supabase
      .from('tenders')
      .select('id, reference_no, title_en, title_bn, submission_deadline, attachment_path, status, created_by, created_at')
      .in('status', ['open', 'closed'])
      .order('submission_deadline', { ascending: false });

    if (error || !data || data.length === 0) {
      return SEED_TENDERS;
    }

    return data as Tender[];
  } catch {
    return SEED_TENDERS;
  }
}

export async function getUrgentAlertConfig(): Promise<UrgentAlertConfig> {
  if (!isSupabaseConfigured()) {
    return SEED_URGENT_ALERT;
  }

  try {
    const supabase = createPublicAnonClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'urgent_alert_ribbon')
      .maybeSingle<{ value: UrgentAlertConfig }>();

    if (error || !data?.value) {
      return SEED_URGENT_ALERT;
    }

    return data.value;
  } catch {
    return SEED_URGENT_ALERT;
  }
}
