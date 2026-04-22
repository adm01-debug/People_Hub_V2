CREATE OR REPLACE FUNCTION public.get_security_audit_log(
  _limit integer DEFAULT 25,
  _offset integer DEFAULT 0,
  _action text DEFAULT NULL,
  _actor_search text DEFAULT NULL,
  _target_table text DEFAULT NULL,
  _target_id_search text DEFAULT NULL,
  _target_user_search text DEFAULT NULL,
  _date_from timestamptz DEFAULT NULL,
  _date_to timestamptz DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  actor_id uuid,
  actor_email text,
  actor_name text,
  action text,
  target_table text,
  target_id uuid,
  target_user_id uuid,
  target_user_name text,
  target_user_email text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz,
  total_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    l.id,
    l.actor_id,
    l.actor_email,
    pa.full_name AS actor_name,
    l.action,
    l.target_table,
    l.target_id,
    l.target_user_id,
    pt.full_name AS target_user_name,
    pt.email AS target_user_email,
    l.old_data,
    l.new_data,
    l.created_at,
    COUNT(*) OVER() AS total_count
  FROM public.security_audit_log l
  LEFT JOIN public.profiles pa ON pa.id = l.actor_id
  LEFT JOIN public.profiles pt ON pt.id = l.target_user_id
  WHERE has_role(auth.uid(), 'admin'::app_role)
    AND (_action IS NULL OR l.action = _action)
    AND (
      _actor_search IS NULL OR _actor_search = ''
      OR pa.email ILIKE '%' || _actor_search || '%'
      OR pa.full_name ILIKE '%' || _actor_search || '%'
      OR l.actor_email ILIKE '%' || _actor_search || '%'
    )
    AND (_target_table IS NULL OR _target_table = '' OR l.target_table = _target_table)
    AND (
      _target_id_search IS NULL OR _target_id_search = ''
      OR l.target_id::text ILIKE _target_id_search || '%'
    )
    AND (
      _target_user_search IS NULL OR _target_user_search = ''
      OR pt.email ILIKE '%' || _target_user_search || '%'
      OR pt.full_name ILIKE '%' || _target_user_search || '%'
      OR l.target_user_id::text ILIKE _target_user_search || '%'
    )
    AND (_date_from IS NULL OR l.created_at >= _date_from)
    AND (_date_to IS NULL OR l.created_at <= _date_to)
  ORDER BY l.created_at DESC
  LIMIT _limit
  OFFSET _offset
$$;