-- 1. Add version column for optimistic locking
ALTER TABLE public.objectives ADD COLUMN version int NOT NULL DEFAULT 1;
ALTER TABLE public.key_results ADD COLUMN version int NOT NULL DEFAULT 1;
ALTER TABLE public.evaluations ADD COLUMN version int NOT NULL DEFAULT 1;

-- 2. Trigger to auto-increment version on update
CREATE OR REPLACE FUNCTION public.increment_version()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.version = OLD.version + 1;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_objectives_version
BEFORE UPDATE ON public.objectives
FOR EACH ROW EXECUTE FUNCTION public.increment_version();

CREATE TRIGGER trg_key_results_version
BEFORE UPDATE ON public.key_results
FOR EACH ROW EXECUTE FUNCTION public.increment_version();

CREATE TRIGGER trg_evaluations_version
BEFORE UPDATE ON public.evaluations
FOR EACH ROW EXECUTE FUNCTION public.increment_version();

-- 3. Documentation for notification_rate_limits (managed via SECURITY DEFINER)
COMMENT ON TABLE public.notification_rate_limits IS 'Rate limiting state. RLS is enabled with no policies (secure by default), access is exclusively via SECURITY DEFINER functions.';
COMMENT ON TABLE public.notification_rate_limit_hits IS 'Audit of rate limit hits. Access is exclusively via SECURITY DEFINER functions.';
