CREATE OR REPLACE FUNCTION public.get_security_audit_log(
  _limit int DEFAULT 25,
  _offset int DEFAULT 0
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
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    l.id,
    l.actor_id,
    COALESCE(pa.email, l.actor_email) AS actor_email,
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
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY l.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
$$;

REVOKE ALL ON FUNCTION public.get_security_audit_log(int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_security_audit_log(int, int) TO authenticated;