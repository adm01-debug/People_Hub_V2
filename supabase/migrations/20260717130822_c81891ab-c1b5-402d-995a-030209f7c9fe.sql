
CREATE OR REPLACE VIEW public.v_treinamentos_por_status
WITH (security_invoker = true) AS
SELECT
  t.id AS treinamento_id,
  t.title AS treinamento,
  t.type AS tipo,
  COUNT(e.id) AS total_matriculas,
  COUNT(e.id) FILTER (WHERE e.status = 'completed')   AS concluidas,
  COUNT(e.id) FILTER (WHERE e.status = 'in_progress') AS em_andamento,
  COUNT(e.id) FILTER (WHERE e.status = 'not_started') AS nao_iniciadas,
  COALESCE(ROUND(AVG(e.progress)::numeric, 1), 0) AS progresso_medio,
  t.due_date AS prazo
FROM public.trainings t
LEFT JOIN public.training_enrollments e ON e.training_id = t.id
GROUP BY t.id, t.title, t.type, t.due_date
ORDER BY total_matriculas DESC, t.title;

GRANT SELECT ON public.v_treinamentos_por_status TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'treinamentos-por-status',
  'Treinamentos por Status',
  'Matrículas, conclusões e progresso médio por treinamento',
  'treinamentos',
  'v_treinamentos_por_status',
  '{"columns":[
    {"key":"treinamento","label":"Treinamento"},
    {"key":"tipo","label":"Tipo"},
    {"key":"total_matriculas","label":"Matrículas"},
    {"key":"concluidas","label":"Concluídas"},
    {"key":"em_andamento","label":"Em andamento"},
    {"key":"nao_iniciadas","label":"Não iniciadas"},
    {"key":"progresso_medio","label":"Progresso médio (%)"},
    {"key":"prazo","label":"Prazo"}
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
