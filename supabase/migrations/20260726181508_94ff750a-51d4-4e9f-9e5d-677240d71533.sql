CREATE OR REPLACE FUNCTION public.get_my_competency_radar()
RETURNS TABLE (competency_id uuid, competency_name text, avg_score numeric, samples bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT c.id,
         c.name,
         ROUND(AVG(r.rating)::numeric, 2) AS avg_score,
         COUNT(*)::bigint AS samples
  FROM public.evaluation_ratings r
  JOIN public.evaluations e ON e.id = r.evaluation_id
  JOIN public.competencies c ON c.id = r.competency_id
  WHERE auth.uid() IS NOT NULL
    AND e.evaluee_id = auth.uid()
    AND e.status = 'submitted'
  GROUP BY c.id, c.name
  ORDER BY c.name;
$$;

REVOKE ALL ON FUNCTION public.get_my_competency_radar() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_competency_radar() TO authenticated, service_role;

CREATE INDEX IF NOT EXISTS idx_evaluation_ratings_eval_competency
  ON public.evaluation_ratings (evaluation_id, competency_id);