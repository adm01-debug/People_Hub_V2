CREATE OR REPLACE FUNCTION public.get_cron_failures_recent(_minutes integer DEFAULT 10)
RETURNS TABLE(
  runid bigint,
  jobid bigint,
  jobname text,
  status text,
  start_time timestamp with time zone,
  end_time timestamp with time zone,
  return_message text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'cron', 'pg_catalog'
AS $function$
DECLARE
  _is_service boolean := COALESCE(current_setting('request.jwt.claim.role', true) = 'service_role', false)
                         OR COALESCE(auth.role() = 'service_role', false);
BEGIN
  IF NOT (_is_service OR public.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN QUERY
  SELECT
    d.runid,
    d.jobid,
    j.jobname,
    d.status,
    d.start_time,
    d.end_time,
    left(d.return_message, 500) AS return_message
  FROM cron.job_run_details d
  LEFT JOIN cron.job j ON j.jobid = d.jobid
  WHERE d.start_time > now() - make_interval(mins => _minutes)
    AND d.status NOT IN ('succeeded', 'running', 'starting')
  ORDER BY d.start_time DESC
  LIMIT 200;
END;
$function$;