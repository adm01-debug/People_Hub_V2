
CREATE OR REPLACE VIEW public.v_ausencias_calendar
WITH (security_invoker = true) AS
WITH expanded AS (
  SELECT
    a.id AS absence_id,
    a.user_id,
    p.full_name,
    COALESCE(p.department, 'Sem departamento') AS department,
    a.type,
    a.status,
    a.leave_type_id,
    lt.code AS leave_type_code,
    lt.name AS leave_type_name,
    COALESCE(lt.color, '#64748b') AS color,
    COALESCE(lt.is_paid, true) AS is_paid,
    a.start_date,
    a.end_date,
    (a.end_date - a.start_date + 1) AS total_dias,
    gs.dia::date AS dia
  FROM public.absences a
  LEFT JOIN public.profiles p ON p.id = a.user_id
  LEFT JOIN public.leave_types lt ON lt.id = a.leave_type_id
  CROSS JOIN LATERAL generate_series(a.start_date, a.end_date, interval '1 day') AS gs(dia)
  WHERE a.status = 'aprovada'
)
SELECT
  absence_id, user_id, full_name, department, type, status,
  leave_type_id, leave_type_code, leave_type_name, color, is_paid,
  start_date, end_date, total_dias, dia,
  date_trunc('month', dia)::date AS mes,
  EXTRACT(ISODOW FROM dia)::int AS dia_semana,
  (EXTRACT(ISODOW FROM dia)::int IN (6,7)) AS eh_fim_de_semana
FROM expanded;

GRANT SELECT ON public.v_ausencias_calendar TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, allowed_roles, is_active)
VALUES (
  'ausencias-calendar',
  'Calendário de Ausências Aprovadas',
  'Visão dia a dia das ausências aprovadas, expandidas por data, com departamento, tipo e cor para renderização em calendário.',
  'ausencias',
  'v_ausencias_calendar',
  '[
    {"key":"dia","label":"Dia","type":"date"},
    {"key":"full_name","label":"Colaborador","type":"text"},
    {"key":"department","label":"Departamento","type":"text"},
    {"key":"leave_type_name","label":"Tipo de Licença","type":"text"},
    {"key":"leave_type_code","label":"Código","type":"text"},
    {"key":"color","label":"Cor","type":"text"},
    {"key":"is_paid","label":"Remunerada","type":"boolean"},
    {"key":"type","label":"Categoria","type":"text"},
    {"key":"start_date","label":"Início","type":"date"},
    {"key":"end_date","label":"Fim","type":"date"},
    {"key":"total_dias","label":"Total de Dias","type":"number"},
    {"key":"mes","label":"Mês","type":"date"},
    {"key":"dia_semana","label":"Dia da Semana (1-7)","type":"number"},
    {"key":"eh_fim_de_semana","label":"Fim de Semana","type":"boolean"}
  ]'::jsonb,
  ARRAY['admin','gestor']::text[],
  true
)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  query_view = EXCLUDED.query_view,
  columns_config = EXCLUDED.columns_config,
  allowed_roles = EXCLUDED.allowed_roles,
  is_active = true,
  updated_at = now();
