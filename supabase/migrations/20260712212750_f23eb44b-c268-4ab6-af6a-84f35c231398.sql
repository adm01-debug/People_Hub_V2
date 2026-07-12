
SELECT cron.schedule(
  'cleanup-rate-limits-every-15min',
  '*/15 * * * *',
  $$ SELECT public.cleanup_notification_rate_limits(1000, 50, true); $$
)
WHERE NOT EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'cleanup-rate-limits-every-15min'
);
