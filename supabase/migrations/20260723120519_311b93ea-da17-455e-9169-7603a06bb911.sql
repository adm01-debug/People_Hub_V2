
CREATE OR REPLACE VIEW public.v_treinamentos_conclusao_por_area
WITH (security_invoker = true) AS
WITH base AS (
  SELECT
    COALESCE(NULLIF(TRIM(p.department), ''), d.name, 'Sem departamento') AS departamento,
    te.status,
    te.progress,
    te.completed_at,
    te.enrolled_at,
    t.due_date,
    te.user_id,
    te.training_id
  FROM public.training_enrollments te
  JOIN public.trainings t ON t.id = te.training_id
  LEFT JOIN public.profiles p ON p.id = te.user_id
  LEFT JOIN public.departments d ON d.id = p.department_id
)
SELECT
  departamento,
  COUNT(*)::bigint AS total_matriculas,
  COUNT(DISTINCT user_id)::bigint AS colaboradores,
  COUNT(DISTINCT training_id)::bigint AS treinamentos_distintos,
  COUNT(*) FILTER (WHERE status = 'completed')::bigint AS concluidos,
  COUNT(*) FILTER (WHERE status = 'in_progress')::bigint AS em_andamento,
  COUNT(*) FILTER (WHERE status = 'not_started')::bigint AS nao_iniciados,
  COUNT(*) FILTER (
    WHERE status <> 'completed'
      AND due_date IS NOT NULL
      AND due_date < CURRENT_DATE
  )::bigint AS atrasados,
  ROUND(AVG(COALESCE(progress, 0))::numeric, 2) AS progresso_medio,
  ROUND(
    (COUNT(*) FILTER (WHERE status = 'completed')::numeric
     / NULLIF(COUNT(*), 0)::numeric) * 100,
    2
  ) AS taxa_conclusao_pct,
  ROUND(
    AVG(
      EXTRACT(EPOCH FROM (completed_at - enrolled_at)) / 86400.0
    ) FILTER (WHERE status = 'completed' AND completed_at IS NOT NULL)::numeric,
    2
  ) AS media_dias_para_concluir
FROM base
GROUP BY departamento
ORDER BY total_matriculas DESC;

GRANT SELECT ON public.v_treinamentos_conclusao_por_area TO authenticated;

INSERT INTO public.report_definitions (code, name, category, description, query_view, parameters, columns_config, allowed_roles, is_active)
VALUES (
  'treinamentos-conclusao-por-area',
  'Conclusão de Treinamentos por Área',
  'treinamentos',
  'Taxa de conclusão, atrasos e progresso médio de treinamentos agregados por departamento.',
  'public.v_treinamentos_conclusao_por_area',
  '{}'::jsonb,
  '{"columns":[
    {"key":"departamento","label":"Departamento"},
    {"key":"total_matriculas","label":"Matrículas","type":"number"},
    {"key":"colaboradores","label":"Colaboradores","type":"number"},
    {"key":"treinamentos_distintos","label":"Treinamentos","type":"number"},
    {"key":"concluidos","label":"Concluídos","type":"number"},
    {"key":"em_andamento","label":"Em andamento","type":"number"},
    {"key":"nao_iniciados","label":"Não iniciados","type":"number"},
    {"key":"atrasados","label":"Atrasados","type":"number"},
    {"key":"progresso_medio","label":"Progresso médio (%)","type":"number"},
    {"key":"taxa_conclusao_pct","label":"Taxa de conclusão (%)","type":"number"},
    {"key":"media_dias_para_concluir","label":"Média de dias p/ concluir","type":"number"}
  ]}'::jsonb,
  ARRAY['admin','manager'],
  true
)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  query_view = EXCLUDED.query_view,
  columns_config = EXCLUDED.columns_config,
  allowed_roles = EXCLUDED.allowed_roles,
  is_active = true;
