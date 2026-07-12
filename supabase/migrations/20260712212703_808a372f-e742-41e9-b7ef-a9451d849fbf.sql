
CREATE OR REPLACE FUNCTION public.check_cleanup_staleness()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _expected text[] := ARRAY['notification_rate_limits', 'notification_rate_limit_hits', 'compensation_alert_log'];
  _t text;
  _last timestamptz;
  _stale text[] := ARRAY[]::text[];
  _last_alert timestamptz;
  _admin uuid;
  _notified int := 0;
  _msg text;
BEGIN
  FOREACH _t IN ARRAY _expected LOOP
    SELECT max(created_at) INTO _last
      FROM public.cleanup_run_log WHERE table_name = _t;
    IF _last IS NULL OR _last < now() - interval '24 hours' THEN
      _stale := array_append(_stale, _t || ' (' || COALESCE(to_char(_last, 'YYYY-MM-DD HH24:MI'), 'nunca') || ')');
    END IF;
  END LOOP;

  IF array_length(_stale, 1) IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'stale', '[]'::jsonb);
  END IF;

  -- Cooldown de 6h por instância NULL (alerta global)
  SELECT fired_at INTO _last_alert
    FROM public.security_alert_last_fired
    WHERE actor_id IS NULL AND alert_type = 'cleanup_stale';
  IF _last_alert IS NOT NULL AND _last_alert > now() - interval '6 hours' THEN
    RETURN jsonb_build_object('ok', false, 'stale', to_jsonb(_stale), 'skipped', 'cooldown');
  END IF;

  _msg := 'Rotinas de limpeza sem execução há mais de 24h: ' || array_to_string(_stale, ', ');

  FOR _admin IN SELECT user_id FROM public.user_roles WHERE role = 'admin' LOOP
    PERFORM public.notify_user(
      _user_id := _admin,
      _type := 'system',
      _title := '⚠ Cleanup parado',
      _message := _msg,
      _link := '/configuracoes?tab=audit'
    );
    _notified := _notified + 1;
  END LOOP;

  INSERT INTO public.security_alert_last_fired (actor_id, alert_type, fired_at)
  VALUES (NULL, 'cleanup_stale', now())
  ON CONFLICT (actor_id, alert_type) DO UPDATE SET fired_at = EXCLUDED.fired_at;

  PERFORM public.log_security_event(
    'cleanup_stale_alert',
    'cleanup_run_log',
    NULL,
    NULL,
    NULL,
    jsonb_build_object('stale', _stale, 'notified_admins', _notified)
  );

  RETURN jsonb_build_object('ok', false, 'stale', to_jsonb(_stale), 'notified', _notified);
END;
$$;

-- security_alert_last_fired precisa aceitar actor_id NULL: garantir constraint compatível
ALTER TABLE public.security_alert_last_fired
  DROP CONSTRAINT IF EXISTS security_alert_last_fired_pkey;

CREATE UNIQUE INDEX IF NOT EXISTS security_alert_last_fired_actor_null_uidx
  ON public.security_alert_last_fired (alert_type)
  WHERE actor_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS security_alert_last_fired_actor_uidx
  ON public.security_alert_last_fired (actor_id, alert_type)
  WHERE actor_id IS NOT NULL;

-- Agendar de hora em hora
SELECT cron.schedule(
  'check-cleanup-staleness-hourly',
  '0 * * * *',
  $$ SELECT public.check_cleanup_staleness(); $$
)
WHERE NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'check-cleanup-staleness-hourly');
