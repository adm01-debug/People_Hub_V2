
-- 1. Indexes
CREATE INDEX IF NOT EXISTS idx_nrl_window_start
  ON public.notification_rate_limits (window_start);

CREATE INDEX IF NOT EXISTS idx_nrlh_created_at
  ON public.notification_rate_limit_hits (created_at);

-- 2. cleanup_run_log
CREATE TABLE IF NOT EXISTS public.cleanup_run_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  table_name text NOT NULL,
  deleted_rows bigint NOT NULL DEFAULT 0,
  batches_run int NOT NULL DEFAULT 0,
  duration_ms int NOT NULL DEFAULT 0,
  triggered_by uuid,
  notes text
);

CREATE INDEX IF NOT EXISTS idx_cleanup_run_log_created_at
  ON public.cleanup_run_log (created_at DESC);

ALTER TABLE public.cleanup_run_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins view cleanup run log" ON public.cleanup_run_log;
CREATE POLICY "Admins view cleanup run log"
  ON public.cleanup_run_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "No direct insert into cleanup run log" ON public.cleanup_run_log;
CREATE POLICY "No direct insert into cleanup run log"
  ON public.cleanup_run_log FOR INSERT TO authenticated WITH CHECK (false);

-- 3. cleanup_explain_log
CREATE TABLE IF NOT EXISTS public.cleanup_explain_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  target_table text NOT NULL,
  cutoff_used timestamptz NOT NULL,
  plan_json jsonb NOT NULL,
  plan_text text NOT NULL,
  index_scan_used boolean NOT NULL DEFAULT false,
  total_cost numeric,
  actual_time_ms numeric,
  shared_buffers_hit bigint,
  shared_buffers_read bigint,
  triggered_by uuid
);

CREATE INDEX IF NOT EXISTS idx_cleanup_explain_log_created_at
  ON public.cleanup_explain_log (created_at DESC);

ALTER TABLE public.cleanup_explain_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins view cleanup explain log" ON public.cleanup_explain_log;
CREATE POLICY "Admins view cleanup explain log"
  ON public.cleanup_explain_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "No direct insert into cleanup explain log" ON public.cleanup_explain_log;
CREATE POLICY "No direct insert into cleanup explain log"
  ON public.cleanup_explain_log FOR INSERT TO authenticated WITH CHECK (false);

-- 4. cleanup_notification_rate_limits incremental + optional logging
DROP FUNCTION IF EXISTS public.cleanup_notification_rate_limits();
DROP FUNCTION IF EXISTS public.cleanup_notification_rate_limits(int, int, boolean);

CREATE OR REPLACE FUNCTION public.cleanup_notification_rate_limits(
  _batch_size int DEFAULT 1000,
  _max_batches int DEFAULT 50,
  _log boolean DEFAULT false
)
RETURNS TABLE(out_table_name text, out_deleted_rows bigint, out_batches_run int, out_duration_ms int)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _cutoff_nrl timestamptz := now() - interval '10 minutes';
  _cutoff_hits timestamptz := now() - interval '30 days';
  _cutoff_logs timestamptz := now() - interval '90 days';
  _start timestamptz;
  _batch_deleted bigint;
  _total_deleted bigint;
  _batches int;
  _duration int;
