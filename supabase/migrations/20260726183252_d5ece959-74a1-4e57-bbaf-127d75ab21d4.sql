CREATE OR REPLACE FUNCTION public.get_okr_periods()
RETURNS TABLE (period text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT DISTINCT o.period
  FROM public.objectives o
  WHERE auth.uid() IS NOT NULL AND o.period IS NOT NULL
  ORDER BY 1 DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_okr_metrics(
  _period text DEFAULT NULL,
  _scope text DEFAULT 'all'
)
RETURNS TABLE (
  total bigint,
  avg_progress numeric,
  completed bigint,
  at_risk bigint,
  not_started bigint,
  in_progress bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    COUNT(*)::bigint,
    COALESCE(ROUND(AVG(o.progress)::numeric, 1), 0),
    COUNT(*) FILTER (WHERE o.status = 'completed')::bigint,
    COUNT(*) FILTER (WHERE o.status = 'at_risk')::bigint,
    COUNT(*) FILTER (WHERE o.status = 'not_started')::bigint,
    COUNT(*) FILTER (WHERE o.status = 'in_progress')::bigint
  FROM public.objectives o
  WHERE auth.uid() IS NOT NULL
    AND (_period IS NULL OR o.period = _period)
    AND (
      _scope IS NULL
      OR _scope = 'all'
      OR (_scope = 'mine' AND o.owner_id = auth.uid())
      OR (_scope = 'team' AND o.scope = 'team'::objective_scope)
      OR (_scope = 'company' AND o.scope = 'company'::objective_scope)
    );
$$;

REVOKE ALL ON FUNCTION public.get_okr_periods() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_okr_metrics(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_okr_periods() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_okr_metrics(text, text) TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS idx_objectives_period ON public.objectives (period);
CREATE INDEX IF NOT EXISTS idx_objectives_status ON public.objectives (status);
CREATE INDEX IF NOT EXISTS idx_objectives_owner_period ON public.objectives (owner_id, period);