
-- 1) Settings table (singleton per alert_type)
CREATE TABLE public.security_alert_settings (
  alert_type text PRIMARY KEY,
  threshold int NOT NULL CHECK (threshold >= 2 AND threshold <= 100),
  window_minutes int NOT NULL CHECK (window_minutes >= 1 AND window_minutes <= 1440),
  cooldown_minutes int NOT NULL DEFAULT 30 CHECK (cooldown_minutes >= 0 AND cooldown_minutes <= 1440),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.security_alert_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view alert settings"
  ON public.security_alert_settings FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update alert settings"
  ON public.security_alert_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "No direct insert into alert settings"
  ON public.security_alert_settings FOR INSERT
  TO authenticated
  WITH CHECK (false);

CREATE POLICY "No direct delete on alert settings"
  ON public.security_alert_settings FOR DELETE
  TO authenticated
  USING (false);

CREATE OR REPLACE FUNCTION public._touch_alert_settings()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_touch_alert_settings
  BEFORE UPDATE ON public.security_alert_settings
  FOR EACH ROW EXECUTE FUNCTION public._touch_alert_settings();

INSERT INTO public.security_alert_settings (alert_type, threshold, window_minutes, cooldown_minutes)
VALUES ('sensitive_action_burst', 5, 10, 30);

-- 2) Per-actor cooldown tracker (only stores last fire time per actor+type)
CREATE TABLE public.security_alert_last_fired (
  alert_type text NOT NULL,
  actor_id uuid NOT NULL,
  fired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (alert_type, actor_id)
);

ALTER TABLE public.security_alert_last_fired ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view alert cooldowns"
  ON public.security_alert_last_fired FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "No direct write on alert cooldowns"
  ON public.security_alert_last_fired FOR INSERT
  TO authenticated
  WITH CHECK (false);

-- 3) Update get_recent_sensitive_action_bursts: nullable params + fallback
CREATE OR REPLACE FUNCTION public.get_recent_sensitive_action_bursts(
  _window_minutes integer DEFAULT NULL,
  _threshold integer DEFAULT NULL
)
RETURNS TABLE(actor_id uuid, actor_email text, actor_name text, action_count bigint, distinct_actions integer, first_at timestamptz, last_at timestamptz)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _is_service boolean := COALESCE(current_setting('request.jwt.claim.role', true) = 'service_role', false)
                         OR COALESCE(auth.role() = 'service_role', false);
  _w int;
  _t int;
