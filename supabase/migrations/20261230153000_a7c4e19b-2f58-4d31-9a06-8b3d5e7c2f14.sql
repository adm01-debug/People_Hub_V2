-- Etapa G (roadmap .lovable/plan.md) — correção do cache de ai_insights.
--
-- Causa: uq_ai_insights_escopo_periodo foi criado sem NULLS NOT DISTINCT.
-- Em Postgres, NULL é distinto de NULL em índice único, então o ON CONFLICT
-- usado pela edge function engagement-insights (onConflict:
-- "kind,department_id,manager_id,period_start,period_end") NUNCA encontra
-- conflito quando department_id ou manager_id é NULL — que é o caso do
-- monthly_summary da empresa inteira e do risk_alert sem gestor. Resultado:
-- cada geração mensal insere uma linha nova e o cache nunca deduplica.
--
-- Correção: recriar o índice com NULLS NOT DISTINCT (PostgreSQL 15+).

-- 1) Deduplica linhas já criadas pelo defeito, preservando a mais recente.
DELETE FROM public.ai_insights a
USING public.ai_insights b
WHERE a.kind = b.kind
  AND a.department_id IS NOT DISTINCT FROM b.department_id
  AND a.manager_id IS NOT DISTINCT FROM b.manager_id
  AND a.period_start = b.period_start
  AND a.period_end = b.period_end
  AND (a.updated_at, a.id) < (b.updated_at, b.id);

-- 2) Recria o índice com semântica NULL-como-valor.
DROP INDEX IF EXISTS public.uq_ai_insights_escopo_periodo;

CREATE UNIQUE INDEX uq_ai_insights_escopo_periodo
  ON public.ai_insights (kind, department_id, manager_id, period_start, period_end)
  NULLS NOT DISTINCT;

COMMENT ON INDEX public.uq_ai_insights_escopo_periodo IS
  'Um insight por (kind, escopo, período). NULLS NOT DISTINCT é obrigatório: department_id/manager_id são anuláveis e o ON CONFLICT da edge function engagement-insights depende disso para deduplicar.';
