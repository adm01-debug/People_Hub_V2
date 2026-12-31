-- Agenda o cron da avaliacao de banco de horas x regras de compensacao.
--
-- CORRECAO 270101: `notify-compensation-alerts` ja validava `x-cron-secret`
-- (index.ts:130-137), mas nenhum cron.schedule apontava para a funcao -- o
-- lembrete de severidade `critical` nunca disparou. Achado registrado em
-- docs/estado/08-backend-ci-e-documentacao.md:53 e
-- docs/estado/10-verificacao-codigo-morto.md:306.
--
-- Projeto oficial `smcbyapunlwwukpoixrj` (supabase/config.toml). O segredo vem
-- do Vault, nunca do arquivo versionado. Semana util as 22:00 UTC (~19:00 BRT),
-- depois da ultima batida do dia -- o calculo nao faz sentido no fim de semana.

DO $$
DECLARE
  jid bigint;
  v_secret text;
BEGIN
  SELECT decrypted_secret INTO v_secret
  FROM vault.decrypted_secrets
  WHERE name = 'cron_secret'
  LIMIT 1;

  IF v_secret IS NULL OR v_secret = '' THEN
    RAISE EXCEPTION
      'Segredo cron_secret ausente em vault.decrypted_secrets. Crie com: select vault.create_secret(''<valor>'', ''cron_secret'');'
      USING HINT = 'Nenhum cron foi agendado para nao invocar a edge function sem autenticacao.';
  END IF;

  FOR jid IN
    SELECT jobid FROM cron.job
    WHERE jobname IN (
      'notify-compensation-alerts-daily',
      'notify-compensation-alerts'
    )
  LOOP
    PERFORM cron.unschedule(jid);
  END LOOP;

  PERFORM cron.schedule(
    'notify-compensation-alerts-daily',
    '0 22 * * 1-5',
    format($job$
      SELECT net.http_post(
        url := 'https://smcbyapunlwwukpoixrj.supabase.co/functions/v1/notify-compensation-alerts',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', %L
        ),
        body := jsonb_build_object('triggered_at', now())
      ) AS request_id;
    $job$, v_secret)
  );
END $$;
