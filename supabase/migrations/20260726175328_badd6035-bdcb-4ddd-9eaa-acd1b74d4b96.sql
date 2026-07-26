CREATE OR REPLACE FUNCTION public.get_trainings_metrics()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Somente usuários autenticados. Retorno é estritamente agregado.
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT jsonb_build_object(
    'total_enrollments', COALESCE((SELECT count(*) FROM public.training_enrollments), 0),
    'unique_learners', COALESCE((SELECT count(DISTINCT user_id) FROM public.training_enrollments), 0),
    'completed_total', COALESCE((SELECT count(*) FROM public.training_enrollments WHERE status = 'completed'), 0),
    'active_total', COALESCE((SELECT count(*) FROM public.training_enrollments WHERE status <> 'completed'), 0),
    'per_training', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
               'training_id', t.training_id,
               'enrolled', t.enrolled,
               'active', t.active,
               'completed', t.completed
             ))
      FROM (
        SELECT training_id,
               count(*) AS enrolled,
               count(*) FILTER (WHERE status <> 'completed') AS active,
               count(*) FILTER (WHERE status = 'completed') AS completed
        FROM public.training_enrollments
        GROUP BY training_id
      ) t
    ), '[]'::jsonb),
    'completions_by_month', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('month', m.month, 'count', m.cnt) ORDER BY m.month)
      FROM (
        SELECT to_char(date_trunc('month', completed_at), 'YYYY-MM') AS month,
               count(*) AS cnt
        FROM public.training_enrollments
        WHERE completed_at IS NOT NULL
          AND completed_at >= date_trunc('month', now()) - interval '5 months'
        GROUP BY 1
      ) m
    ), '[]'::jsonb)
  )
  INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_trainings_metrics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_trainings_metrics() TO authenticated, service_role;