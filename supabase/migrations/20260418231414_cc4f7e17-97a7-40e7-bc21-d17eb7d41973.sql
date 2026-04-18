-- 1) Liberar leitura de pesquisas encerradas
DROP POLICY IF EXISTS "View active surveys" ON public.climate_surveys;
CREATE POLICY "View surveys"
ON public.climate_surveys
FOR SELECT
TO authenticated
USING (
  status IN ('active'::survey_status, 'closed'::survey_status)
  OR public.has_role(auth.uid(), 'admin'::app_role)
);

DROP POLICY IF EXISTS "View questions" ON public.survey_questions;
CREATE POLICY "View questions"
ON public.survey_questions
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.climate_surveys s
    WHERE s.id = survey_questions.survey_id
      AND (s.status IN ('active'::survey_status, 'closed'::survey_status)
           OR public.has_role(auth.uid(), 'admin'::app_role))
  )
);

-- 2) RPC: métricas agregadas por pesquisa (preserva anonimato)
CREATE OR REPLACE FUNCTION public.get_climate_metrics(_survey_id uuid)
RETURNS TABLE (
  enps int,
  promoters int,
  neutrals int,
  detractors int,
  satisfaction numeric,
  respondent_count int,
  response_count int,
  total_audience int,
  response_rate int
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
  _survey public.climate_surveys%ROWTYPE;
  _q_count int;
  _resp_count int;
  _resp_distinct int;
  _respondents int;
  _audience int;
  _p int := 0; _n int := 0; _d int := 0; _total_nps int := 0;
  _enps int := 0;
  _sat numeric := 0;
  _rate int := 0;
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT * INTO _survey FROM public.climate_surveys WHERE id = _survey_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'survey not found';
  END IF;

  IF NOT (_survey.status IN ('active','closed') OR public.has_role(_actor, 'admin'::app_role)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT COUNT(*) INTO _q_count FROM public.survey_questions WHERE survey_id = _survey_id;
  SELECT COUNT(*) INTO _resp_count FROM public.survey_responses WHERE survey_id = _survey_id;

  IF _survey.is_anonymous THEN
    _respondents := CASE WHEN _q_count > 0 THEN CEIL(_resp_count::numeric / _q_count)::int ELSE 0 END;
  ELSE
    SELECT COUNT(DISTINCT user_id) INTO _resp_distinct
    FROM public.survey_responses
    WHERE survey_id = _survey_id AND user_id IS NOT NULL;
    _respondents := COALESCE(_resp_distinct, 0);
  END IF;

  SELECT
    COUNT(*) FILTER (WHERE r.numeric_value >= 9),
    COUNT(*) FILTER (WHERE r.numeric_value BETWEEN 7 AND 8),
    COUNT(*) FILTER (WHERE r.numeric_value <= 6)
  INTO _p, _n, _d
  FROM public.survey_responses r
  JOIN public.survey_questions q ON q.id = r.question_id
  WHERE r.survey_id = _survey_id
    AND q.type = 'enps'
    AND r.numeric_value IS NOT NULL;

  _total_nps := _p + _n + _d;
  IF _total_nps > 0 THEN
    _enps := ROUND(((_p - _d)::numeric / _total_nps) * 100)::int;
  END IF;

  SELECT ROUND(AVG(r.numeric_value)::numeric, 1) INTO _sat
  FROM public.survey_responses r
  JOIN public.survey_questions q ON q.id = r.question_id
  WHERE r.survey_id = _survey_id
    AND q.type = 'scale'
    AND r.numeric_value IS NOT NULL;
  _sat := COALESCE(_sat, 0);

  SELECT COUNT(*) INTO _audience FROM public.profiles;
  IF _audience > 0 THEN
    _rate := LEAST(100, ROUND((_respondents::numeric / _audience) * 100)::int);
  END IF;

  RETURN QUERY SELECT
    _enps, _p, _n, _d, _sat,
    _respondents, _resp_count, _audience, _rate;
END;
$$;

-- 3) RPC: histórico de eNPS (todas pesquisas visíveis)
CREATE OR REPLACE FUNCTION public.get_climate_enps_history()
RETURNS TABLE (
  survey_id uuid,
  name text,
  created_at timestamptz,
  enps int
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _actor uuid := auth.uid();
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  RETURN QUERY
  WITH visible AS (
    SELECT s.id, s.name, s.created_at
    FROM public.climate_surveys s
    WHERE s.status IN ('active','closed') OR public.has_role(_actor, 'admin'::app_role)
  ),
  agg AS (
    SELECT
      v.id AS survey_id,
      v.name,
      v.created_at,
      COUNT(*) FILTER (WHERE r.numeric_value >= 9) AS p,
      COUNT(*) FILTER (WHERE r.numeric_value BETWEEN 7 AND 8) AS n,
      COUNT(*) FILTER (WHERE r.numeric_value <= 6) AS d
    FROM visible v
    LEFT JOIN public.survey_questions q
      ON q.survey_id = v.id AND q.type = 'enps'
    LEFT JOIN public.survey_responses r
      ON r.question_id = q.id AND r.numeric_value IS NOT NULL
    GROUP BY v.id, v.name, v.created_at
  )
  SELECT
    a.survey_id,
    a.name,
    a.created_at,
    CASE WHEN (a.p + a.n + a.d) > 0
      THEN ROUND(((a.p - a.d)::numeric / (a.p + a.n + a.d)) * 100)::int
      ELSE 0
    END AS enps
  FROM agg a
  WHERE (a.p + a.n + a.d) > 0
  ORDER BY a.created_at ASC;
END;
$$;