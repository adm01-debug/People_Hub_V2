
CREATE OR REPLACE FUNCTION public.cleanup_notification_rate_limits(_batch_size integer DEFAULT 1000, _max_batches integer DEFAULT 50, _log boolean DEFAULT false)
 RETURNS TABLE(out_table_name text, out_deleted_rows bigint, out_batches_run integer, out_duration_ms integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _cutoff_nrl timestamptz := now() - interval '10 minutes';
  _cutoff_hits timestamptz := now() - interval '30 days';
  _cutoff_logs timestamptz := now() - interval '90 days';
  _cutoff_cal timestamptz := now() - interval '180 days';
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
      SELECT ctid FROM public.notification_rate_limits
      WHERE window_start < _cutoff_nrl
      ORDER BY window_start LIMIT _batch_size
      FOR UPDATE SKIP LOCKED
    )
    DELETE FROM public.notification_rate_limits t USING victims v WHERE t.ctid = v.ctid;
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
  out_deleted_rows := _total_deleted; out_batches_run := _batches; out_duration_ms := _duration;
  RETURN NEXT;

  -- B) notification_rate_limit_hits
  _start := clock_timestamp();
  _total_deleted := 0; _batches := 0;
  LOOP
    EXIT WHEN _batches >= _max_batches;
    WITH victims AS (
      SELECT ctid FROM public.notification_rate_limit_hits
      WHERE created_at < _cutoff_hits
      ORDER BY created_at LIMIT _batch_size
      FOR UPDATE SKIP LOCKED
    )
    DELETE FROM public.notification_rate_limit_hits t USING victims v WHERE t.ctid = v.ctid;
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
  out_deleted_rows := _total_deleted; out_batches_run := _batches; out_duration_ms := _duration;
  RETURN NEXT;

  -- C) compensation_alert_log (> 180 dias)
  _start := clock_timestamp();
  _total_deleted := 0; _batches := 0;
  LOOP
    EXIT WHEN _batches >= _max_batches;
    WITH victims AS (
      SELECT ctid FROM public.compensation_alert_log
      WHERE created_at < _cutoff_cal
      ORDER BY created_at LIMIT _batch_size
      FOR UPDATE SKIP LOCKED
    )
    DELETE FROM public.compensation_alert_log t USING victims v WHERE t.ctid = v.ctid;
    GET DIAGNOSTICS _batch_deleted = ROW_COUNT;
    _batches := _batches + 1;
    _total_deleted := _total_deleted + _batch_deleted;
    EXIT WHEN _batch_deleted = 0;
  END LOOP;
  _duration := EXTRACT(MILLISECONDS FROM (clock_timestamp() - _start))::int;
  IF _log THEN
    INSERT INTO public.cleanup_run_log(table_name, deleted_rows, batches_run, duration_ms, triggered_by)
    VALUES ('compensation_alert_log', _total_deleted, _batches, _duration, auth.uid());
  END IF;
  out_table_name := 'compensation_alert_log';
  out_deleted_rows := _total_deleted; out_batches_run := _batches; out_duration_ms := _duration;
  RETURN NEXT;

  -- D) Self-prune logs
  DELETE FROM public.cleanup_run_log WHERE created_at < _cutoff_logs;
  DELETE FROM public.cleanup_explain_log WHERE created_at < _cutoff_logs;

  RETURN;
END;
$function$;
