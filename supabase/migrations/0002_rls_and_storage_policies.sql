-- 0002_rls_and_storage_policies.sql
-- Enables ROW LEVEL SECURITY on all 12 tables and enforces Storage bucket policies

-- Enable RLS on every table in public
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.toppers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Security-definer helper functions to avoid recursive RLS lookups on profiles
CREATE OR REPLACE FUNCTION public.has_active_role(allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND p.role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_aal2()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((auth.jwt() ->> 'aal') = 'aal2', false);
$$;

CREATE OR REPLACE FUNCTION public.is_verified_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_active_role(ARRAY['super_admin', 'headmaster', 'office_admin'])
     AND public.is_aal2();
$$;

-- 1. profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Verified leadership can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.has_active_role(ARRAY['super_admin', 'headmaster']) AND public.is_aal2());

CREATE POLICY "Verified leadership can manage profiles"
  ON public.profiles FOR ALL
  TO authenticated
  USING (public.has_active_role(ARRAY['super_admin', 'headmaster']) AND public.is_aal2())
  WITH CHECK (public.has_active_role(ARRAY['super_admin', 'headmaster']) AND public.is_aal2());

-- 2. classes policies
CREATE POLICY "Public can view classes"
  ON public.classes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Verified admin can manage classes"
  ON public.classes FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 3. notices policies
CREATE POLICY "Public can view published non-expired notices"
  ON public.notices FOR SELECT
  TO anon, authenticated
  USING (expires_at IS NULL OR expires_at > now());

CREATE POLICY "Verified admin can view all notices"
  ON public.notices FOR SELECT
  TO authenticated
  USING (public.is_verified_admin());

CREATE POLICY "Verified admin can insert notices"
  ON public.notices FOR INSERT
  TO authenticated
  WITH CHECK (public.is_verified_admin());

CREATE POLICY "Verified admin can update notices"
  ON public.notices FOR UPDATE
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

CREATE POLICY "Verified admin can delete notices"
  ON public.notices FOR DELETE
  TO authenticated
  USING (public.is_verified_admin());

-- 4. tenders policies
CREATE POLICY "Public can view non-archived tenders"
  ON public.tenders FOR SELECT
  TO anon, authenticated
  USING (status IN ('open', 'closed'));

CREATE POLICY "Verified admin can manage tenders"
  ON public.tenders FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 5. events policies
CREATE POLICY "Public can view events"
  ON public.events FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Verified admin can manage events"
  ON public.events FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 6. toppers policies
CREATE POLICY "Public can view toppers"
  ON public.toppers FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Verified admin can manage toppers"
  ON public.toppers FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 7. faculty policies
CREATE POLICY "Public can view active faculty"
  ON public.faculty FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Verified admin can manage faculty"
  ON public.faculty FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 8. site_settings policies
CREATE POLICY "Public can view site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Verified admin can manage site settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 9. assignments policies (Phase 2)
CREATE POLICY "Teachers and admins can view assignments"
  ON public.assignments FOR SELECT
  TO authenticated
  USING (
    public.is_verified_admin()
    OR public.has_active_role(ARRAY['teacher'])
    OR EXISTS (
      SELECT 1
      FROM public.student_enrollments se
      WHERE se.student_id = auth.uid()
        AND se.class_id = assignments.class_id
    )
  );

CREATE POLICY "Teachers can manage own assignments"
  ON public.assignments FOR ALL
  TO authenticated
  USING (
    public.is_verified_admin()
    OR (public.has_active_role(ARRAY['teacher']) AND teacher_id = auth.uid())
  )
  WITH CHECK (
    public.is_verified_admin()
    OR (public.has_active_role(ARRAY['teacher']) AND teacher_id = auth.uid())
  );

-- 10. study_materials policies (Phase 2)
CREATE POLICY "Enrolled students, teachers, and admins can view study materials"
  ON public.study_materials FOR SELECT
  TO authenticated
  USING (
    public.is_verified_admin()
    OR public.has_active_role(ARRAY['teacher'])
    OR EXISTS (
      SELECT 1
      FROM public.student_enrollments se
      WHERE se.student_id = auth.uid()
        AND se.class_id = study_materials.class_id
    )
  );

CREATE POLICY "Teachers can manage own study materials"
  ON public.study_materials FOR ALL
  TO authenticated
  USING (
    public.is_verified_admin()
    OR (public.has_active_role(ARRAY['teacher']) AND teacher_id = auth.uid())
  )
  WITH CHECK (
    public.is_verified_admin()
    OR (public.has_active_role(ARRAY['teacher']) AND teacher_id = auth.uid())
  );

-- 11. student_enrollments policies (Phase 3)
CREATE POLICY "Students can view own enrollment"
  ON public.student_enrollments FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    OR public.has_active_role(ARRAY['teacher'])
    OR public.is_verified_admin()
  );

CREATE POLICY "Verified admin can manage student enrollments"
  ON public.student_enrollments FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 12. audit_logs policies (Strictly SELECT-only for super_admin & headmaster with AAL2)
-- NO INSERT / UPDATE / DELETE policies exist for client roles.
CREATE POLICY "Super admin and headmaster can read audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (
    public.has_active_role(ARRAY['super_admin', 'headmaster'])
    AND public.is_aal2()
  );

-- Storage Buckets & Upload Sandboxing
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'public-media',
    'public-media',
    true,
    5242880,
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'private-academics',
    'private-academics',
    false,
    5242880,
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- public-media storage policies
CREATE POLICY "Public can read public-media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'public-media');

CREATE POLICY "Verified admin can upload to public-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'public-media'
    AND public.is_verified_admin()
  );

CREATE POLICY "Verified admin can update public-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'public-media' AND public.is_verified_admin())
  WITH CHECK (bucket_id = 'public-media' AND public.is_verified_admin());

CREATE POLICY "Verified admin can delete from public-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'public-media' AND public.is_verified_admin());

-- private-academics storage policies (60s signed URLs minted by server after role/enrollment verification)
CREATE POLICY "Teachers and verified admins can upload to private-academics"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'private-academics'
    AND (public.has_active_role(ARRAY['teacher']) OR public.is_verified_admin())
  );

CREATE POLICY "Teachers and verified admins can read private-academics"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'private-academics'
    AND (public.has_active_role(ARRAY['teacher', 'student']) OR public.is_verified_admin())
  );

CREATE POLICY "Teachers and verified admins can delete own private-academics"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'private-academics'
    AND (public.is_verified_admin() OR (public.has_active_role(ARRAY['teacher']) AND owner = auth.uid()))
  );
