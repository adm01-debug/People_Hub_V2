CREATE OR REPLACE FUNCTION public.get_cleanup_recent_runs(_minutes integer DEFAULT 60)
RETURNS TABLE(
  out_runid bigint,
  out_jobid bigint,
  out_jobname text,
  out_start_time timestamp with time zone,
  out_end_time timestamp with time zone,
  out_duration_s numeric,
  out_status text,
  out_return_message text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'cron', 'pg_catalog'
AS $function$
DECLARE
  _jobid bigint;
  _jobname text;
  _mins int;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'admin only';
  END IF;

  _mins := LEAST(GREATEST(COALESCE(_minutes, 60), 5), 1440);
  _jobid := public._cleanup_job_id();
  IF _jobid IS NULL THEN
    RETURN;
  END IF;
  SELECT jobname INTO _jobname FROM cron.job WHERE jobid = _jobid;

  RETURN QUERY
  SELECT
    d.runid,
    d.jobid,
    _jobname,
    d.start_time,
    d.end_time,
    CASE WHEN d.end_time IS NULL THEN NULL
         ELSE ROUND(EXTRACT(EPOCH FROM (d.end_time - d.start_time))::numeric, 3)
    END AS duration_s,
    d.status::text,
    d.return_message
  FROM cron.job_run_details d
  WHERE d.jobid = _jobid
    AND d.start_time > now() - make_interval(mins => _mins)
  ORDER BY d.start_time ASC
  LIMIT 500;
END;
$function$;