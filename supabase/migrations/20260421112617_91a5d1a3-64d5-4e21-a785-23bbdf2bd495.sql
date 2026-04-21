CREATE OR REPLACE FUNCTION public.get_cron_jobs_status()
RETURNS TABLE (
  jobid bigint,
  jobname text,
  schedule text,
  active boolean,
  command text,
  last_status text,
  last_start_time timestamptz,
  last_duration_s numeric,
  last_message text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, cron, pg_catalog
AS $$
  SELECT
    j.jobid,
    j.jobname,
    j.schedule,
    j.active,
    left(j.command, 300) AS command,
    last.status AS last_status,
    last.start_time AS last_start_time,
    EXTRACT(EPOCH FROM (last.end_time - last.start_time))::numeric AS last_duration_s,
    left(last.return_message, 300) AS last_message
  FROM cron.job j
  LEFT JOIN LATERAL (
    SELECT d.status, d.start_time, d.end_time, d.return_message
    FROM cron.job_run_details d
    WHERE d.jobid = j.jobid
    ORDER BY d.start_time DESC
    LIMIT 1
  ) last ON true
  WHERE public.has_role(auth.uid(), 'admin'::app_role)
  ORDER BY j.active DESC, j.jobname ASC;
$$;

REVOKE ALL ON FUNCTION public.get_cron_jobs_status() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_cron_jobs_status() TO authenticated;