BEGIN
  -- A) notification_rate_limits
  _start := clock_timestamp();
  _total_deleted := 0;
  _batches := 0;
  LOOP
    EXIT WHEN _batches >= _max_batches;
    WITH victims AS (
      SELECT ctid
      FROM public.notification_rate_limits
      WHERE window_start < _cutoff_nrl
      ORDER BY window_start
      LIMIT _batch_size
      FOR UPDATE SKIP LOCKED
    )
    DELETE FROM public.notification_rate_limits t
    USING victims v
    WHERE t.ctid = v.ctid;
    GET DIAGNOSTICS _batch_deleted = ROW_COUNT;
    _batches := _batches + 1;
    _total_deleted := _total_deleted + _batch_deleted;
    EXIT WHEN _batch_deleted = 0;
  END LOOP;
  _duration := EXTRACT(MILLISECONDS FROM (clock_timestamp() - _start))::int;
  IF _log THEN
    INSERT INTO public.cleanup_run_log(table_name, deleted_rows, batches_run, duration_ms, triggered_by)
    VALUES ('notification_rate_limits', _total_deleted, _batches, _duration, auth.uid());
  END IF;
  out_table_name := 'notification_rate_limits';
  out_deleted_rows := _total_deleted;
  out_batches_run := _batches;
  out_duration_ms := _duration;
  RETURN NEXT;

  -- B) notification_rate_limit_hits
  _start := clock_timestamp();
  _total_deleted := 0;
  _batches := 0;
  LOOP
    EXIT WHEN _batches >= _max_batches;
    WITH victims AS (
      SELECT ctid
      FROM public.notification_rate_limit_hits
      WHERE created_at < _cutoff_hits
      ORDER BY created_at
      LIMIT _batch_size
      FOR UPDATE SKIP LOCKED
    )
    DELETE FROM public.notification_rate_limit_hits t
    USING victims v
    WHERE t.ctid = v.ctid;
    GET DIAGNOSTICS _batch_deleted = ROW_COUNT;
    _batches := _batches + 1;
    _total_deleted := _total_deleted + _batch_deleted;
    EXIT WHEN _batch_deleted = 0;
  END LOOP;
  _duration := EXTRACT(MILLISECONDS FROM (clock_timestamp() - _start))::int;
  IF _log THEN
    INSERT INTO public.cleanup_run_log(table_name, deleted_rows, batches_run, duration_ms, triggered_by)
    VALUES ('notification_rate_limit_hits', _total_deleted, _batches, _duration, auth.uid());
  END IF;
  out_table_name := 'notification_rate_limit_hits';
  out_deleted_rows := _total_deleted;
  out_batches_run := _batches;
  out_duration_ms := _duration;
  RETURN NEXT;

  -- C) Self-prune logs
  DELETE FROM public.cleanup_run_log WHERE created_at < _cutoff_logs;
  DELETE FROM public.cleanup_explain_log WHERE created_at < _cutoff_logs;

  RETURN;
END;
$$;

