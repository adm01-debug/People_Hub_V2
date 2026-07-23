
CREATE OR REPLACE VIEW public.v_ponto_horas_trabalhadas
WITH (security_invoker = true) AS
WITH ordered AS (
  SELECT
    te.user_id,
    te.type,
    te.entry_at,
    (te.entry_at AT TIME ZONE 'America/Sao_Paulo')::date AS local_date,
    LAG(te.type) OVER (PARTITION BY te.user_id ORDER BY te.entry_at) AS prev_type
  FROM public.time_entries te
),
-- deduplica batidas consecutivas de mesmo tipo
clean AS (
  SELECT user_id, type, entry_at, local_date
  FROM ordered
  WHERE prev_type IS NULL OR prev_type <> type
),
paired AS (
  SELECT
    user_id,
    local_date,
    type,
    entry_at,
    LEAD(entry_at) OVER (PARTITION BY user_id ORDER BY entry_at) AS next_at,
    LEAD(type)     OVER (PARTITION BY user_id ORDER BY entry_at) AS next_type
  FROM clean
),
intervals AS (
  SELECT
    user_id,
    local_date,
    EXTRACT(EPOCH FROM (next_at - entry_at)) / 60.0 AS minutos
  FROM paired
  WHERE type IN ('check_in','break_end')
    AND next_type IN ('break_start','check_out')
    AND next_at IS NOT NULL
),
por_dia AS (
  SELECT user_id, local_date, COALESCE(SUM(minutos), 0) AS minutos_dia
  FROM intervals
  GROUP BY user_id, local_date
),
batidas AS (
  SELECT
    user_id,
    date_trunc('month', (entry_at AT TIME ZONE 'America/Sao_Paulo'))::date AS mes,
    COUNT(*) AS total_batidas,
    COUNT(*) FILTER (WHERE type = 'check_in') AS check_ins
  FROM public.time_entries
  GROUP BY user_id, date_trunc('month', (entry_at AT TIME ZONE 'America/Sao_Paulo'))::date
),
mensal AS (
  SELECT
    user_id,
    date_trunc('month', local_date)::date AS mes,
    COUNT(DISTINCT local_date) AS dias_trabalhados,
    COALESCE(SUM(minutos_dia), 0) AS minutos_trabalhados
  FROM por_dia
  GROUP BY user_id, date_trunc('month', local_date)::date
)
SELECT
  b.user_id,
  COALESCE(p.full_name, 'Sem nome') AS full_name,
  COALESCE(p.department, 'Sem departamento') AS department,
  b.mes,
  COALESCE(m.dias_trabalhados, 0) AS dias_trabalhados,
  ROUND(COALESCE(m.minutos_trabalhados, 0)::numeric, 0) AS minutos_trabalhados,
  ROUND((COALESCE(m.minutos_trabalhados, 0) / 60.0)::numeric, 2) AS horas_trabalhadas,
  b.total_batidas,
  b.check_ins,
  CASE
    WHEN COALESCE(m.dias_trabalhados, 0) > 0
      THEN ROUND(((COALESCE(m.minutos_trabalhados, 0) / 60.0) / m.dias_trabalhados)::numeric, 2)
    ELSE 0
  END AS media_horas_dia
FROM batidas b
LEFT JOIN mensal m ON m.user_id = b.user_id AND m.mes = b.mes
LEFT JOIN public.profiles p ON p.id = b.user_id
ORDER BY b.mes DESC, full_name;

GRANT SELECT ON public.v_ponto_horas_trabalhadas TO authenticated;

INSERT INTO public.report_definitions (code, name, description, category, query_view, columns_config, is_active)
VALUES (
  'ponto-horas-trabalhadas',
  'Ponto — Horas Trabalhadas por Mês',
  'Agrega horas trabalhadas por colaborador e mês, com dias trabalhados, total de batidas e média de horas por dia. Pares check_in→check_out (e break_end→break_start) computados via janela.',
  'ponto',
  'public.v_ponto_horas_trabalhadas',
  '{"columns":[
    {"key":"full_name","label":"Colaborador"},
    {"key":"department","label":"Departamento"},
    {"key":"mes","label":"Mês"},
    {"key":"dias_trabalhados","label":"Dias trabalhados"},
    {"key":"horas_trabalhadas","label":"Horas trabalhadas"},
    {"key":"media_horas_dia","label":"Média h/dia"},
    {"key":"total_batidas","label":"Total de batidas"},
    {"key":"check_ins","label":"Check-ins"}
  ]}'::jsonb,
  true
)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  query_view = EXCLUDED.query_view,
  columns_config = EXCLUDED.columns_config,
  is_active = true;
