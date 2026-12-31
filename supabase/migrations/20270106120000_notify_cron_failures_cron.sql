-- Agenda a edge function notify-cron-failures: a function, a RPC
-- (get_cron_failures_recent) e o guard de auth ja existiam na main, mas nenhum
-- cron a invocava — o job "notify-cron-failures-every-5min" descrito em
-- src/test/regressions/job-history-view.test.tsx nunca foi criado.
-- Janela da function = 10 min; cadencia de 5 min garante deteccao sem buraco.
--
-- Ordem obrigatoria (modelo canonico): o segredo e validado ANTES de qualquer
-- unschedule, para que uma falha de segredo nao derrube um agendamento valido.

DO $$
DECLARE
  v_secret text;
BEGIN
  SELECT decrypted_secret
  INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR v_secret = '' THEN
    RAISE EXCEPTION
      'Segredo cron_secret ausente em vault.decrypted_secrets. Crie com: select vault.create_secret(''<valor>'', ''cron_secret'');'
      USING HINT = 'Nenhum cron foi agendado para nao invocar a edge function sem autenticacao.';
  END IF;

  -- Idempotencia: remove agendamento anterior com o mesmo nome, se houver.
  PERFORM cron.unschedule(jobid)
  FROM cron.job
  WHERE jobname = 'notify-cron-failures-every-5min';

  PERFORM cron.schedule(
    'notify-cron-failures-every-5min',
    '*/5 * * * *',
    format($job$
      SELECT net.http_post(
        url := 'https://smcbyapunlwwukpoixrj.supabase.co/functions/v1/notify-cron-failures',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', %L
        ),
        body := jsonb_build_object('triggered_at', now())
      ) AS request_id;
    $job$, v_secret)
  );
END
$$;
