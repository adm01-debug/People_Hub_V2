
CREATE TABLE public.compensation_alert_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  balance_min integer NOT NULL,
  over_cap_min integer NOT NULL DEFAULT 0,
  under_cap_min integer NOT NULL DEFAULT 0,
  severity text NOT NULL CHECK (severity IN ('ok','warning','critical')),
  notified boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.compensation_alert_log TO authenticated;
GRANT ALL ON public.compensation_alert_log TO service_role;

ALTER TABLE public.compensation_alert_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view compensation alerts"
  ON public.compensation_alert_log
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role manages compensation alerts"
  ON public.compensation_alert_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX idx_compensation_alert_log_user_created
  ON public.compensation_alert_log (user_id, created_at DESC);

CREATE INDEX idx_compensation_alert_log_created
  ON public.compensation_alert_log (created_at DESC);
