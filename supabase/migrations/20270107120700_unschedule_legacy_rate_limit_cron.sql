-- Achado 8 do docs/estado/07: dois jobs do pg_cron limpavam a mesma tabela.
--
--   20260420171042 -> 'cleanup-notification-rate-limits'      (*/10)  cleanup_notification_rate_limits()
--   20260712212750 -> 'cleanup-rate-limits-every-15min'       (*/15)  cleanup_notification_rate_limits(1000, 50, true)
--
-- A migration de 20260712212750 passou a usar a assinatura com logging
-- (dry_run = true, que registra em cleanup_run_log) mas nao desagendou o job
-- anterior, de modo que a funcao continuava sendo chamada duas vezes por hora,
-- uma delas sem logging. Mantemos somente o job de */15, que e o que alimenta
-- o historico de limpezas e a checagem de staleness.

DO $$
DECLARE _jobid bigint;
BEGIN
  SELECT jobid INTO _jobid FROM cron.job WHERE jobname = 'cleanup-notification-rate-limits';
  IF _jobid IS NOT NULL THEN
    PERFORM cron.unschedule(_jobid);
  END IF;
END $$;