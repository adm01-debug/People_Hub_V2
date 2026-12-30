-- ============================================================
-- Etapa D do roadmap de clima: comparação de grupos (benchmark interno)
--
-- Agrega as respostas de escala de uma pesquisa por uma dimensão
-- organizacional e devolve a média do grupo + a média geral da
-- pesquisa, para a UI calcular o desvio de cada grupo contra a
-- média da empresa.
--
-- k-anonimato: grupo com menos de _min_n respondentes distintos
-- é suprimido (média NULL + out_suppressed = true). O piso é
-- fixo em 3, mesmo que o cliente mande valor menor.
--
-- Dimensões suportadas (todas com fonte real em public.profiles):
--   department -> profiles.department
--   job_title  -> profiles.job_title
--   location   -> locations.name via profiles.location_id
--   manager    -> nome do gestor via profiles.manager_id
--
-- "Tempo de casa" NÃO é exposto: não existe data de admissão em
-- nenhuma tabela do schema. Usar profiles.created_at mediria a
-- data de cadastro no sistema, não o tempo de empresa.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_survey_group_comparison(
  _survey_id uuid,
  _dimension text DEFAULT 'department',
  _min_n integer DEFAULT 3
)
RETURNS TABLE(
  out_group text,
  out_dimension text,
  out_avg_score numeric,
  out_company_avg numeric,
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
  _dim text := lower(COALESCE(NULLIF(btrim(_dimension), ''), 'department'));
  _company_avg numeric;
BEGIN
  IF _actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF NOT public.has_role(_actor, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF _dim NOT IN ('department', 'job_title', 'location', 'manager') THEN
    RAISE EXCEPTION 'unsupported dimension: %', _dim
      USING HINT = 'Use department, job_title, location ou manager.';
  END IF;

  SELECT * INTO _survey FROM public.climate_surveys WHERE id = _survey_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'survey not found';
  END IF;

  -- Média da empresa só é revelada quando há respondentes suficientes.
  IF NOT _survey.is_anonymous THEN
    SELECT CASE WHEN COUNT(DISTINCT r.user_id) >= _min
                THEN ROUND(AVG(r.numeric_value)::numeric, 2)
                ELSE NULL END
      INTO _company_avg
      FROM public.survey_responses r
      JOIN public.survey_questions q ON q.id = r.question_id
     WHERE r.survey_id = _survey_id
       AND q.type = 'scale'
       AND r.numeric_value IS NOT NULL;
  END IF;

  IF _survey.is_anonymous THEN
    -- Sem vínculo com usuário não há como agrupar: só o consolidado.
    RETURN QUERY
    SELECT
      'Todos'::text,
      _dim,
      CASE WHEN COUNT(*) >= _min
           THEN ROUND(AVG(r.numeric_value)::numeric, 2) ELSE NULL END,
      NULL::numeric,
      0,
      COUNT(*)::int,
      COUNT(*) < _min
    FROM public.survey_responses r
    JOIN public.survey_questions q ON q.id = r.question_id
    WHERE r.survey_id = _survey_id
      AND q.type = 'scale'
      AND r.numeric_value IS NOT NULL;
    RETURN;
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT
      r.user_id,
      r.numeric_value,
      CASE _dim
        WHEN 'department' THEN COALESCE(NULLIF(btrim(p.department), ''), 'Sem departamento')
        WHEN 'job_title'  THEN COALESCE(NULLIF(btrim(p.job_title), ''), 'Sem cargo')
        WHEN 'location'   THEN COALESCE(NULLIF(btrim(l.name), ''), 'Sem localidade')
        WHEN 'manager'    THEN COALESCE(NULLIF(btrim(m.full_name), ''), 'Sem gestor')
      END::text AS grp
    FROM public.survey_responses r
    JOIN public.survey_questions q ON q.id = r.question_id
    JOIN public.profiles p ON p.id = r.user_id
    LEFT JOIN public.locations l ON l.id = p.location_id
    LEFT JOIN public.profiles m ON m.id = p.manager_id
    WHERE r.survey_id = _survey_id
      AND q.type = 'scale'
      AND r.numeric_value IS NOT NULL
  )
  SELECT
    b.grp,
    _dim,
    CASE WHEN COUNT(DISTINCT b.user_id) >= _min
         THEN ROUND(AVG(b.numeric_value)::numeric, 2) ELSE NULL END,
    _company_avg,
    COUNT(DISTINCT b.user_id)::int,
    COUNT(*)::int,
    COUNT(DISTINCT b.user_id) < _min
  FROM base b
  GROUP BY b.grp
  ORDER BY 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_survey_group_comparison(uuid, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_survey_group_comparison(uuid, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_survey_group_comparison(uuid, text, integer) TO service_role;
