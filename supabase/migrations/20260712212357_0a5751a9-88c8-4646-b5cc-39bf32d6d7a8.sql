
CREATE INDEX IF NOT EXISTS idx_cal_created_at_desc
  ON public.compensation_alert_log (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cal_severity_created_at
  ON public.compensation_alert_log (severity, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cal_user_created_at
  ON public.compensation_alert_log (user_id, created_at DESC);
