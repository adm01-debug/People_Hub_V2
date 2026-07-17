
CREATE OR REPLACE VIEW public.v_recrutamento_pipeline
WITH (security_invoker = true) AS
SELECT
  v.id AS vacancy_id,
  v.title AS vaga,
  v.status AS status_vaga,
  d.name AS departamento,
  l.name AS localidade,
  v.vacancies_count AS posicoes,
  v.published_at,
  v.closes_at,
  COUNT(a.id) AS total_candidaturas,
  COUNT(*) FILTER (WHERE a.stage = 'applied') AS aplicados,
  COUNT(*) FILTER (WHERE a.stage = 'screening') AS em_triagem,
  COUNT(*) FILTER (WHERE a.stage = 'interview') AS em_entrevista,
  COUNT(*) FILTER (WHERE a.stage = 'offer') AS em_oferta,
  COUNT(*) FILTER (WHERE a.stage = 'hired') AS contratados,
  COUNT(*) FILTER (WHERE a.stage = 'rejected') AS rejeitados,
  COUNT(*) FILTER (WHERE a.stage = 'withdrawn') AS desistentes,
  ROUND(
    CASE WHEN COUNT(a.id) > 0
      THEN (COUNT(*) FILTER (WHERE a.stage = 'hired'))::numeric * 100.0 / COUNT(a.id)
      ELSE 0
    END, 2
  ) AS taxa_conversao_pct,
  ROUND(AVG(EXTRACT(EPOCH FROM (a.moved_at - a.applied_at)) / 86400.0)::numeric, 1) AS dias_medios_no_processo
FROM public.vacancies v
LEFT JOIN public.departments d ON d.id = v.department_id
LEFT JOIN public.locations l ON l.id = v.location_id
LEFT JOIN public.candidate_applications a ON a.vacancy_id = v.id
GROUP BY v.id, v.title, v.status, d.name, l.name, v.vacancies_count, v.published_at, v.closes_at
ORDER BY v.published_at DESC NULLS LAST, v.title;

GRANT SELECT ON public.v_recrutamento_pipeline TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'recrutamento-pipeline',
  'Recrutamento — Pipeline de Vagas',
  'Funil de candidaturas por vaga, com distribuição por etapa, taxa de conversão em contratação e tempo médio no processo.',
  'organizacional',
  'public.v_recrutamento_pipeline',
  '{"columns":[
    {"key":"vaga","label":"Vaga"},
    {"key":"status_vaga","label":"Status"},
    {"key":"departamento","label":"Departamento"},
    {"key":"localidade","label":"Localidade"},
    {"key":"posicoes","label":"Posições"},
    {"key":"total_candidaturas","label":"Candidaturas"},
    {"key":"aplicados","label":"Aplicados"},
    {"key":"em_triagem","label":"Triagem"},
    {"key":"em_entrevista","label":"Entrevista"},
    {"key":"em_oferta","label":"Oferta"},
    {"key":"contratados","label":"Contratados"},
    {"key":"rejeitados","label":"Rejeitados"},
    {"key":"desistentes","label":"Desistentes"},
    {"key":"taxa_conversao_pct","label":"Conversão (%)"},
    {"key":"dias_medios_no_processo","label":"Dias médios"}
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
