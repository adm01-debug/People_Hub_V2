
CREATE OR REPLACE FUNCTION public.get_db_storage_stats(_limit int DEFAULT 20)
RETURNS TABLE(
  out_db_size_bytes bigint,
  out_db_size_pretty text,
  out_table_name text,
  out_total_bytes bigint,
  out_table_bytes bigint,
  out_indexes_bytes bigint,
  out_toast_bytes bigint,
  out_total_pretty text,
  out_row_estimate bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _db_size bigint;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT pg_database_size(current_database()) INTO _db_size;

  RETURN QUERY
  SELECT
    _db_size                                                       AS out_db_size_bytes,
    pg_size_pretty(_db_size)                                       AS out_db_size_pretty,
    c.relname::text                                                AS out_table_name,
    pg_total_relation_size(c.oid)::bigint                          AS out_total_bytes,
    pg_relation_size(c.oid)::bigint                                AS out_table_bytes,
    (pg_total_relation_size(c.oid) - pg_relation_size(c.oid)
       - COALESCE(pg_total_relation_size(c.reltoastrelid), 0))::bigint AS out_indexes_bytes,
    COALESCE(pg_total_relation_size(c.reltoastrelid), 0)::bigint   AS out_toast_bytes,
    pg_size_pretty(pg_total_relation_size(c.oid))                  AS out_total_pretty,
    COALESCE(c.reltuples, 0)::bigint                               AS out_row_estimate
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
  ORDER BY pg_total_relation_size(c.oid) DESC
  LIMIT GREATEST(_limit, 1);
END;
$$;

REVOKE ALL ON FUNCTION public.get_db_storage_stats(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_db_storage_stats(int) TO authenticated;

COMMENT ON FUNCTION public.get_db_storage_stats(int) IS
  'Admin-only DB size + top-N public tables by total size (table + indexes + toast).';
