
CREATE OR REPLACE VIEW public.v_headcount_por_departamento AS
SELECT COALESCE(d.name, p.department, 'Sem departamento') AS departamento,
       COUNT(p.id)::int AS total_colaboradores
FROM public.profiles p
LEFT JOIN public.departments d ON d.id = p.department_id
GROUP BY 1 ORDER BY 2 DESC;

CREATE OR REPLACE VIEW public.v_ausencias_mensal AS
SELECT date_trunc('month', a.start_date)::date AS mes,
       COALESCE(lt.name, a.type, 'Não classificado') AS tipo,
       a.status,
       COUNT(*)::int AS total_solicitacoes,
       COALESCE(SUM((a.end_date - a.start_date) + 1), 0)::int AS total_dias
FROM public.absences a
LEFT JOIN public.leave_types lt ON lt.id = a.leave_type_id
GROUP BY 1, 2, 3 ORDER BY 1 DESC, 2;

CREATE OR REPLACE VIEW public.v_ausencias_por_status AS
SELECT status, COUNT(*)::int AS total FROM public.absences GROUP BY status ORDER BY total DESC;

GRANT SELECT ON public.v_headcount_por_departamento TO authenticated;
GRANT SELECT ON public.v_ausencias_mensal TO authenticated;
GRANT SELECT ON public.v_ausencias_por_status TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, parameters, allowed_roles, columns_config, is_active) VALUES
  ('headcount_departamento', 'Headcount por Departamento',
   'Total de colaboradores por departamento.', 'geral',
   'public.v_headcount_por_departamento', '{}'::jsonb, ARRAY['admin','manager'],
   '{"columns":[{"key":"departamento","label":"Departamento"},{"key":"total_colaboradores","label":"Colaboradores"}]}'::jsonb, true),
  ('ausencias_mensal', 'Ausências por Mês/Tipo',
   'Volume de solicitações e dias de ausência agrupados por mês, tipo e status.', 'ausencias',
   'public.v_ausencias_mensal', '{}'::jsonb, ARRAY['admin','manager'],
   '{"columns":[{"key":"mes","label":"Mês"},{"key":"tipo","label":"Tipo"},{"key":"status","label":"Status"},{"key":"total_solicitacoes","label":"Solicitações"},{"key":"total_dias","label":"Dias"}]}'::jsonb, true),
  ('ausencias_status', 'Ausências por Status',
   'Contagem consolidada de ausências por status.', 'ausencias',
   'public.v_ausencias_por_status', '{}'::jsonb, ARRAY['admin','manager'],
   '{"columns":[{"key":"status","label":"Status"},{"key":"total","label":"Total"}]}'::jsonb, true)
ON CONFLICT (code) DO UPDATE
  SET name=EXCLUDED.name, description=EXCLUDED.description, query_view=EXCLUDED.query_view,
      columns_config=EXCLUDED.columns_config, updated_at=now();
