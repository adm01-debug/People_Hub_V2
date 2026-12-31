-- Remove old D-3-only training reminder cron (any names that may exist) and
-- schedule the new unified training deadlines + 1:1 reminders crons.
--
-- CORRECAO 270101: as versoes anteriores apontavam para o projeto Supabase
-- `ylwiaaelvwkdaocpojke` (projeto de outro ambiente) e levavam a anon key
-- escrita na migration. O projeto oficial e `smcbyapunlwwukpoixrj`
-- (supabase/config.toml) e as edge functions aceitam `x-cron-secret`
-- (notify-training-deadlines/index.ts:135-144). O segredo e lido do Vault,
-- nunca do arquivo versionado.

DO $$
DECLARE
  jid bigint;
  v_secret text;
BEGIN
  FOR jid IN
    SELECT jobid FROM cron.job
    WHERE jobname IN (
      'notify-training-due-soon-daily',
      'notify-training-due-soon',
      'invoke-notify-training-due-soon',
      'notify-training-deadlines-daily',
      'notify-one-on-one-reminders-hourly'
    )
  LOOP
    PERFORM cron.unschedule(jid);
  END LOOP;

  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR v_secret = '' THEN
    RAISE EXCEPTION
      'Segredo cron_secret ausente em vault.decrypted_secrets. Crie com: select vault.create_secret(''<valor>'', ''cron_secret'');'
      USING HINT = 'Nenhum cron foi agendado para nao invocar as edge functions sem autenticacao.';
  END IF;

  -- New: training deadlines (D-7, D-3, D-1, D+0, D+7) -- diario 12:00 UTC (~09:00 BRT)
  PERFORM cron.schedule(
    'notify-training-deadlines-daily',
    '0 12 * * *',
    format($job$
      SELECT net.http_post(
        url := 'https://smcbyapunlwwukpoixrj.supabase.co/functions/v1/notify-training-deadlines',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', %L
        ),
        body := jsonb_build_object('triggered_at', now())
      ) AS request_id;
    $job$, v_secret)
  );

  -- New: 1:1 reminders (D-1 24h ahead window + D+0 day-of) -- de hora em hora
  PERFORM cron.schedule(
    'notify-one-on-one-reminders-hourly',
    '0 * * * *',
    format($job$
      SELECT net.http_post(
        url := 'https://smcbyapunlwwukpoixrj.supabase.co/functions/v1/notify-one-on-one-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', %L
        ),
        body := jsonb_build_object('triggered_at', now())
      ) AS request_id;
    $job$, v_secret)
  );
END $$;
