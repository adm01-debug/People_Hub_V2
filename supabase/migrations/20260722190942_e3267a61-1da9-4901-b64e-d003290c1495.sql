
CREATE OR REPLACE VIEW public.v_onboarding_progresso
WITH (security_invoker = true) AS
SELECT
  eo.id AS onboarding_id,
  eo.user_id,
  p.full_name AS colaborador,
  p.email AS colaborador_email,
  p.department AS departamento,
  eo.process_type,
  eo.status,
  eo.start_date,
  eo.target_end_date,
  eo.completed_at,
  eo.buddy_id,
  pb.full_name AS buddy,
  eo.checklist_id,
  oc.name AS checklist_nome,
  COALESCE(t.total, 0) AS tarefas_total,
  COALESCE(t.completed, 0) AS tarefas_concluidas,
  COALESCE(t.pending, 0) AS tarefas_pendentes,
  COALESCE(t.in_progress, 0) AS tarefas_em_andamento,
  COALESCE(t.skipped, 0) AS tarefas_puladas,
  COALESCE(t.overdue, 0) AS tarefas_atrasadas,
  CASE
    WHEN COALESCE(t.total, 0) = 0 THEN 0
    ELSE ROUND((t.completed::numeric / t.total::numeric) * 100, 1)
  END AS progresso_pct,
  eo.created_at,
  eo.updated_at
FROM public.employee_onboarding eo
LEFT JOIN public.profiles p ON p.id = eo.user_id
LEFT JOIN public.profiles pb ON pb.id = eo.buddy_id
LEFT JOIN public.onboarding_checklists oc ON oc.id = eo.checklist_id
LEFT JOIN LATERAL (
  SELECT
    COUNT(*) AS total,
    COUNT(*) FILTER (WHERE status = 'completed') AS completed,
    COUNT(*) FILTER (WHERE status = 'pending') AS pending,
    COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
    COUNT(*) FILTER (WHERE status = 'skipped') AS skipped,
    COUNT(*) FILTER (
      WHERE status IN ('pending', 'in_progress')
        AND due_date IS NOT NULL
        AND due_date < CURRENT_DATE
    ) AS overdue
  FROM public.employee_onboarding_tasks eot
  WHERE eot.employee_onboarding_id = eo.id
) t ON true;

GRANT SELECT ON public.v_onboarding_progresso TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'onboarding-progresso',
  'Onboarding — Progresso',
  'Progresso dos processos de onboarding/offboarding, com tarefas concluídas, pendentes e atrasadas por colaborador.',
  'organizacional',
  'public.v_onboarding_progresso',
  jsonb_build_object('columns', jsonb_build_array(
    jsonb_build_object('key', 'colaborador', 'label', 'Colaborador'),
    jsonb_build_object('key', 'colaborador_email', 'label', 'E-mail'),
    jsonb_build_object('key', 'departamento', 'label', 'Departamento'),
    jsonb_build_object('key', 'checklist_nome', 'label', 'Checklist'),
    jsonb_build_object('key', 'process_type', 'label', 'Tipo'),
    jsonb_build_object('key', 'status', 'label', 'Status'),
    jsonb_build_object('key', 'buddy', 'label', 'Buddy'),
    jsonb_build_object('key', 'start_date', 'label', 'Início'),
    jsonb_build_object('key', 'target_end_date', 'label', 'Prazo'),
    jsonb_build_object('key', 'tarefas_total', 'label', 'Tarefas'),
    jsonb_build_object('key', 'tarefas_concluidas', 'label', 'Concluídas'),
    jsonb_build_object('key', 'tarefas_pendentes', 'label', 'Pendentes'),
    jsonb_build_object('key', 'tarefas_atrasadas', 'label', 'Atrasadas'),
    jsonb_build_object('key', 'progresso_pct', 'label', 'Progresso %')
  )),
  true
)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      category = EXCLUDED.category,
      query_view = EXCLUDED.query_view,
      columns_config = EXCLUDED.columns_config,
      is_active = true;
