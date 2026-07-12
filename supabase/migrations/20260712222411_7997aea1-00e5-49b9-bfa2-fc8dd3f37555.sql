
CREATE OR REPLACE FUNCTION public.get_db_connections_stats()
RETURNS TABLE(
  out_total int,
  out_active int,
  out_idle int,
  out_idle_in_transaction int,
  out_waiting int,
  out_max_connections int,
  out_by_application jsonb
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()),
    (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database() AND state = 'active'),
    (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database() AND state = 'idle'),
    (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database() AND state = 'idle in transaction'),
    (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database() AND wait_event IS NOT NULL),
    (SELECT setting::int FROM pg_settings WHERE name = 'max_connections'),
    (
      SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      FROM (
        SELECT COALESCE(application_name, '(unknown)') AS application_name, count(*)::int AS cnt
        FROM pg_stat_activity
        WHERE datname = current_database()
        GROUP BY application_name
        ORDER BY count(*) DESC
        LIMIT 10
      ) t
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_db_connections_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_db_connections_stats() TO authenticated;
