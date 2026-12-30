-- ============================================================
-- Etapa B (fechamento) — Tendência dos pulsos + geração automática
-- ============================================================

-- ------------------------------------------------------------
-- get_pulse_trend: série histórica das ocorrências de pulso.
-- Sem _factor_id devolve a média geral normalizada (1–5) por
-- ocorrência; com _factor_id devolve o fator daquela ocorrência.
-- Mantém o mesmo k-anonimato de get_engagement_scores (min. 3).
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_pulse_trend(
  _factor_id uuid DEFAULT NULL,
  _months integer DEFAULT 12
)
RETURNS TABLE (
  survey_id uuid,
  survey_name text,
  series_root uuid,
  occurrence_number integer,
  start_date date,
  end_date date,
  respondents bigint,
  score numeric,
  suppressed boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_min_n  integer := 3;
  v_months integer := GREATEST(1, LEAST(COALESCE(_months, 12), 60));
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT
      s.id,
      s.name,
      COALESCE(s.parent_survey_id, s.id) AS root,
      s.occurrence_number,
      s.start_date,
      s.end_date,
      CASE
        WHEN r.numeric_value IS NULL THEN NULL
        WHEN q.type = 'enps'::public.question_type
          THEN 1 + LEAST(GREATEST(r.numeric_value, 0), 10) * 0.4
        WHEN q.type = 'scale'::public.question_type
          THEN LEAST(GREATEST(r.numeric_value, 1), 5)
        ELSE NULL
      END AS norm_score,
      r.user_id
    FROM public.climate_surveys s
    JOIN public.survey_questions q ON q.survey_id = s.id
    JOIN public.survey_responses r ON r.question_id = q.id
    WHERE s.survey_kind = 'pulse'
      AND s.status <> 'draft'
      AND s.start_date >= (CURRENT_DATE - (v_months || ' months')::interval)::date
      AND (_factor_id IS NULL OR q.factor_id = _factor_id)
  ),
  agg AS (
    SELECT
      b.id,
      b.name,
      b.root,
      b.occurrence_number,
      b.start_date,
      b.end_date,
      count(DISTINCT b.user_id) FILTER (WHERE b.norm_score IS NOT NULL) AS respondents,
      avg(b.norm_score) AS score
    FROM base b
    GROUP BY b.id, b.name, b.root, b.occurrence_number, b.start_date, b.end_date
  )
  SELECT
    a.id,
    a.name,
    a.root,
    a.occurrence_number,
    a.start_date,
    a.end_date,
    COALESCE(a.respondents, 0),
    CASE WHEN COALESCE(a.respondents, 0) >= v_min_n THEN round(a.score::numeric, 2) END,
    COALESCE(a.respondents, 0) < v_min_n
  FROM agg a
  ORDER BY a.start_date ASC, a.occurrence_number ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_pulse_trend(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_pulse_trend(uuid, integer) TO authenticated, service_role;

-- ------------------------------------------------------------
-- Geração automática das ocorrências vencidas (cadência semanal).
-- A cada execução, séries com auto_recur cuja última janela já
-- encerrou ganham a próxima ocorrência (amostragem rotativa).
-- ------------------------------------------------------------
SELECT cron.schedule(
  'generate-pulse-occurrences-daily',
  '15 6 * * *',
  $$ SELECT public.generate_due_pulse_occurrences(); $$
)
WHERE NOT EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'generate-pulse-occurrences-daily'
);
