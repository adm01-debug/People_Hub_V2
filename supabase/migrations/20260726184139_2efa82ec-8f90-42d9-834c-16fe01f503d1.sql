CREATE OR REPLACE FUNCTION public.get_one_on_one_metrics()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH base AS (
    SELECT o.id, o.status, o.scheduled_at
    FROM public.one_on_ones o
  ),
  agg AS (
    SELECT
      count(*) FILTER (WHERE status = 'scheduled' AND scheduled_at >= now()) AS scheduled,
      count(*) FILTER (WHERE status = 'scheduled' AND scheduled_at < now()) AS overdue,
      count(*) FILTER (WHERE status = 'completed' AND scheduled_at >= date_trunc('month', now())) AS completed_this_month,
      count(*) FILTER (WHERE status = 'completed') AS completed_total,
      count(*) FILTER (WHERE status = 'cancelled') AS cancelled_total,
      count(*) AS total
    FROM base
  ),
  actions AS (
    SELECT count(*) AS pending_actions
    FROM public.one_on_one_actions a
    JOIN base b ON b.id = a.meeting_id
    WHERE a.completed = false
  ),
  reports AS (
    SELECT count(*) AS reports_count
    FROM public.profiles p
    WHERE p.manager_id = auth.uid()
  )
  SELECT jsonb_build_object(
    'scheduled', agg.scheduled,
    'overdue', agg.overdue,
    'completedThisMonth', agg.completed_this_month,
    'completedTotal', agg.completed_total,
    'cancelledTotal', agg.cancelled_total,
    'total', agg.total,
    'pendingActions', actions.pending_actions,
    'reportsCount', reports.reports_count
  )
  FROM agg, actions, reports;
$$;

REVOKE ALL ON FUNCTION public.get_one_on_one_metrics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_one_on_one_metrics() TO authenticated, service_role;