ALTER TABLE public.climate_surveys
  ADD COLUMN IF NOT EXISTS survey_kind text NOT NULL DEFAULT 'full',
  ADD COLUMN IF NOT EXISTS recurrence text NOT NULL DEFAULT 'none';

ALTER TABLE public.climate_surveys
  DROP CONSTRAINT IF EXISTS climate_surveys_survey_kind_check;
ALTER TABLE public.climate_surveys
  ADD CONSTRAINT climate_surveys_survey_kind_check CHECK (survey_kind IN ('full','pulse'));

ALTER TABLE public.climate_surveys
  DROP CONSTRAINT IF EXISTS climate_surveys_recurrence_check;
ALTER TABLE public.climate_surveys
  ADD CONSTRAINT climate_surveys_recurrence_check CHECK (recurrence IN ('none','weekly','biweekly','monthly'));

ALTER TABLE public.survey_questions
  ADD COLUMN IF NOT EXISTS dimension text;

CREATE INDEX IF NOT EXISTS idx_survey_questions_dimension
  ON public.survey_questions (survey_id, dimension);

CREATE OR REPLACE FUNCTION public.get_climate_heatmap(_survey_id uuid, _min_n integer DEFAULT 3)
RETURNS TABLE(
  out_department text,
  out_dimension text,
  out_avg_score numeric,
  out_respondents integer,
  out_responses integer,
  out_suppressed boolean
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
  _survey public.climate_surveys%ROWTYPE;
  _min int := GREATEST(COALESCE(_min_n, 3), 3);
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT * INTO _survey FROM public.climate_surveys WHERE id = _survey_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'survey not found';
  END IF;

  IF _survey.is_anonymous THEN
    -- Sem vínculo com usuário: apenas consolidado geral por dimensão.
    RETURN QUERY
    SELECT
      'Todos'::text,
      COALESCE(NULLIF(btrim(q.dimension), ''), 'Sem dimensão')::text,
      CASE WHEN COUNT(*) >= _min THEN ROUND(AVG(r.numeric_value)::numeric, 2) ELSE NULL END,
      0,
      COUNT(*)::int,
      COUNT(*) < _min
    FROM public.survey_responses r
    JOIN public.survey_questions q ON q.id = r.question_id
    WHERE r.survey_id = _survey_id
      AND q.type = 'scale'
      AND r.numeric_value IS NOT NULL
    GROUP BY 2
    ORDER BY 2;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(NULLIF(btrim(p.department), ''), 'Sem departamento')::text,
    COALESCE(NULLIF(btrim(q.dimension), ''), 'Sem dimensão')::text,
    CASE WHEN COUNT(DISTINCT r.user_id) >= _min
         THEN ROUND(AVG(r.numeric_value)::numeric, 2) ELSE NULL END,
    COUNT(DISTINCT r.user_id)::int,
    COUNT(*)::int,
    COUNT(DISTINCT r.user_id) < _min
  FROM public.survey_responses r
  JOIN public.survey_questions q ON q.id = r.question_id
  JOIN public.profiles p ON p.id = r.user_id
  WHERE r.survey_id = _survey_id
    AND q.type = 'scale'
    AND r.numeric_value IS NOT NULL
  GROUP BY 1, 2
  ORDER BY 1, 2;
END;
$$;

REVOKE ALL ON FUNCTION public.get_climate_heatmap(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_climate_heatmap(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_climate_heatmap(uuid, integer) TO service_role;