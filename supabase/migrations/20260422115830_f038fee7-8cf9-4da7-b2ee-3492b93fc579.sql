CREATE OR REPLACE FUNCTION public.notify_sensitive_action_burst(
  _actor_id uuid,
  _count integer,
  _window_minutes integer DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _w integer;
  _cooldown integer;
  _last_fired timestamptz;
  _admin_id uuid;
  _notified integer := 0;
  _actor_name text;
  _msg text;
  _link text;
  _ids uuid[];
  _first_at timestamptz;
  _last_at timestamptz;
  _ids_preview text;
  _ids_total integer;
  _highlight_ids uuid[];
  _highlight_param text;
BEGIN
  -- Resolve window/cooldown from settings if not provided
  SELECT window_minutes, cooldown_minutes
    INTO _w, _cooldown
    FROM public.security_alert_settings
   WHERE alert_type = 'sensitive_action_burst';

  _w := COALESCE(_window_minutes, _w, 10);
  _cooldown := COALESCE(_cooldown, 30);

  -- Cooldown check: skip if last fired for this actor was within cooldown window
  SELECT fired_at
    INTO _last_fired
    FROM public.security_alert_last_fired
   WHERE actor_id = _actor_id
     AND alert_type = 'sensitive_action_burst';

  IF _last_fired IS NOT NULL
     AND _last_fired >= now() - make_interval(mins => _cooldown) THEN
    RETURN 0;
  END IF;

  -- Resolve actor display name (fallback to actor_id)
  SELECT COALESCE(p.full_name, _actor_id::text)
    INTO _actor_name
    FROM public.profiles p
   WHERE p.id = _actor_id;
  _actor_name := COALESCE(_actor_name, _actor_id::text);

  -- Collect event IDs in the window
  SELECT array_agg(id ORDER BY created_at), min(created_at), max(created_at)
    INTO _ids, _first_at, _last_at
    FROM public.security_audit_log
   WHERE actor_id = _actor_id
     AND action IN ('role_granted','role_revoked','feedback_deleted','profile_updated_by_other')
     AND created_at >= now() - make_interval(mins => _w)
     AND created_at <= now();

  _ids_total := COALESCE(array_length(_ids, 1), 0);

  -- Build preview: up to 10 truncated IDs, with "(+N mais)" suffix if needed
  IF _ids_total > 0 THEN
    SELECT string_agg(substring(uid::text, 1, 8), ', ' ORDER BY ord)
      INTO _ids_preview
      FROM (
        SELECT uid, ord FROM unnest(_ids) WITH ORDINALITY AS t(uid, ord)
         ORDER BY ord
         LIMIT 10
      ) sub;
    IF _ids_total > 10 THEN
      _ids_preview := _ids_preview || ' (+' || (_ids_total - 10)::text || ' mais)';
    END IF;
  ELSE
    _ids_preview := '—';
  END IF;

  -- Cap highlight to 50 IDs
  IF _ids_total > 50 THEN
    _highlight_ids := _ids[1:50];
  ELSE
    _highlight_ids := COALESCE(_ids, ARRAY[]::uuid[]);
  END IF;

  IF COALESCE(array_length(_highlight_ids, 1), 0) > 0 THEN
    SELECT string_agg(uid::text, ',' ORDER BY ord)
      INTO _highlight_param
      FROM unnest(_highlight_ids) WITH ORDINALITY AS t(uid, ord);
  ELSE
    _highlight_param := '';
  END IF;

  _msg := format(
    'O usuário %s executou %s ações sensíveis nos últimos %s minutos.' || E'\n' || 'Eventos: %s',
    _actor_name, _count, _w, _ids_preview
  );

  -- Build link with actor + window + highlight (omit from/to/highlight if no events)
  IF _ids_total > 0 AND _first_at IS NOT NULL AND _last_at IS NOT NULL THEN
    _link := format(
      '/configuracoes?tab=audit&actor=%s&from=%s&to=%s&highlight=%s',
      _actor_id::text,
      to_char(_first_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      to_char(_last_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      _highlight_param
    );
  ELSE
    _link := format('/configuracoes?tab=audit&actor=%s', _actor_id::text);
  END IF;

  -- Notify all admins
  FOR _admin_id IN
    SELECT user_id FROM public.user_roles WHERE role = 'admin'
  LOOP
    PERFORM public.notify_user(
      _user_id := _admin_id,
      _type := 'system',
      _title := 'Alerta de segurança: burst de ações sensíveis',
      _message := _msg,
      _link := _link
    );
    _notified := _notified + 1;
  END LOOP;

  -- Record cooldown timestamp
  INSERT INTO public.security_alert_last_fired (actor_id, alert_type, fired_at)
  VALUES (_actor_id, 'sensitive_action_burst', now())
  ON CONFLICT (actor_id, alert_type)
  DO UPDATE SET fired_at = EXCLUDED.fired_at;

  RETURN _notified;
END;
$$;