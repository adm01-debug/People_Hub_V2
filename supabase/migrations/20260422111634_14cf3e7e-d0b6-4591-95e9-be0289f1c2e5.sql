-- Remove old D-3-only training reminder cron (any names that may exist) and
-- schedule the new unified training deadlines + 1:1 reminders crons.

DO $$
DECLARE
  jid bigint;
BEGIN
  FOR jid IN
    SELECT jobid FROM cron.job
    WHERE jobname IN (
      'notify-training-due-soon-daily',
      'notify-training-due-soon',
      'invoke-notify-training-due-soon'
    )
  LOOP
    PERFORM cron.unschedule(jid);
  END LOOP;
END $$;

-- New: training deadlines (D-7, D-3, D-1, D+0, D+7) — daily 12:00 UTC (~09:00 BRT)
SELECT cron.schedule(
  'notify-training-deadlines-daily',
  '0 12 * * *',
  $$
  SELECT net.http_post(
    url := 'https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/notify-training-deadlines',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlsd2lhYWVsdndrZGFvY3BvamtlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjIyNDIsImV4cCI6MjA5MjAzODI0Mn0.BY9EGKK2S01DMHp0lSuQIQleVUrgwlPUgYioH3nv_yg'
    ),
    body := jsonb_build_object('triggered_at', now())
  ) AS request_id;
  $$
);

-- New: 1:1 reminders (D-1 24h ahead window + D+0 day-of) — every hour
SELECT cron.schedule(
  'notify-one-on-one-reminders-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://ylwiaaelvwkdaocpojke.supabase.co/functions/v1/notify-one-on-one-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlsd2lhYWVsdndrZGFvY3BvamtlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjIyNDIsImV4cCI6MjA5MjAzODI0Mn0.BY9EGKK2S01DMHp0lSuQIQleVUrgwlPUgYioH3nv_yg'
    ),
    body := jsonb_build_object('triggered_at', now())
  ) AS request_id;
  $$
);
