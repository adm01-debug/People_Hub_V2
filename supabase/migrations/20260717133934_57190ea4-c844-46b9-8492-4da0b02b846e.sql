
CREATE OR REPLACE VIEW public.v_pdi_progresso
WITH (security_invoker = true) AS
SELECT
  p.id AS plan_id,
  pr.full_name AS colaborador,
  pr.email AS email,
  p.title AS plano,
  p.focus_area AS foco,
  p.status::text AS status,
  p.start_date,
  p.end_date,
  p.progress AS progresso_registrado,
  COUNT(a.id) AS total_acoes,
  COUNT(*) FILTER (WHERE a.completed = true) AS acoes_concluidas,
  COUNT(*) FILTER (WHERE a.completed = false) AS acoes_pendentes,
  COUNT(*) FILTER (WHERE a.completed = false AND a.due_date < CURRENT_DATE) AS acoes_atrasadas,
  ROUND(
    (COUNT(*) FILTER (WHERE a.completed = true))::numeric
    / NULLIF(COUNT(a.id), 0) * 100, 1
  ) AS progresso_calculado
FROM public.pdi_plans p
LEFT JOIN public.pdi_actions a ON a.plan_id = p.id
LEFT JOIN public.profiles pr ON pr.id = p.employee_id
GROUP BY p.id, pr.full_name, pr.email, p.title, p.focus_area, p.status, p.start_date, p.end_date, p.progress
ORDER BY p.start_date DESC NULLS LAST;

GRANT SELECT ON public.v_pdi_progresso TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'pdi-progresso',
  'PDI - Progresso',
  'Consolida cada plano de PDI: colaborador, foco, período, status, ações totais/concluídas/atrasadas e comparação entre progresso registrado e calculado.',
  'desempenho',
  'public.v_pdi_progresso',
  jsonb_build_object('columns', jsonb_build_array(
    jsonb_build_object('key','colaborador','label','Colaborador'),
    jsonb_build_object('key','email','label','E-mail'),
    jsonb_build_object('key','plano','label','Plano'),
    jsonb_build_object('key','foco','label','Foco'),
    jsonb_build_object('key','status','label','Status'),
    jsonb_build_object('key','start_date','label','Início'),
    jsonb_build_object('key','end_date','label','Fim'),
    jsonb_build_object('key','total_acoes','label','Total ações'),
    jsonb_build_object('key','acoes_concluidas','label','Concluídas'),
    jsonb_build_object('key','acoes_pendentes','label','Pendentes'),
    jsonb_build_object('key','acoes_atrasadas','label','Atrasadas'),
    jsonb_build_object('key','progresso_registrado','label','% Registrado'),
    jsonb_build_object('key','progresso_calculado','label','% Calculado')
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
