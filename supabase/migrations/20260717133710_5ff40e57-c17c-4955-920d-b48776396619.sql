
CREATE OR REPLACE VIEW public.v_feedbacks_por_periodo
WITH (security_invoker = true) AS
SELECT
  date_trunc('month', f.created_at)::date AS periodo,
  to_char(date_trunc('month', f.created_at), 'YYYY-MM') AS mes,
  COUNT(*) AS total_feedbacks,
  COUNT(*) FILTER (WHERE f.type = 'praise')       AS elogios,
  COUNT(*) FILTER (WHERE f.type = 'constructive') AS construtivos,
  COUNT(*) FILTER (WHERE f.type = 'suggestion')   AS sugestoes,
  COUNT(*) FILTER (WHERE f.type = 'request')      AS pedidos,
  COUNT(*) FILTER (WHERE f.is_public = true)      AS publicos,
  COUNT(*) FILTER (WHERE f.is_public = false)     AS privados,
  COUNT(DISTINCT f.from_id) AS emissores_unicos,
  COUNT(DISTINCT f.to_id)   AS destinatarios_unicos,
  ROUND(
    (COUNT(*) FILTER (WHERE f.is_public = true))::numeric
    / NULLIF(COUNT(*), 0) * 100, 1
  ) AS percentual_publico
FROM public.feedbacks f
GROUP BY date_trunc('month', f.created_at)
ORDER BY periodo DESC;

GRANT SELECT ON public.v_feedbacks_por_periodo TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'feedbacks-por-periodo',
  'Feedbacks por Período',
  'Distribuição mensal de feedbacks: totais, tipos (elogio, construtivo, sugestão, pedido), visibilidade, emissores e destinatários únicos.',
  'desempenho',
  'public.v_feedbacks_por_periodo',
  jsonb_build_object('columns', jsonb_build_array(
    jsonb_build_object('key','mes','label','Mês'),
    jsonb_build_object('key','total_feedbacks','label','Total'),
    jsonb_build_object('key','elogios','label','Elogios'),
    jsonb_build_object('key','construtivos','label','Construtivos'),
    jsonb_build_object('key','sugestoes','label','Sugestões'),
    jsonb_build_object('key','pedidos','label','Pedidos'),
    jsonb_build_object('key','publicos','label','Públicos'),
    jsonb_build_object('key','privados','label','Privados'),
    jsonb_build_object('key','emissores_unicos','label','Emissores'),
    jsonb_build_object('key','destinatarios_unicos','label','Destinatários'),
    jsonb_build_object('key','percentual_publico','label','% Público')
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
