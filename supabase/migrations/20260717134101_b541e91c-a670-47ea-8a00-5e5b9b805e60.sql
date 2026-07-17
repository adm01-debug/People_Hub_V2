
CREATE OR REPLACE VIEW public.v_one_on_ones_por_gestor
WITH (security_invoker = true) AS
SELECT
  o.manager_id,
  mp.full_name AS gestor_nome,
  COUNT(DISTINCT o.report_id) AS liderados_com_1on1,
  COUNT(*) AS total_reunioes,
  COUNT(*) FILTER (WHERE o.status = 'completed') AS realizadas,
  COUNT(*) FILTER (WHERE o.status = 'scheduled') AS agendadas,
  COUNT(*) FILTER (WHERE o.status = 'cancelled') AS canceladas,
  COUNT(*) FILTER (WHERE o.scheduled_at >= now() - interval '30 days') AS ultimos_30_dias,
  COUNT(*) FILTER (WHERE o.scheduled_at >= now() - interval '90 days') AS ultimos_90_dias,
  COUNT(DISTINCT a.id) AS total_acoes,
  COUNT(DISTINCT a.id) FILTER (WHERE a.completed) AS acoes_concluidas,
  COUNT(DISTINCT t.id) AS total_topicos,
  MAX(o.scheduled_at) AS ultima_reuniao,
  MIN(o.scheduled_at) FILTER (WHERE o.scheduled_at > now()) AS proxima_reuniao
FROM public.one_on_ones o
LEFT JOIN public.profiles mp ON mp.id = o.manager_id
LEFT JOIN public.one_on_one_actions a ON a.meeting_id = o.id
LEFT JOIN public.one_on_one_topics t ON t.meeting_id = o.id
GROUP BY o.manager_id, mp.full_name;

GRANT SELECT ON public.v_one_on_ones_por_gestor TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, allowed_roles, is_active)
VALUES (
  'one-on-ones-por-gestor',
  '1:1s por Gestor',
  'Frequência e distribuição de reuniões 1:1 por gestor, com contagens por status, ações e tópicos.',
  'desempenho',
  'v_one_on_ones_por_gestor',
  ARRAY['admin'],
  true
)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  query_view = EXCLUDED.query_view,
  is_active = true;
