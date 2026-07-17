
CREATE OR REPLACE VIEW public.v_avaliacoes_por_ciclo
WITH (security_invoker = true) AS
SELECT
  c.id AS cycle_id,
  c.name AS ciclo,
  c.status::text AS ciclo_status,
  c.start_date,
  c.end_date,
  COUNT(e.id) AS total_avaliacoes,
  COUNT(*) FILTER (WHERE e.status = 'pending')     AS pendentes,
  COUNT(*) FILTER (WHERE e.status = 'in_progress') AS em_andamento,
  COUNT(*) FILTER (WHERE e.status = 'submitted')   AS submetidas,
  COUNT(DISTINCT e.evaluee_id) AS colaboradores_avaliados,
  COUNT(DISTINCT e.evaluator_id) AS avaliadores_ativos,
  ROUND(AVG(e.overall_score)::numeric, 2) AS score_medio,
  ROUND(
    (COUNT(*) FILTER (WHERE e.status = 'submitted'))::numeric
    / NULLIF(COUNT(e.id), 0) * 100, 1
  ) AS percentual_conclusao
FROM public.evaluation_cycles c
LEFT JOIN public.evaluations e ON e.cycle_id = c.id
GROUP BY c.id, c.name, c.status, c.start_date, c.end_date
ORDER BY c.start_date DESC NULLS LAST;

GRANT SELECT ON public.v_avaliacoes_por_ciclo TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'avaliacoes-por-ciclo',
  'Avaliações por Ciclo',
  'Consolida o andamento das avaliações de desempenho por ciclo: totais, distribuição por status, cobertura de colaboradores/avaliadores, score médio e percentual de conclusão.',
  'desempenho',
  'public.v_avaliacoes_por_ciclo',
  jsonb_build_object('columns', jsonb_build_array(
    jsonb_build_object('key','ciclo','label','Ciclo'),
    jsonb_build_object('key','ciclo_status','label','Status'),
    jsonb_build_object('key','start_date','label','Início'),
    jsonb_build_object('key','end_date','label','Fim'),
    jsonb_build_object('key','total_avaliacoes','label','Total'),
    jsonb_build_object('key','pendentes','label','Pendentes'),
    jsonb_build_object('key','em_andamento','label','Em andamento'),
    jsonb_build_object('key','submetidas','label','Submetidas'),
    jsonb_build_object('key','colaboradores_avaliados','label','Colaboradores'),
    jsonb_build_object('key','avaliadores_ativos','label','Avaliadores'),
    jsonb_build_object('key','score_medio','label','Score médio'),
    jsonb_build_object('key','percentual_conclusao','label','% Conclusão')
  )),
  true
)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  query_view = EXCLUDED.query_view,
  columns_config = EXCLUDED.columns_config,
  is_active = true,
  updated_at = now();
