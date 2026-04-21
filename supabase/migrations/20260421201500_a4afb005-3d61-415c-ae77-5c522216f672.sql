-- Update get_rate_limit_hits to support search/period/type filters
CREATE OR REPLACE FUNCTION public.get_rate_limit_hits(
  _limit integer DEFAULT 25,
  _offset integer DEFAULT 0,
  _search text DEFAULT NULL,
  _since timestamptz DEFAULT NULL,
  _type text DEFAULT NULL
)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  actor_id uuid,
  type text,
  title text,
  window_start timestamp with time zone,
  hit_count integer,
  created_at timestamp with time zone,
  actor_email text,
  actor_name text,
  recipient_name text,
  recipient_email text,
  total_count bigint
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    AND (_since IS NULL OR h.created_at >= _since)
    AND (_type IS NULL OR _type = '' OR _type = 'all' OR h.type = _type)
    AND (
      _search IS NULL OR _search = '' OR (
        pa.full_name ILIKE '%' || _search || '%'
        OR pa.email ILIKE '%' || _search || '%'
        OR pr.full_name ILIKE '%' || _search || '%'
        OR pr.email ILIKE '%' || _search || '%'
      )
    )
  ORDER BY h.created_at DESC
  LIMIT GREATEST(_limit, 1)
  OFFSET GREATEST(_offset, 0);
$function$;

-- Distinct types helper for populating the filter select
CREATE OR REPLACE FUNCTION public.get_rate_limit_hit_types()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(array_agg(DISTINCT type ORDER BY type), '{}')
  FROM public.notification_rate_limit_hits
  WHERE public.has_role(auth.uid(), 'admin'::app_role);
$function$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hit_types() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hit_types() TO authenticated;