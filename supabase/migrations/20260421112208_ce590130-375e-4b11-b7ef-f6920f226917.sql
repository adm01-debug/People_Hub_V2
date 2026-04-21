CREATE INDEX IF NOT EXISTS idx_nrl_window_start
  ON public.notification_rate_limits (window_start);