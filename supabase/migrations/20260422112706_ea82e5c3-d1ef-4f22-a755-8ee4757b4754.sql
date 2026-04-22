-- Composite index for efficient burst detection
CREATE INDEX IF NOT EXISTS idx_sec_audit_actor_action_created
  ON public.security_audit_log (actor_id, action, created_at DESC);

-- Detection function: returns actors with N+ sensitive actions in window
CREATE OR REPLACE FUNCTION public.get_recent_sensitive_action_bursts(
  _window_minutes int DEFAULT 10,
  _threshold int DEFAULT 5
)
RETURNS TABLE(
  actor_id uuid,
  actor_email text,
  actor_name text,
  action_count bigint,
  distinct_actions int,
  first_at timestamptz,
  last_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _is_service boolean := COALESCE(current_setting('request.jwt.claim.role', true) = 'service_role', false)
                         OR COALESCE(auth.role() = 'service_role', false);
BEGIN
  -- Allow: admins OR service role (edge function / tests)
  IF NOT (_is_service OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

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
    -- SENSITIVE_ACTIONS whitelist: any change requires a new migration.
    AND l.action IN (
      'role_granted',
      'role_revoked',
      'feedback_deleted',
      'profile_updated_by_other'
    )
    AND l.created_at >= now() - make_interval(mins => _window_minutes)
    AND l.created_at <= now()
  GROUP BY l.actor_id, COALESCE(p.email, l.actor_email), p.full_name
  HAVING COUNT(*) >= _threshold
  ORDER BY COUNT(*) DESC;
END;
$function$;

-- Notification dispatcher: alerts every admin about an actor's burst
CREATE OR REPLACE FUNCTION public.notify_sensitive_action_burst(
  _actor_id uuid,
  _count int,
  _window_minutes int DEFAULT 10
)
RETURNS int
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
BEGIN
  IF NOT (_is_service OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'not authorized';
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
    _actor_name, _count, _window_minutes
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

  RETURN _notified;
END;
$function$;