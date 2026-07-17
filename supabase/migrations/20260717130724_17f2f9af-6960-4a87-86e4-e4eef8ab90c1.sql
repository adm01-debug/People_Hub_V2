
CREATE OR REPLACE VIEW public.v_ausencias_por_colaborador
WITH (security_invoker = true) AS
SELECT
  p.id AS colaborador_id,
  p.full_name AS colaborador,
  d.name AS departamento,
  COUNT(a.id) FILTER (WHERE a.status = 'approved') AS ausencias_aprovadas,
  COUNT(a.id) FILTER (WHERE a.status = 'pending')  AS ausencias_pendentes,
  COUNT(a.id) FILTER (WHERE a.status = 'rejected') AS ausencias_rejeitadas,
  COALESCE(SUM(
    CASE WHEN a.status = 'approved'
         THEN (a.end_date - a.start_date + 1)
         ELSE 0 END
  ), 0) AS dias_totais_aprovados
FROM public.profiles p
LEFT JOIN public.departments d ON d.id = p.department_id
LEFT JOIN public.absences a ON a.user_id = p.id
GROUP BY p.id, p.full_name, d.name
ORDER BY dias_totais_aprovados DESC, p.full_name;

GRANT SELECT ON public.v_ausencias_por_colaborador TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'ausencias-por-colaborador',
  'Ausências por Colaborador',
  'Consolidado de dias e status de ausências agrupado por colaborador',
  'ausencias',
  'v_ausencias_por_colaborador',
  '{"columns":[
    {"key":"colaborador","label":"Colaborador"},
    {"key":"departamento","label":"Departamento"},
    {"key":"ausencias_aprovadas","label":"Aprovadas"},
    {"key":"ausencias_pendentes","label":"Pendentes"},
    {"key":"ausencias_rejeitadas","label":"Rejeitadas"},
    {"key":"dias_totais_aprovados","label":"Dias (aprovados)"}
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
