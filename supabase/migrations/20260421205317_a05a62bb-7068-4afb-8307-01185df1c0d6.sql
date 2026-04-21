-- Drop the older 2-arg overload to avoid ambiguity, keep evolving the 5-arg signature into a 7-arg one
DROP FUNCTION IF EXISTS public.get_rate_limit_hits(integer, integer);
DROP FUNCTION IF EXISTS public.get_rate_limit_hits(integer, integer, text, timestamptz, text);

CREATE OR REPLACE FUNCTION public.get_rate_limit_hits(
  _limit integer DEFAULT 25,
  _offset integer DEFAULT 0,
  _search text DEFAULT NULL,
  _since timestamptz DEFAULT NULL,
  _type text DEFAULT NULL,
  _order_by text DEFAULT 'created_at',
  _order_dir text DEFAULT 'desc'
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  actor_id uuid,
  type text,
  title text,
  window_start timestamptz,
  hit_count integer,
  created_at timestamptz,
  actor_email text,
  actor_name text,
  recipient_name text,
  recipient_email text,
  total_count bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

  RETURN QUERY
  WITH filtered AS (
    SELECT
      nrlh.id,
      nrlh.user_id,
      nrlh.actor_id,
      nrlh.type,
      nrlh.title,
      nrlh.window_start,
      nrlh.hit_count,
      nrlh.created_at,
      ap.email      AS actor_email,
      ap.full_name  AS actor_name,
      rp.full_name  AS recipient_name,
      rp.email      AS recipient_email
    FROM public.notification_rate_limit_hits nrlh
    LEFT JOIN public.profiles ap ON ap.id = nrlh.actor_id
    LEFT JOIN public.profiles rp ON rp.id = nrlh.user_id
    WHERE
      (_since IS NULL OR nrlh.created_at >= _since)
      AND (_type IS NULL OR nrlh.type = _type)
      AND (
        _search IS NULL
        OR ap.full_name ILIKE '%' || _search || '%'
        OR ap.email     ILIKE '%' || _search || '%'
        OR rp.full_name ILIKE '%' || _search || '%'
        OR rp.email     ILIKE '%' || _search || '%'
      )
  ),
  counted AS (
    SELECT *, COUNT(*) OVER ()::bigint AS total_count FROM filtered
  )
  SELECT
    counted.id,
    counted.user_id,
    counted.actor_id,
    counted.type,
    counted.title,
    counted.window_start,
    counted.hit_count,
    counted.created_at,
    counted.actor_email,
    counted.actor_name,
    counted.recipient_name,
    counted.recipient_email,
    counted.total_count
  FROM counted
  ORDER BY
    CASE WHEN _order_by = 'hit_count'  AND _order_dir = 'asc'  THEN counted.hit_count  END ASC  NULLS LAST,
    CASE WHEN _order_by = 'hit_count'  AND _order_dir = 'desc' THEN counted.hit_count  END DESC NULLS LAST,
    CASE WHEN _order_by = 'created_at' AND _order_dir = 'asc'  THEN counted.created_at END ASC,
    CASE WHEN (_order_by NOT IN ('hit_count','created_at'))
           OR (_order_by = 'created_at' AND _order_dir <> 'asc')
           OR (_order_by = 'hit_count'  AND _order_dir NOT IN ('asc','desc'))
         THEN counted.created_at END DESC,
    counted.created_at DESC
  LIMIT _limit
  OFFSET _offset;
END;
$$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hits(integer, integer, text, timestamptz, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hits(integer, integer, text, timestamptz, text, text, text) TO authenticated;