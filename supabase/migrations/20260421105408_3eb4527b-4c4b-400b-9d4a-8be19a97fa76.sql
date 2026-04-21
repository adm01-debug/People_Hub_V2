CREATE OR REPLACE FUNCTION public.get_cron_run_details(_minutes int DEFAULT 60)
RETURNS TABLE (
  runid bigint,
  jobid bigint,
  jobname text,
  status text,
  start_time timestamptz,
  end_time timestamptz,
  duration_s numeric,
  return_message text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, cron, pg_catalog
AS $$
  SELECT d.runid,
         d.jobid,
         j.jobname,
         d.status,
         d.start_time,
         d.end_time,
         EXTRACT(EPOCH FROM (d.end_time - d.start_time))::numeric AS duration_s,
         left(d.return_message, 500) AS return_message
  FROM cron.job_run_details d
  LEFT JOIN cron.job j ON j.jobid = d.jobid
  WHERE d.start_time > now() - make_interval(mins => _minutes)
    AND public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY d.start_time DESC
  LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.get_cron_run_details(int) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_cron_run_details(int) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_cron_run_details(int) TO authenticated;