-- Tabela de participantes (audiência) por pesquisa
CREATE TABLE public.survey_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid NOT NULL REFERENCES public.climate_surveys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (survey_id, user_id)
);

CREATE INDEX idx_survey_participants_survey ON public.survey_participants(survey_id);
CREATE INDEX idx_survey_participants_user ON public.survey_participants(user_id);

ALTER TABLE public.survey_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage participants"
  ON public.survey_participants
  FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "User sees own participation"
  ON public.survey_participants
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Atualiza get_climate_metrics para usar audiência declarada (com fallback)
CREATE OR REPLACE FUNCTION public.get_climate_metrics(_survey_id uuid)
 RETURNS TABLE(enps integer, promoters integer, neutrals integer, detractors integer, satisfaction numeric, respondent_count integer, response_count integer, total_audience integer, response_rate integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  -- Audiência: participantes declarados; fallback p/ pesquisas legadas = total de profiles
  SELECT COUNT(*) INTO _audience FROM public.survey_participants WHERE survey_id = _survey_id;
  IF _audience = 0 THEN
    SELECT COUNT(*) INTO _audience FROM public.profiles;
  END IF;

  IF _audience > 0 THEN
    _rate := LEAST(100, ROUND((_respondents::numeric / _audience) * 100)::int);
  END IF;

  RETURN QUERY SELECT
    _enps, _p, _n, _d, _sat,
    _respondents, _resp_count, _audience, _rate;
END;
$function$;