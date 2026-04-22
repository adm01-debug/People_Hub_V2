-- Table to store per-user, per-view preferences (filters, etc.)
CREATE TABLE IF NOT EXISTS public.user_view_preferences (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  view_key text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, view_key)
);

ALTER TABLE public.user_view_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own view prefs"
  ON public.user_view_preferences
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users insert own view prefs"
  ON public.user_view_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users update own view prefs"
  ON public.user_view_preferences
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users delete own view prefs"
  ON public.user_view_preferences
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Touch updated_at on UPDATE
CREATE TRIGGER trg_uvp_updated_at
  BEFORE UPDATE ON public.user_view_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Validation trigger: whitelist view_key and ensure data is a JSON object
CREATE OR REPLACE FUNCTION public.validate_user_view_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.view_key NOT IN (
    'audit-log:filters',
    'rate-limit-hits:filters',
    'cron-runs:filters',
    'notificacoes:filters'
  ) THEN
    RAISE EXCEPTION 'invalid view_key: %', NEW.view_key;
  END IF;

  IF NEW.data IS NULL OR jsonb_typeof(NEW.data) <> 'object' THEN
    RAISE EXCEPTION 'data must be a JSON object';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_uvp_validate
  BEFORE INSERT OR UPDATE ON public.user_view_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_user_view_preferences();

-- Enable realtime for cross-device sync
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_view_preferences;