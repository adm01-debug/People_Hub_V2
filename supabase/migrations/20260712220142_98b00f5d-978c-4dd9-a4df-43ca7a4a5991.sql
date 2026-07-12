CREATE OR REPLACE FUNCTION public.get_security_audit_by_actor(
  _actor_id uuid,
  _action text DEFAULT NULL,
  _since timestamptz DEFAULT NULL,
  _until timestamptz DEFAULT NULL,
  _limit int DEFAULT 50,
  _offset int DEFAULT 0
)
RETURNS TABLE(
  out_id uuid,
  out_created_at timestamptz,
  out_action text,
  out_target_table text,
  out_target_id uuid,
  out_target_user_id uuid,
  out_target_user_name text,
  out_target_user_email text,
  out_old_data jsonb,
  out_new_data jsonb,
  out_total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH filtered AS (
    SELECT l.*
    FROM public.security_audit_log l
    WHERE l.actor_id = _actor_id
      AND (_action IS NULL OR l.action = _action)
      AND (_since IS NULL OR l.created_at >= _since)
      AND (_until IS NULL OR l.created_at <= _until)
  ),
  counted AS (SELECT count(*)::bigint AS total FROM filtered)
  SELECT
    f.id,
    f.created_at,
    f.action,
    f.target_table,
    f.target_id,
    f.target_user_id,
    pt.full_name,
    pt.email,
    f.old_data,
    f.new_data,
    (SELECT total FROM counted)
  FROM filtered f
  LEFT JOIN public.profiles pt ON pt.id = f.target_user_id
  ORDER BY f.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.get_security_audit_by_actor(uuid, text, timestamptz, timestamptz, int, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_security_audit_by_actor(uuid, text, timestamptz, timestamptz, int, int) TO authenticated;