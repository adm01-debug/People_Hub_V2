CREATE OR REPLACE FUNCTION public.get_engagement_scores(_survey_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _min_n CONSTANT INTEGER := 3;
  _factors JSONB;
  _pillars JSONB;
BEGIN
  IF _survey_id IS NULL THEN
    RETURN jsonb_build_object('min_n', _min_n, 'factors', '[]'::jsonb, 'pillars', '[]'::jsonb);
  END IF;

  -- Base normalizada: eNPS (0-10) é reescalado linearmente para 1-5 para que
  -- pesquisas mistas não produzam médias sem significado. Tipos não numéricos
  -- (texto, múltipla escolha) ficam de fora via `norm_value IS NOT NULL`.
  CREATE TEMP TABLE IF NOT EXISTS _tmp_eng_raw ON COMMIT DROP AS SELECT 1 WHERE false;

  WITH base AS (
    SELECT
      f.id    AS factor_id,
      f.code  AS factor_code,
      f.name  AS factor_name,
      p.id    AS pillar_id,
      p.code  AS pillar_code,
      p.name  AS pillar_name,
      p.color AS pillar_color,
      CASE
        WHEN q.type = 'enps'  THEN 1 + (LEAST(GREATEST(r.numeric_value, 0), 10) * 0.4)
        WHEN q.type = 'scale' THEN LEAST(GREATEST(r.numeric_value, 1), 5)
        ELSE NULL
      END AS value
    FROM public.survey_responses r
    JOIN public.survey_questions q   ON q.id = r.question_id
    JOIN public.engagement_factors f ON f.id = q.factor_id
    JOIN public.engagement_pillars p ON p.id = f.pillar_id
    WHERE r.survey_id = _survey_id
      AND r.numeric_value IS NOT NULL
  ),
  per_factor AS (
    SELECT
      factor_id, factor_code, factor_name,
      pillar_id, pillar_code, pillar_name,
      COUNT(*)::int AS n,
      ROUND(AVG(value)::numeric, 2) AS score
    FROM base
    WHERE value IS NOT NULL
    GROUP BY 1,2,3,4,5,6
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'factor_id',   factor_id,
      'factor_code', factor_code,
      'factor_name', factor_name,
      'pillar_id',   pillar_id,
      'pillar_code', pillar_code,
      'pillar_name', pillar_name,
      'n',           n,
      'score',       CASE WHEN n >= _min_n THEN score ELSE NULL END,
      'suppressed',  n < _min_n
    ) ORDER BY pillar_name, factor_name), '[]'::jsonb)
  INTO _factors
  FROM per_factor;

  WITH base AS (
    SELECT
      p.id AS pillar_id, p.code AS pillar_code, p.name AS pillar_name, p.color AS pillar_color,
      CASE
        WHEN q.type = 'enps'  THEN 1 + (LEAST(GREATEST(r.numeric_value, 0), 10) * 0.4)
        WHEN q.type = 'scale' THEN LEAST(GREATEST(r.numeric_value, 1), 5)
        ELSE NULL
      END AS value
    FROM public.survey_responses r
    JOIN public.survey_questions q   ON q.id = r.question_id
    JOIN public.engagement_factors f ON f.id = q.factor_id
    JOIN public.engagement_pillars p ON p.id = f.pillar_id
    WHERE r.survey_id = _survey_id
      AND r.numeric_value IS NOT NULL
  ),
  per_pillar AS (
    SELECT pillar_id, pillar_code, pillar_name, pillar_color,
           COUNT(*)::int AS n,
           ROUND(AVG(value)::numeric, 2) AS score
    FROM base
    WHERE value IS NOT NULL
    GROUP BY 1,2,3,4
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'pillar_id',   pillar_id,
      'pillar_code', pillar_code,
      'pillar_name', pillar_name,
      'color',       pillar_color,
      'n',           n,
      'score',       CASE WHEN n >= _min_n THEN score ELSE NULL END,
      'suppressed',  n < _min_n
    ) ORDER BY pillar_name), '[]'::jsonb)
  INTO _pillars
  FROM per_pillar;

  RETURN jsonb_build_object('min_n', _min_n, 'pillars', _pillars, 'factors', _factors);
END;
$function$;