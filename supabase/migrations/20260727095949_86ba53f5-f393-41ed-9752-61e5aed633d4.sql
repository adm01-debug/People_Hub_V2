-- ============================================================
-- Etapa A: Taxonomia de Engajamento (Pilares -> Fatores -> Perguntas)
-- ============================================================

CREATE TABLE public.engagement_pillars (
  id          UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  color       TEXT,
  position    INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.engagement_pillars TO authenticated;
GRANT ALL ON public.engagement_pillars TO service_role;
ALTER TABLE public.engagement_pillars ENABLE ROW LEVEL SECURITY;

CREATE POLICY "engagement_pillars_select_authenticated"
  ON public.engagement_pillars FOR SELECT TO authenticated USING (true);
CREATE POLICY "engagement_pillars_admin_write"
  ON public.engagement_pillars FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_engagement_pillars_updated_at
  BEFORE UPDATE ON public.engagement_pillars
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ------------------------------------------------------------

CREATE TABLE public.engagement_factors (
  id          UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pillar_id   UUID NOT NULL REFERENCES public.engagement_pillars(id) ON DELETE CASCADE,
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  position    INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.engagement_factors TO authenticated;
GRANT ALL ON public.engagement_factors TO service_role;
ALTER TABLE public.engagement_factors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "engagement_factors_select_authenticated"
  ON public.engagement_factors FOR SELECT TO authenticated USING (true);
CREATE POLICY "engagement_factors_admin_write"
  ON public.engagement_factors FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_engagement_factors_pillar_id ON public.engagement_factors(pillar_id);

CREATE TRIGGER trg_engagement_factors_updated_at
  BEFORE UPDATE ON public.engagement_factors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ------------------------------------------------------------
-- Ligação opcional pergunta -> fator (não quebra pesquisas existentes)

ALTER TABLE public.survey_questions
  ADD COLUMN factor_id UUID REFERENCES public.engagement_factors(id) ON DELETE SET NULL;

CREATE INDEX idx_survey_questions_factor_id ON public.survey_questions(factor_id);

-- ------------------------------------------------------------
-- RPC agregada com k-anonimato (mínimo 3 respostas por célula)

CREATE OR REPLACE FUNCTION public.get_engagement_scores(_survey_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _min_n CONSTANT INTEGER := 3;
  _factors JSONB;
  _pillars JSONB;
BEGIN
  IF _survey_id IS NULL THEN
    RETURN jsonb_build_object('min_n', _min_n, 'factors', '[]'::jsonb, 'pillars', '[]'::jsonb);
  END IF;

  -- Agregação por fator: apenas perguntas numéricas (scale/enps) vinculadas a um fator
  WITH raw AS (
    SELECT
      f.id            AS factor_id,
      f.code          AS factor_code,
      f.name          AS factor_name,
      p.id            AS pillar_id,
      p.code          AS pillar_code,
      p.name          AS pillar_name,
      p.color         AS pillar_color,
      r.numeric_value AS value
    FROM public.survey_responses r
    JOIN public.survey_questions q  ON q.id = r.question_id
    JOIN public.engagement_factors f ON f.id = q.factor_id
    JOIN public.engagement_pillars p ON p.id = f.pillar_id
    WHERE r.survey_id = _survey_id
      AND r.numeric_value IS NOT NULL
  ),
  per_factor AS (
    SELECT
      factor_id, factor_code, factor_name,
      pillar_id, pillar_code, pillar_name, pillar_color,
      COUNT(*)::int AS n,
      ROUND(AVG(value)::numeric, 2) AS score
    FROM raw
    GROUP BY 1,2,3,4,5,6,7
  )
  SELECT
    COALESCE(jsonb_agg(jsonb_build_object(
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

  WITH raw AS (
    SELECT
      p.id AS pillar_id, p.code AS pillar_code, p.name AS pillar_name, p.color AS pillar_color,
      r.numeric_value AS value
    FROM public.survey_responses r
    JOIN public.survey_questions q  ON q.id = r.question_id
    JOIN public.engagement_factors f ON f.id = q.factor_id
    JOIN public.engagement_pillars p ON p.id = f.pillar_id
    WHERE r.survey_id = _survey_id
      AND r.numeric_value IS NOT NULL
  ),
  per_pillar AS (
    SELECT pillar_id, pillar_code, pillar_name, pillar_color,
           COUNT(*)::int AS n,
           ROUND(AVG(value)::numeric, 2) AS score
    FROM raw GROUP BY 1,2,3,4
  )
  SELECT
    COALESCE(jsonb_agg(jsonb_build_object(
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
$$;

REVOKE EXECUTE ON FUNCTION public.get_engagement_scores(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_engagement_scores(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_engagement_scores(UUID) TO service_role;