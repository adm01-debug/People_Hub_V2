
CREATE OR REPLACE VIEW public.v_ativos_por_colaborador
WITH (security_invoker = true) AS
SELECT
  p.id AS user_id,
  p.full_name,
  p.email,
  p.department,
  COUNT(*)::int AS total_ativos,
  COALESCE(SUM(a.purchase_price), 0)::numeric(14,2) AS valor_total,
  COUNT(*) FILTER (WHERE a.status = 'maintenance')::int AS em_manutencao,
  COUNT(*) FILTER (WHERE a.warranty_until IS NOT NULL AND a.warranty_until < CURRENT_DATE)::int AS garantia_vencida,
  COUNT(*) FILTER (WHERE aa.responsibility_signed = false)::int AS sem_termo_assinado,
  COALESCE(NULLIF(string_agg(DISTINCT COALESCE(a.category, 'sem_categoria'), ', ' ORDER BY COALESCE(a.category, 'sem_categoria')), ''), '—') AS categorias,
  MIN(aa.assigned_at) AS primeira_alocacao,
  MAX(aa.assigned_at) AS ultima_alocacao
FROM public.asset_assignments aa
JOIN public.assets a ON a.id = aa.asset_id
JOIN public.profiles p ON p.id = aa.user_id
WHERE aa.returned_at IS NULL
GROUP BY p.id, p.full_name, p.email, p.department
ORDER BY total_ativos DESC, p.full_name;

GRANT SELECT ON public.v_ativos_por_colaborador TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, parameters, allowed_roles, is_active)
VALUES (
  'ativos-por-colaborador',
  'Ativos por Colaborador',
  'Equipamentos atualmente alocados por colaborador: total, valor, categorias, garantia vencida e datas de alocação.',
  'organizacional',
  'public.v_ativos_por_colaborador',
  jsonb_build_object('columns', jsonb_build_array(
    jsonb_build_object('key','full_name','label','Colaborador'),
    jsonb_build_object('key','email','label','E-mail'),
    jsonb_build_object('key','department','label','Departamento'),
    jsonb_build_object('key','total_ativos','label','Total'),
    jsonb_build_object('key','valor_total','label','Valor (R$)'),
    jsonb_build_object('key','categorias','label','Categorias'),
    jsonb_build_object('key','em_manutencao','label','Em manutenção'),
    jsonb_build_object('key','garantia_vencida','label','Garantia vencida'),
    jsonb_build_object('key','sem_termo_assinado','label','Sem termo'),
    jsonb_build_object('key','primeira_alocacao','label','1ª alocação'),
    jsonb_build_object('key','ultima_alocacao','label','Última alocação')
  )),
  '{}'::jsonb,
  ARRAY['admin']::text[],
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
