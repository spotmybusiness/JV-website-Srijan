-- 0001_initial_schema.sql
-- Jadavpur Vidyapith (jadavpurvidyapith.ac.in)
-- Complete future-proof schema covering Phases 1-3 (12 tables, TIMESTAMPTZ, explicit ON DELETE rules, indexes)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User profiles (maps 1:1 with auth.users; no public self-registration)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'headmaster', 'office_admin', 'teacher', 'student')),
  medium TEXT NOT NULL DEFAULT 'both' CHECK (medium IN ('bengali', 'english', 'both')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Classes V-XII (Bengali & English Medium)
CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade INT NOT NULL CHECK (grade BETWEEN 5 AND 12),
  stream TEXT NOT NULL DEFAULT 'general' CHECK (stream IN ('general', 'science', 'arts', 'commerce')),
  section TEXT NOT NULL,
  medium TEXT NOT NULL CHECK (medium IN ('bengali', 'english')),
  display_name TEXT NOT NULL,
  UNIQUE (grade, stream, section, medium)
);

-- 3. Bilingual Notices (with optional PDF attachment in public-media)
CREATE TABLE IF NOT EXISTS public.notices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en TEXT NOT NULL,
  title_bn TEXT,
  body_en TEXT,
  body_bn TEXT,
  category TEXT NOT NULL CHECK (category IN ('general', 'admission', 'exam', 'holiday', 'urgent')),
  target_class_ids UUID[],
  attachment_path TEXT,
  attachment_size_bytes INT CHECK (attachment_size_bytes IS NULL OR (attachment_size_bytes > 0 AND attachment_size_bytes <= 5242880)),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Government Tenders
CREATE TABLE IF NOT EXISTS public.tenders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_bn TEXT,
  submission_deadline TIMESTAMPTZ NOT NULL,
  attachment_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'archived')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. School Events & Media Highlights (slug-addressable for /events/[slug])
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title_en TEXT NOT NULL,
  title_bn TEXT,
  summary_en TEXT NOT NULL,
  summary_bn TEXT,
  description_en TEXT,
  description_bn TEXT,
  category TEXT NOT NULL DEFAULT 'academic' CHECK (category IN ('academic', 'cultural', 'sports', 'ceremony', 'media', 'holiday')),
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'secondary', 'higher_secondary', 'parents', 'alumni')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  location TEXT,
  cover_image_path TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Board Toppers (Madhyamik & Higher Secondary)
CREATE TABLE IF NOT EXISTS public.toppers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name TEXT NOT NULL,
  exam_type TEXT NOT NULL CHECK (exam_type IN ('madhyamik', 'hs')),
  exam_year INT NOT NULL,
  state_rank INT,
  percentage NUMERIC(5,2),
  message TEXT,
  photo_path TEXT
);

-- 7. Faculty Directory
CREATE TABLE IF NOT EXISTS public.faculty (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  department TEXT NOT NULL,
  medium TEXT NOT NULL DEFAULT 'both' CHECK (medium IN ('bengali', 'english', 'both')),
  qualification TEXT,
  photo_path TEXT,
  sort_order INT NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 8. Site Settings (e.g., urgent_alert_ribbon, admissions banner)
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Assignments (Phase 2: Teacher Portal)
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  instructions TEXT,
  file_path TEXT,
  due_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Study Materials (Phase 2: Teacher Portal, private-academics bucket)
CREATE TABLE IF NOT EXISTS public.study_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  file_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Student Enrollments (Phase 3: Student Portal)
CREATE TABLE IF NOT EXISTS public.student_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE RESTRICT,
  academic_year INT NOT NULL,
  roll_number TEXT NOT NULL,
  UNIQUE (student_id, academic_year)
);

-- 12. Immutable Audit Logs (populated exclusively by SECURITY DEFINER triggers)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Required Performance & Query Indexes
CREATE INDEX IF NOT EXISTS idx_notices_published_at_desc ON public.notices (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notices_category ON public.notices (category);
CREATE INDEX IF NOT EXISTS idx_notices_target_class_ids_gin ON public.notices USING GIN (target_class_ids);

CREATE INDEX IF NOT EXISTS idx_tenders_deadline_status ON public.tenders (submission_deadline DESC, status);

CREATE INDEX IF NOT EXISTS idx_events_starts_at_asc ON public.events (starts_at ASC);
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events (slug);

CREATE INDEX IF NOT EXISTS idx_profiles_role_active ON public.profiles (role, is_active);

CREATE INDEX IF NOT EXISTS idx_student_enrollments_lookup ON public.student_enrollments (student_id, class_id, academic_year);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at_desc ON public.audit_logs (created_at DESC);

-- Automatic updated_at maintenance
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notices_set_updated_at ON public.notices;
CREATE TRIGGER trg_notices_set_updated_at
  BEFORE UPDATE ON public.notices
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_settings_set_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_set_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
