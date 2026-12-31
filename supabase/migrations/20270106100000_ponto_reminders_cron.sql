-- Agenda o cron do ponto-reminders.
--
-- CORRECAO 270101: o comentario em supabase/functions/ponto-reminders/index.ts:2
-- afirmava "Executado periodicamente via pg_cron (a cada 5 min)", mas nenhum
-- cron.schedule referenciava aquela funcao em nenhuma migration: os lembretes
-- de bater ponto nunca foram disparados. Como a funcao tambem nao validava
-- autorizacao, o simples fato de estar publica significava que qualquer um
-- poderia invoca-la a mao.
--
-- Esta migration agenda o cron no mesmo modelo de 20260422111634: segredo lido
-- do Vault (nunca versionado) e header x-cron-secret, que a funcao agora exige.
-- A janela de disparo (WINDOW_MIN = 10 min) cabe no intervalo de 5 minutos.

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

  -- So desagenda o job anterior depois de confirmar o segredo: migration que
  -- falha por segredo ausente nao pode deixar o sistema sem agendamento.
  FOR jid IN
    SELECT jobid FROM cron.job
    WHERE jobname IN ('ponto-reminders-every-5min')
  LOOP
    PERFORM cron.unschedule(jid);
  END LOOP;

  -- Lembretes de entrada/saida: a cada 5 min, dias uteis (a propria funcao
  -- pula sabado/domingo e respeita feriados, ausencias e dedupe do dia).
  PERFORM cron.schedule(
    'ponto-reminders-every-5min',
    '*/5 * * * *',
    format($job$
      SELECT net.http_post(
        url := 'https://smcbyapunlwwukpoixrj.supabase.co/functions/v1/ponto-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', %L
        ),
        body := jsonb_build_object('triggered_at', now())
      ) AS request_id;
    $job$, v_secret)
  );
END $$;