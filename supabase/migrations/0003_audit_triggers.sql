-- 0003_audit_triggers.sql
-- Immutable SECURITY DEFINER audit logging triggers for critical institutional tables

CREATE OR REPLACE FUNCTION public.log_audit_event()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID;
  v_record_id UUID;
  v_raw_id TEXT;
  v_old_json JSONB;
  v_new_json JSONB;
BEGIN
  -- Safely extract UUID primary key when present (site_settings uses TEXT key, so record_id stays NULL)
  v_old_json := CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END;
  v_new_json := CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END;

  v_raw_id := COALESCE(v_new_json ->> 'id', v_old_json ->> 'id');
  IF v_raw_id IS NOT NULL AND v_raw_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    v_record_id := v_raw_id::UUID;
  ELSE
    v_record_id := NULL;
  END IF;

  -- Verify actor exists in public.profiles to satisfy FK even during service-role SQL runs
  SELECT p.id INTO v_actor_id
  FROM public.profiles p
  WHERE p.id = auth.uid()
  LIMIT 1;

  INSERT INTO public.audit_logs (
    actor_id,
    action,
    table_name,
    record_id,
    old_data,
    new_data
  ) VALUES (
    v_actor_id,
    TG_OP,
    TG_TABLE_NAME,
    v_record_id,
    v_old_json,
    v_new_json
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- Prevent any modification or deletion of historical audit rows
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and immutable';
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- Attach audit triggers to notices, tenders, events, site_settings, and profiles
DROP TRIGGER IF EXISTS trg_audit_notices ON public.notices;
CREATE TRIGGER trg_audit_notices
  AFTER INSERT OR UPDATE OR DELETE ON public.notices
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_tenders ON public.tenders;
CREATE TRIGGER trg_audit_tenders
  AFTER INSERT OR UPDATE OR DELETE ON public.tenders
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_events ON public.events;
CREATE TRIGGER trg_audit_events
  AFTER INSERT OR UPDATE OR DELETE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_site_settings ON public.site_settings;
CREATE TRIGGER trg_audit_site_settings
  AFTER INSERT OR UPDATE OR DELETE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_profiles ON public.profiles;
CREATE TRIGGER trg_audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();
