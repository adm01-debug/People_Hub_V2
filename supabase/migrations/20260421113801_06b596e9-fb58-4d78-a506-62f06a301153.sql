DROP FUNCTION IF EXISTS public.get_rate_limit_hits(int);

CREATE OR REPLACE FUNCTION public.get_rate_limit_hits(
  _limit int DEFAULT 25,
  _offset int DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  actor_id uuid,
  type text,
  title text,
  window_start timestamptz,
  hit_count int,
  created_at timestamptz,
  actor_email text,
  actor_name text,
  recipient_name text,
  recipient_email text,
  total_count bigint
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    h.id, h.user_id, h.actor_id, h.type, h.title,
    h.window_start, h.hit_count, h.created_at,
    pa.email AS actor_email,
    pa.full_name AS actor_name,
    pr.full_name AS recipient_name,
    pr.email AS recipient_email,
    COUNT(*) OVER() AS total_count
  FROM public.notification_rate_limit_hits h
  LEFT JOIN public.profiles pa ON pa.id = h.actor_id
  LEFT JOIN public.profiles pr ON pr.id = h.user_id
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY h.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
$$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hits(int, int) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hits(int, int) TO authenticated;