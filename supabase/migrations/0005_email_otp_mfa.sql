-- 0005_email_otp_mfa.sql
-- Switches Admin & Headmaster 2FA to Password + Built-in Email OTP MFA,
-- enforced in both Next.js and PostgreSQL RLS (with backward compatibility for native AAL2).

-- 1. Ephemeral password challenge table (15-minute window between password check and Email OTP)
CREATE TABLE IF NOT EXISTS public.admin_password_challenges (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 minutes')
);

ALTER TABLE public.admin_password_challenges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own password challenge" ON public.admin_password_challenges;
CREATE POLICY "Users can view own password challenge"
  ON public.admin_password_challenges FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- 2. Verified Email OTP MFA sessions (12-hour session-bound verification)
CREATE TABLE IF NOT EXISTS public.admin_mfa_sessions (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '12 hours'),
  PRIMARY KEY (user_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_mfa_sessions_lookup
  ON public.admin_mfa_sessions (user_id, session_id, expires_at);

ALTER TABLE public.admin_mfa_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own MFA session" ON public.admin_mfa_sessions;
CREATE POLICY "Users can view own MFA session"
  ON public.admin_mfa_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- 3. Unified MFA check: accepts native AAL2 OR active Email OTP MFA session
CREATE OR REPLACE FUNCTION public.is_mfa_verified()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE((auth.jwt() ->> 'aal') = 'aal2', false)
    OR EXISTS (
      SELECT 1
      FROM public.admin_mfa_sessions ams
      WHERE ams.user_id = auth.uid()
        AND ams.session_id = COALESCE(NULLIF(auth.jwt() ->> 'session_id', ''), auth.uid()::text)
        AND ams.expires_at > now()
    );
$$;

-- Update existing is_aal2() helper so all 12 tables & storage RLS policies honor Email OTP MFA
CREATE OR REPLACE FUNCTION public.is_aal2()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_mfa_verified();
$$;

-- 4. Factor 1 RPC: Verifies password AMR on current JWT & records 15-minute OTP challenge
CREATE OR REPLACE FUNCTION public.record_admin_password_step()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.has_active_role(ARRAY['super_admin', 'headmaster', 'office_admin']) THEN
    RAISE EXCEPTION 'Active admin or headmaster profile not found in public.profiles.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(auth.jwt() -> 'amr', '[]'::jsonb)) elem
    WHERE (elem ->> 'method') LIKE 'password%'
  ) THEN
    RAISE EXCEPTION 'Password authentication factor is required before Email OTP.';
  END IF;

  INSERT INTO public.admin_password_challenges (user_id, verified_at, expires_at)
  VALUES (auth.uid(), now(), now() + interval '15 minutes')
  ON CONFLICT (user_id) DO UPDATE SET
    verified_at = EXCLUDED.verified_at,
    expires_at = EXCLUDED.expires_at;

  RETURN true;
END;
$$;

-- 5. Factor 2 RPC: Verifies active password challenge + Email OTP AMR & activates 12-hour MFA session
CREATE OR REPLACE FUNCTION public.complete_admin_email_otp_step()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF NOT public.has_active_role(ARRAY['super_admin', 'headmaster', 'office_admin']) THEN
    RAISE EXCEPTION 'Active admin or headmaster profile not found in public.profiles.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.admin_password_challenges c
    WHERE c.user_id = auth.uid()
      AND c.expires_at > now()
  ) THEN
    RAISE EXCEPTION 'Password verification step expired or missing. Please sign in with your password again.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(auth.jwt() -> 'amr', '[]'::jsonb)) elem
    WHERE (elem ->> 'method') LIKE 'otp%'
       OR (elem ->> 'method') IN ('magiclink', 'email')
  ) THEN
    RAISE EXCEPTION 'Email OTP verification factor is missing from the current session.';
  END IF;

  v_session_id := COALESCE(NULLIF(auth.jwt() ->> 'session_id', ''), auth.uid()::text);

  INSERT INTO public.admin_mfa_sessions (user_id, session_id, verified_at, expires_at)
  VALUES (auth.uid(), v_session_id, now(), now() + interval '12 hours')
  ON CONFLICT (user_id, session_id) DO UPDATE SET
    verified_at = EXCLUDED.verified_at,
    expires_at = EXCLUDED.expires_at;

  -- Consume password challenge & prune expired MFA rows for this user
  DELETE FROM public.admin_password_challenges WHERE user_id = auth.uid();
  DELETE FROM public.admin_mfa_sessions WHERE user_id = auth.uid() AND expires_at <= now();

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_mfa_verified() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_admin_password_step() TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_admin_email_otp_step() TO authenticated;

-- 6. Safe idempotent superuser bootstrap: if public.profiles is empty and exactly 1 auth.users row exists,
-- automatically link that initial superuser as super_admin.
INSERT INTO public.profiles (id, full_name, role, medium, is_active)
SELECT
  u.id,
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'full_name', ''), split_part(COALESCE(u.email, 'Super Admin'), '@', 1)),
  'super_admin',
  'both',
  true
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles)
  AND (SELECT count(*) FROM auth.users) = 1
ON CONFLICT (id) DO NOTHING;
