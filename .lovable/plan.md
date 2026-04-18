
Let me check the relevant files quickly.

Current state from context:
- `survey_responses` SELECT: only admin or own (non-anon). Non-admins can't see responses → can't compute eNPS/satisfaction client-side. That's the bug.
- `climate_surveys` SELECT: only `active` or admin. Closed surveys hidden from regular users.
- `useClimate` computes everything client-side from `responses` array — fails for non-admins.

# Plano — Corrigir Clima sem expor respostas individuais

## 1. Migration

**RPC `get_climate_metrics(_survey_id uuid)`** — SECURITY DEFINER, retorna agregados:
```sql
RETURNS TABLE (
  enps int, promoters int, neutrals int, detractors int,
  satisfaction numeric, respondent_count int,
  response_count int, total_audience int, response_rate int
)
```
Lógica:
- Valida que survey existe e (status='active'/'closed' OR admin) — senão raise.
- eNPS: agrega `numeric_value` da pergunta `enps` em buckets 9-10/7-8/0-6.
- Satisfação: AVG das respostas de perguntas tipo `scale`.
- Respondentes: anônima → `ceil(count(responses)/count(questions))`; não-anônima → `count(distinct user_id)`.
- `total_audience`: `count(*)` de profiles.
- Sem retornar nenhuma linha individual.

**RPC `get_climate_enps_history()`** — análoga, retorna `(survey_id, name, created_at, enps)` para todas as pesquisas active/closed visíveis. Necessária porque hoje o histórico também depende de `responses`.

**Policy update** — liberar leitura de pesquisas encerradas:
```sql
DROP POLICY "View active surveys" ON climate_surveys;
CREATE POLICY "View surveys" ON climate_surveys
FOR SELECT TO authenticated
USING (status IN ('active','closed') OR has_role(auth.uid(),'admin'));
```
E `survey_questions` já cobre via EXISTS — atualizar para incluir 'closed':
```sql
DROP POLICY "View questions" ON survey_questions;
CREATE POLICY "View questions" ON survey_questions
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM climate_surveys s
  WHERE s.id = survey_id AND (s.status IN ('active','closed') OR has_role(auth.uid(),'admin'))));
```

## 2. Refatorar `useClimate`

- Remover `supabase.from("survey_responses").select("*")` da `fetchAll` (não-admin nem teria permissão).
- Manter fetch de `climate_surveys` + `survey_questions` + count de profiles.
- Para cada survey active/closed, chamar `supabase.rpc("get_climate_metrics", { _survey_id })` e armazenar em `Map<surveyId, metrics>`.
- `stats` derivado das métricas da survey ativa (não mais do array `responses`).
- `enpsHistory` via `get_climate_enps_history`.
- `hasAnswered` para não-anônimas: hoje filtra `responses.user_id === user.id`. Sem acesso a responses, criar mini-RPC `has_user_answered_survey(_survey_id)` (SECURITY DEFINER, retorna boolean) — ou simplesmente um SELECT direto restrito (já permitido pela policy "Users view own non-anon responses"). Manter o SELECT direto, escopo `eq("user_id", user.id).eq("survey_id", id)` — funciona com a policy existente.
- Realtime: continuar escutando `climate_surveys`, `survey_questions`, `survey_responses` (insert dispara refetch — refetch chama RPCs).
- Admins não precisam de tratamento especial; RPC já cobre todos.

## 3. Componentes

- `Clima.tsx`: trocar leitura de `stats.satisfaction`/`promoters`/etc. (já vem do hook). Remover lógica `dimensions` que dependia de `responses`; substituir por iterar sobre o Map de métricas e mostrar `satisfaction` por survey.
- Tipos exportados: substituir `responses: SurveyResponse[]` por `metricsBySurvey: Record<string, ClimateMetrics>`.

## 4. Validação

- Linter: 0 warnings (RPCs com `SET search_path = public`).
- Como colaborador: vê pesquisa encerrada, vê eNPS/satisfação/distribuição da ativa, sem expor respostas individuais.
- Como admin: idem, e ainda pode entrar nas respostas pelas policies admin existentes.
- Anonimato preservado: RPC retorna apenas contagens agregadas.

## Arquivos
- **Nova migration**: RPCs + policy updates.
- **Editar**: `src/hooks/useClimate.ts`, `src/pages/Clima.tsx`.

## Próximas etapas
- Etapa 10: smoke test E2E cross-módulo.
