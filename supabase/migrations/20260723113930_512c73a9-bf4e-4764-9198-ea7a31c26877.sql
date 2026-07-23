
CREATE OR REPLACE VIEW public.v_ajustes_ponto_por_status
WITH (security_invoker = true) AS
WITH base AS (
  SELECT
    ta.user_id,
    p.full_name AS colaborador,
    p.email,
    date_trunc('month', ta.requested_at)::date AS mes,
    ta.status,
    ta.reviewed_at,
    EXTRACT(EPOCH FROM (ta.reviewed_at - ta.requested_at))/3600.0 AS horas_ate_revisao
  FROM public.time_adjustments ta
  LEFT JOIN public.profiles p ON p.id = ta.user_id
)
SELECT
  user_id,
  COALESCE(colaborador, 'Sem nome') AS colaborador,
  email,
  mes,
  COUNT(*) AS total_ajustes,
  COUNT(*) FILTER (WHERE status = 'pending')   AS pendentes,
  COUNT(*) FILTER (WHERE status = 'approved')  AS aprovados,
  COUNT(*) FILTER (WHERE status = 'rejected')  AS rejeitados,
  COUNT(*) FILTER (WHERE status = 'cancelled') AS cancelados,
  ROUND(AVG(horas_ate_revisao) FILTER (WHERE reviewed_at IS NOT NULL)::numeric, 2) AS media_horas_revisao,
  ROUND(
    (COUNT(*) FILTER (WHERE status = 'approved')::numeric
     / NULLIF(COUNT(*) FILTER (WHERE status IN ('approved','rejected')), 0)) * 100,
    2
  ) AS taxa_aprovacao_pct
FROM base
GROUP BY user_id, colaborador, email, mes
ORDER BY mes DESC, total_ajustes DESC;

GRANT SELECT ON public.v_ajustes_ponto_por_status TO authenticated;

INSERT INTO public.report_definitions (code, name, category, query_view, description, parameters, columns_config, allowed_roles, is_active)
VALUES (
  'ajustes-ponto-por-status',
  'Ajustes de Ponto por Status',
  'ponto',
  'public.v_ajustes_ponto_por_status',
  'Consolidação mensal de ajustes de ponto por colaborador: totais por status, taxa de aprovação e tempo médio até revisão.',
  '{}'::jsonb,
  '{"columns":[
     {"key":"colaborador","label":"Colaborador"},
     {"key":"email","label":"E-mail"},
     {"key":"mes","label":"Mês"},
     {"key":"total_ajustes","label":"Total"},
     {"key":"pendentes","label":"Pendentes"},
     {"key":"aprovados","label":"Aprovados"},
     {"key":"rejeitados","label":"Rejeitados"},
     {"key":"cancelados","label":"Cancelados"},
     {"key":"media_horas_revisao","label":"Horas médias p/ revisão"},
     {"key":"taxa_aprovacao_pct","label":"Taxa de aprovação (%)"}
   ]}'::jsonb,
  ARRAY['admin','manager'],
  true
)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    category = EXCLUDED.category,
    query_view = EXCLUDED.query_view,
    description = EXCLUDED.description,
    columns_config = EXCLUDED.columns_config,
    allowed_roles = EXCLUDED.allowed_roles,
    is_active = true,
    updated_at = now();
