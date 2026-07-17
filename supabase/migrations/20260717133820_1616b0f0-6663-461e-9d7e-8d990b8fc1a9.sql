
CREATE OR REPLACE VIEW public.v_clima_por_pesquisa
WITH (security_invoker = true) AS
SELECT
  s.id AS survey_id,
  s.name AS pesquisa,
  s.status::text AS status,
  s.start_date,
  s.end_date,
  s.is_anonymous AS anonima,
  (SELECT COUNT(*) FROM public.survey_participants sp WHERE sp.survey_id = s.id) AS convidados,
  (SELECT COUNT(DISTINCT r.user_id) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.user_id IS NOT NULL) AS respondentes_identificados,
  (SELECT COUNT(*) FROM public.survey_responses r WHERE r.survey_id = s.id) AS total_respostas,
  ROUND(
    (SELECT COUNT(DISTINCT r.user_id)::numeric FROM public.survey_responses r WHERE r.survey_id = s.id AND r.user_id IS NOT NULL)
    / NULLIF((SELECT COUNT(*) FROM public.survey_participants sp WHERE sp.survey_id = s.id), 0) * 100, 1
  ) AS taxa_participacao,
  ROUND(
    (SELECT AVG(r.numeric_value) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.numeric_value IS NOT NULL)::numeric, 2
  ) AS media_numerica,
  (SELECT COUNT(*) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.numeric_value = 1) AS notas_1,
  (SELECT COUNT(*) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.numeric_value = 2) AS notas_2,
  (SELECT COUNT(*) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.numeric_value = 3) AS notas_3,
  (SELECT COUNT(*) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.numeric_value = 4) AS notas_4,
  (SELECT COUNT(*) FROM public.survey_responses r WHERE r.survey_id = s.id AND r.numeric_value = 5) AS notas_5
FROM public.climate_surveys s
ORDER BY s.start_date DESC NULLS LAST;

GRANT SELECT ON public.v_clima_por_pesquisa TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'clima-por-pesquisa',
  'Clima por Pesquisa',
  'Consolida cada pesquisa de clima: convidados, respondentes, total de respostas, taxa de participação, média das notas e distribuição de 1 a 5.',
  'desempenho',
  'public.v_clima_por_pesquisa',
  jsonb_build_object('columns', jsonb_build_array(
    jsonb_build_object('key','pesquisa','label','Pesquisa'),
    jsonb_build_object('key','status','label','Status'),
    jsonb_build_object('key','start_date','label','Início'),
    jsonb_build_object('key','end_date','label','Fim'),
    jsonb_build_object('key','anonima','label','Anônima'),
    jsonb_build_object('key','convidados','label','Convidados'),
    jsonb_build_object('key','respondentes_identificados','label','Respondentes'),
    jsonb_build_object('key','total_respostas','label','Respostas'),
    jsonb_build_object('key','taxa_participacao','label','% Participação'),
    jsonb_build_object('key','media_numerica','label','Média'),
    jsonb_build_object('key','notas_1','label','Notas 1'),
    jsonb_build_object('key','notas_2','label','Notas 2'),
    jsonb_build_object('key','notas_3','label','Notas 3'),
    jsonb_build_object('key','notas_4','label','Notas 4'),
    jsonb_build_object('key','notas_5','label','Notas 5')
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
