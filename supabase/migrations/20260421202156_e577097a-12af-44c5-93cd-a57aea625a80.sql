CREATE OR REPLACE FUNCTION public.get_rate_limit_hits_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  result jsonb;
  top_row jsonb;
  buckets jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden: admin role required';
  END IF;

  SELECT to_jsonb(t) INTO top_row
  FROM (
    SELECT
      h.user_id AS recipient_id,
      p.full_name AS recipient_name,
      p.email AS recipient_email,
      SUM(h.hit_count)::bigint AS total_hits,
      COUNT(DISTINCT h.type)::int AS distinct_types,
      COUNT(*)::int AS hit_rows
    FROM public.notification_rate_limit_hits h
    LEFT JOIN public.profiles p ON p.id = h.user_id
    WHERE h.created_at >= now() - interval '24 hours'
    GROUP BY h.user_id, p.full_name, p.email
    ORDER BY SUM(h.hit_count) DESC NULLS LAST
    LIMIT 1
  ) t;

  SELECT jsonb_agg(jsonb_build_object('hour', hour_ts, 'count', cnt) ORDER BY hour_ts)
  INTO buckets
  FROM (
    SELECT
      gs AS hour_ts,
      COALESCE(SUM(h.hit_count), 0)::bigint AS cnt
    FROM generate_series(
      date_trunc('hour', now() - interval '23 hours'),
      date_trunc('hour', now()),
      interval '1 hour'
    ) gs
    LEFT JOIN public.notification_rate_limit_hits h
      ON date_trunc('hour', h.created_at) = gs
     AND h.created_at >= now() - interval '24 hours'
    GROUP BY gs
  ) b;

  result := jsonb_build_object(
    'top_recipient', top_row,
    'hourly_buckets', COALESCE(buckets, '[]'::jsonb),
    'window_hours', 24
  );
  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_rate_limit_hits_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_rate_limit_hits_summary() TO authenticated;