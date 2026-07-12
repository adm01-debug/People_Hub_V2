
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

CREATE OR REPLACE FUNCTION public.get_slow_queries(_limit int DEFAULT 20)
RETURNS TABLE(
  out_query text,
  out_calls bigint,
  out_total_ms numeric,
  out_mean_ms numeric,
  out_max_ms numeric,
  out_rows bigint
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
  SELECT
    s.query::text                             AS out_query,
    s.calls::bigint                           AS out_calls,
    round(s.total_exec_time::numeric, 2)      AS out_total_ms,
    round(s.mean_exec_time::numeric, 2)       AS out_mean_ms,
    round(s.max_exec_time::numeric, 2)        AS out_max_ms,
    s.rows::bigint                            AS out_rows
  FROM pg_stat_statements s
  JOIN pg_database d ON d.oid = s.dbid
  WHERE d.datname = current_database()
    AND s.query NOT ILIKE '%pg_stat_statements%'
    AND s.query NOT ILIKE '%get_slow_queries%'
    AND s.query NOT ILIKE '/* supabase_%'
    AND s.query NOT ILIKE '%schema_migrations%'
    AND s.query NOT ILIKE '%CREATE OR REPLACE FUNCTION%'
    AND s.query NOT ILIKE '%CREATE INDEX%'
  ORDER BY s.total_exec_time DESC
  LIMIT GREATEST(_limit, 1);
END;
$$;

REVOKE ALL ON FUNCTION public.get_slow_queries(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_slow_queries(int) TO authenticated;

COMMENT ON FUNCTION public.get_slow_queries(int) IS
  'Admin-only snapshot of pg_stat_statements ranked by total_exec_time. UI: aba Auditoria > Slow queries.';
