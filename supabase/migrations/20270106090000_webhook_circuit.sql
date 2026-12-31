-- ============================================================
-- Circuito de webhooks: produtores + drenagem da fila.
--
-- A migration 20260717115813 criou webhook_subscriptions,
-- webhook_deliveries e enqueue_webhook, mas nada enfileirava
-- ("utilizada por triggers futuras") e nada drenava a fila. Esta
-- migration fecha o circuito:
--   1. triggers de dominio chamando enqueue_webhook;
--   2. cron que invoca a edge function webhook-dispatch.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Produtores
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.tg_enqueue_employee_webhook()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.enqueue_webhook(
      'employee.created',
      jsonb_build_object(
        'id', NEW.id,
        'full_name', NEW.full_name,
        'email', NEW.email,
        'department', NEW.department,
        'job_title', NEW.job_title,
        'created_at', NEW.created_at
      )
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Evita ruido: so dispara quando o cadastro muda de fato, nao a cada
    -- acesso (last_seen / updated_at).
    IF NEW.full_name IS DISTINCT FROM OLD.full_name
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.department IS DISTINCT FROM OLD.department
       OR NEW.job_title IS DISTINCT FROM OLD.job_title THEN
      PERFORM public.enqueue_webhook(
        'employee.updated',
        jsonb_build_object(
          'id', NEW.id,
          'full_name', NEW.full_name,
          'email', NEW.email,
          'department', NEW.department,
          'job_title', NEW.job_title,
          'updated_at', NEW.updated_at
        )
      );
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.tg_enqueue_employee_webhook() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_profiles_enqueue_webhook ON public.profiles;
CREATE TRIGGER trg_profiles_enqueue_webhook
  AFTER INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.tg_enqueue_employee_webhook();

-- ------------------------------------------------------------
-- 2. Drenagem
-- ------------------------------------------------------------
DO $$
DECLARE
  jid bigint;
  v_secret text;
BEGIN
  FOR jid IN
    SELECT jobid FROM cron.job WHERE jobname = 'webhook-dispatch-every-minute'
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
      USING HINT = 'Nenhum cron foi agendado para nao invocar a edge function sem autenticacao.';
  END IF;

  PERFORM cron.schedule(
    'webhook-dispatch-every-minute',
    '* * * * *',
    format($job$
      SELECT net.http_post(
        url := 'https://smcbyapunlwwukpoixrj.supabase.co/functions/v1/webhook-dispatch',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', %L
        ),
        body := jsonb_build_object('triggered_at', now()),
        timeout_milliseconds := 25000
      ) AS request_id;
    $job$, v_secret)
  );
END;
$$;

COMMENT ON FUNCTION public.tg_enqueue_employee_webhook() IS
  'Enfileira employee.created/employee.updated em webhook_deliveries quando public.profiles muda de fato.';