-- 5. explain_cleanup_rate_limits — analyzes the SELECT that drives the DELETE (no side effects)
CREATE OR REPLACE FUNCTION public.explain_cleanup_rate_limits(
  _table text DEFAULT 'notification_rate_limits'
)
RETURNS TABLE(
  out_id uuid,
  out_created_at timestamptz,
  out_target_table text,
  out_cutoff_used timestamptz,
  out_plan_json jsonb,
  out_plan_text text,
  out_index_scan_used boolean,
  out_total_cost numeric,
  out_actual_time_ms numeric,
  out_shared_buffers_hit bigint,
  out_shared_buffers_read bigint,
  out_triggered_by uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
  _cutoff timestamptz;
  _col text;
  _plan_json jsonb;
  _plan_text text := '';
  _sql_json text;
  _sql_text text;
  _root jsonb;
  _index_used boolean := false;
  _total_cost numeric;
  _actual_time numeric;
  _hit bigint;
  _read bigint;
  _new_id uuid;
  _line text;
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _table NOT IN ('notification_rate_limits', 'notification_rate_limit_hits') THEN
    RAISE EXCEPTION 'invalid table: %', _table;
  END IF;

  IF _table = 'notification_rate_limits' THEN
    _cutoff := now() - interval '10 minutes';
    _col := 'window_start';
  ELSE
    _cutoff := now() - interval '30 days';
    _col := 'created_at';
  END IF;

  -- Analyze the driving SELECT (same predicate/order/limit as cleanup batch). No side effects.
  _sql_json := format(
    'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT ctid FROM public.%I WHERE %I < %L ORDER BY %I LIMIT 1000',
    _table, _col, _cutoff, _col
  );
  _sql_text := format(
    'EXPLAIN (ANALYZE, BUFFERS) SELECT ctid FROM public.%I WHERE %I < %L ORDER BY %I LIMIT 1000',
    _table, _col, _cutoff, _col
  );

  EXECUTE _sql_json INTO _plan_json;

  FOR _line IN EXECUTE _sql_text LOOP
    _plan_text := _plan_text || _line || E'\n';
  END LOOP;

  _root := _plan_json -> 0 -> 'Plan';
  _total_cost := (_root ->> 'Total Cost')::numeric;
  _actual_time := (_root ->> 'Actual Total Time')::numeric;

  SELECT
    COALESCE(SUM((node ->> 'Shared Hit Blocks')::bigint), 0),
    COALESCE(SUM((node ->> 'Shared Read Blocks')::bigint), 0)
  INTO _hit, _read
  FROM jsonb_path_query(_plan_json, '$.**') AS node
  WHERE jsonb_typeof(node) = 'object'
    AND node ? 'Shared Hit Blocks';

  SELECT EXISTS (
    SELECT 1
    FROM jsonb_path_query(_plan_json, '$.**') AS node
    WHERE jsonb_typeof(node) = 'object'
      AND (node ->> 'Node Type') IN ('Index Scan', 'Index Only Scan', 'Bitmap Index Scan')
      AND (
        (node ->> 'Index Name') = 'idx_nrl_window_start'
        OR (node ->> 'Index Name') = 'idx_nrlh_created_at'
      )
  ) INTO _index_used;

  INSERT INTO public.cleanup_explain_log(
    target_table, cutoff_used, plan_json, plan_text,
    index_scan_used, total_cost, actual_time_ms,
    shared_buffers_hit, shared_buffers_read, triggered_by
  )
  VALUES (
    _table, _cutoff, _plan_json, _plan_text,
    _index_used, _total_cost, _actual_time,
    _hit, _read, _actor
  )
  RETURNING cleanup_explain_log.id INTO _new_id;

  RETURN QUERY
  SELECT l.id, l.created_at, l.target_table, l.cutoff_used,
         l.plan_json, l.plan_text, l.index_scan_used,
         l.total_cost, l.actual_time_ms,
         l.shared_buffers_hit, l.shared_buffers_read, l.triggered_by
  FROM public.cleanup_explain_log l
  WHERE l.id = _new_id;
END;
$$;

-- 6. run_cleanup_rate_limits_logged
CREATE OR REPLACE FUNCTION public.run_cleanup_rate_limits_logged()
RETURNS TABLE(out_table_name text, out_deleted_rows bigint, out_batches_run int, out_duration_ms int)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN QUERY
  SELECT * FROM public.cleanup_notification_rate_limits(1000, 50, true);
END;
$$;

-- 7. get_cleanup_run_log
CREATE OR REPLACE FUNCTION public.get_cleanup_run_log(_limit int DEFAULT 50)
RETURNS TABLE(
  out_id uuid,
  out_created_at timestamptz,
  out_table_name text,
  out_deleted_rows bigint,
  out_batches_run int,
  out_duration_ms int,
  out_triggered_by uuid,
  out_triggered_by_email text,
  out_triggered_by_name text,
  out_notes text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    l.id, l.created_at, l.table_name,
    l.deleted_rows, l.batches_run, l.duration_ms,
    l.triggered_by, p.email, p.full_name, l.notes
  FROM public.cleanup_run_log l
  LEFT JOIN public.profiles p ON p.id = l.triggered_by
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY l.created_at DESC
  LIMIT GREATEST(_limit, 1);
$$;

-- 8. get_cleanup_explain_log
CREATE OR REPLACE FUNCTION public.get_cleanup_explain_log(_limit int DEFAULT 20)
RETURNS TABLE(
  out_id uuid,
  out_created_at timestamptz,
  out_target_table text,
  out_cutoff_used timestamptz,
  out_plan_json jsonb,
  out_plan_text text,
  out_index_scan_used boolean,
  out_total_cost numeric,
  out_actual_time_ms numeric,
  out_shared_buffers_hit bigint,
  out_shared_buffers_read bigint,
  out_triggered_by uuid,
  out_triggered_by_email text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    l.id, l.created_at, l.target_table, l.cutoff_used,
    l.plan_json, l.plan_text, l.index_scan_used,
    l.total_cost, l.actual_time_ms,
    l.shared_buffers_hit, l.shared_buffers_read,
    l.triggered_by, p.email
  FROM public.cleanup_explain_log l
  LEFT JOIN public.profiles p ON p.id = l.triggered_by
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY l.created_at DESC
  LIMIT GREATEST(_limit, 1);
$$;
