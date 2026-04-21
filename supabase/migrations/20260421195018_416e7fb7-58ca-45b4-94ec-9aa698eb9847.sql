-- Composite index on notification_rate_limits (user_id, window_start DESC)
-- Prepares for future per-user cleanups and supports notify_user lookups by user_id+window.
-- Does NOT replace idx_nrl_window_start, which still serves the global time-based cleanup.
CREATE INDEX IF NOT EXISTS idx_nrl_user_window
  ON public.notification_rate_limits (user_id, window_start DESC);

COMMENT ON INDEX public.idx_nrl_user_window IS
  'Composite index supporting per-user rate limit lookups (user_id =, window_start range/order). Complements idx_nrl_window_start used by the global time-based cleanup.';

ANALYZE public.notification_rate_limits;