BEGIN
  IF NOT (_is_service OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF _window_minutes IS NULL OR _threshold IS NULL THEN
    SELECT window_minutes, threshold
      INTO _w, _t
      FROM public.security_alert_settings
      WHERE alert_type = 'sensitive_action_burst';
  END IF;
  _w := COALESCE(_window_minutes, _w, 10);
  _t := COALESCE(_threshold, _t, 5);

  RETURN QUERY
  SELECT
    l.actor_id,
    COALESCE(p.email, l.actor_email) AS actor_email,
    p.full_name AS actor_name,
    COUNT(*)::bigint AS action_count,
    COUNT(DISTINCT l.action)::int AS distinct_actions,
    MIN(l.created_at) AS first_at,
    MAX(l.created_at) AS last_at
  FROM public.security_audit_log l
  LEFT JOIN public.profiles p ON p.id = l.actor_id
  WHERE l.actor_id IS NOT NULL
    AND l.action IN (
      'role_granted',
      'role_revoked',
      'feedback_deleted',
      'profile_updated_by_other'
    )
    AND l.created_at >= now() - make_interval(mins => _w)
    AND l.created_at <= now()
  GROUP BY l.actor_id, COALESCE(p.email, l.actor_email), p.full_name
  HAVING COUNT(*) >= _t
  ORDER BY COUNT(*) DESC;
END;
$function$;

-- 4) Update notify_sensitive_action_burst: cooldown via security_alert_last_fired
CREATE OR REPLACE FUNCTION public.notify_sensitive_action_burst(
  _actor_id uuid,
  _count integer,
  _window_minutes integer DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _is_service boolean := COALESCE(current_setting('request.jwt.claim.role', true) = 'service_role', false)
                         OR COALESCE(auth.role() = 'service_role', false);
  _admin_id uuid;
  _actor_name text;
  _title text;
  _msg text;
  _notified int := 0;
  _result uuid;
  _w int;
  _cooldown int;
  _last timestamptz;
BEGIN
  IF NOT (_is_service OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT window_minutes, cooldown_minutes
    INTO _w, _cooldown
    FROM public.security_alert_settings
    WHERE alert_type = 'sensitive_action_burst';
  _w := COALESCE(_window_minutes, _w, 10);
  _cooldown := COALESCE(_cooldown, 30);

  -- Cooldown check
  SELECT fired_at INTO _last
    FROM public.security_alert_last_fired
    WHERE alert_type = 'sensitive_action_burst' AND actor_id = _actor_id;

  IF _last IS NOT NULL AND _last > now() - make_interval(mins => _cooldown) THEN
    RETURN 0;
  END IF;

  SELECT COALESCE(full_name, email, _actor_id::text)
    INTO _actor_name
    FROM public.profiles
    WHERE id = _actor_id;
  IF _actor_name IS NULL THEN
    _actor_name := _actor_id::text;
  END IF;

  _title := '⚠ Atividade sensível anômala detectada';
  _msg := format(
    'O usuário %s executou %s ações sensíveis nos últimos %s minutos. Revise a Auditoria.',
    _actor_name, _count, _w
  );

  FOR _admin_id IN
    SELECT user_id FROM public.user_roles WHERE role = 'admin'::app_role
  LOOP
    _result := public.notify_user(
      _admin_id,
      'system',
      _title,
      _msg,
      '/configuracoes?tab=audit'
    );
    IF _result IS NOT NULL THEN
      _notified := _notified + 1;
    END IF;
  END LOOP;

  -- Record cooldown marker (upsert)
  INSERT INTO public.security_alert_last_fired (alert_type, actor_id, fired_at)
  VALUES ('sensitive_action_burst', _actor_id, now())
  ON CONFLICT (alert_type, actor_id) DO UPDATE SET fired_at = EXCLUDED.fired_at;

  RETURN _notified;
END;
$function$;

-- 5) Admin-only RPC to update settings + log audit event
CREATE OR REPLACE FUNCTION public.update_security_alert_settings(
  _alert_type text,
  _threshold integer,
  _window_minutes integer,
  _cooldown_minutes integer
)
RETURNS public.security_alert_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _old public.security_alert_settings;
  _new public.security_alert_settings;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF _threshold IS NULL OR _threshold < 2 OR _threshold > 100 THEN
    RAISE EXCEPTION 'Limiar deve estar entre 2 e 100';
  END IF;
  IF _window_minutes IS NULL OR _window_minutes < 1 OR _window_minutes > 1440 THEN
    RAISE EXCEPTION 'Janela deve estar entre 1 e 1440 minutos';
  END IF;
  IF _cooldown_minutes IS NULL OR _cooldown_minutes < 0 OR _cooldown_minutes > 1440 THEN
    RAISE EXCEPTION 'Cooldown deve estar entre 0 e 1440 minutos';
  END IF;

  SELECT * INTO _old FROM public.security_alert_settings WHERE alert_type = _alert_type;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tipo de alerta desconhecido: %', _alert_type;
  END IF;

  UPDATE public.security_alert_settings
    SET threshold = _threshold,
        window_minutes = _window_minutes,
        cooldown_minutes = _cooldown_minutes,
        updated_by = auth.uid(),
        updated_at = now()
    WHERE alert_type = _alert_type
    RETURNING * INTO _new;

  PERFORM public.log_security_event(
    'alert_settings_updated',
    to_jsonb(_old),
    to_jsonb(_new),
    NULL,
    'security_alert_settings',
    NULL
  );

  RETURN _new;
END;
$function$;
