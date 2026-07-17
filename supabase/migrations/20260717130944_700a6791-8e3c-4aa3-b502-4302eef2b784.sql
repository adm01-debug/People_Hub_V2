
ALTER TABLE public.report_definitions DROP CONSTRAINT IF EXISTS report_definitions_category_check;
ALTER TABLE public.report_definitions ADD CONSTRAINT report_definitions_category_check
  CHECK (category = ANY (ARRAY[
    'geral','pessoal','ponto','ausencias','avaliacoes','treinamentos',
    'financeiro','recrutamento','onboarding','okr','desempenho','organizacional'
  ]));

CREATE OR REPLACE VIEW public.v_okr_progresso
WITH (security_invoker = true) AS
SELECT
  o.id AS objetivo_id,
  o.title AS objetivo,
  p.full_name AS dono,
  o.scope AS escopo,
  o.team AS time,
  o.period AS periodo,
  o.status,
  o.progress AS progresso_objetivo,
  COUNT(kr.id) AS total_key_results,
  COUNT(kr.id) FILTER (WHERE kr.progress >= 100) AS krs_concluidos,
  COALESCE(ROUND(AVG(kr.progress)::numeric, 1), 0) AS progresso_medio_krs,
  o.start_date,
  o.end_date
FROM public.objectives o
LEFT JOIN public.profiles p ON p.id = o.owner_id
LEFT JOIN public.key_results kr ON kr.objective_id = o.id
GROUP BY o.id, o.title, p.full_name, o.scope, o.team, o.period, o.status,
         o.progress, o.start_date, o.end_date
ORDER BY o.period DESC NULLS LAST, o.title;

GRANT SELECT ON public.v_okr_progresso TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'okr-progresso',
  'Progresso de OKRs',
  'Objetivos e key results com progresso agregado por período',
  'okr',
  'v_okr_progresso',
  '{"columns":[
    {"key":"objetivo","label":"Objetivo"},
    {"key":"dono","label":"Dono"},
    {"key":"escopo","label":"Escopo"},
    {"key":"time","label":"Time"},
    {"key":"periodo","label":"Período"},
    {"key":"status","label":"Status"},
    {"key":"progresso_objetivo","label":"Progresso (%)"},
    {"key":"total_key_results","label":"KRs"},
    {"key":"krs_concluidos","label":"KRs concluídos"},
    {"key":"progresso_medio_krs","label":"Progresso médio KRs (%)"}
  ]}'::jsonb,
  true
)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    query_view = EXCLUDED.query_view,
    columns_config = EXCLUDED.columns_config,
    is_active = true;
