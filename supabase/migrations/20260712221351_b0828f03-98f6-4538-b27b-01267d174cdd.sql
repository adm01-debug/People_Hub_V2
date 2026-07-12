
CREATE OR REPLACE FUNCTION public.analyze_hot_tables()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  ANALYZE public.notifications;
  ANALYZE public.security_audit_log;
  ANALYZE public.time_entries;
  ANALYZE public.time_records;
  ANALYZE public.feedbacks;
  ANALYZE public.evaluations;
  ANALYZE public.evaluation_ratings;
  ANALYZE public.objectives;
  ANALYZE public.key_results;
  ANALYZE public.key_result_updates;
  ANALYZE public.one_on_ones;
  ANALYZE public.one_on_one_topics;
  ANALYZE public.one_on_one_actions;
  ANALYZE public.pdi_plans;
  ANALYZE public.pdi_actions;
  ANALYZE public.training_enrollments;
  ANALYZE public.survey_responses;
  ANALYZE public.notification_rate_limits;
  ANALYZE public.notification_rate_limit_hits;
  ANALYZE public.user_roles;
  ANALYZE public.profiles;
END;
$$;

REVOKE ALL ON FUNCTION public.analyze_hot_tables() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.analyze_hot_tables() TO service_role;

COMMENT ON FUNCTION public.analyze_hot_tables() IS
  'Refreshes planner statistics on hot tables. Scheduled weekly by pg_cron (job: analyze-hot-tables-weekly).';
