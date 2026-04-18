
User wants Etapa 4 next (Etapas 1-3 done + seed done). Plan concise.

# Etapa 4 — Conectar Avaliações de Desempenho ao banco

## Hook `useEvaluations` (`src/hooks/useEvaluations.ts`)
- `cycles`: lista ciclos (`evaluation_cycles`) — ativo destacado
- `myEvaluations`: avaliações onde sou `evaluator_id` ou `evaluee_id` (filtrar por ciclo)
- `competencies`: lista global
- `getEvaluation(id)`: busca avaliação + ratings + perfis (evaluator/evaluee)
- Mutations:
  - `saveRatings({ evaluationId, ratings: [{ competency_id, rating, comment }] })` — upsert em `evaluation_ratings`
  - `submitEvaluation(id)` — set status `submitted`, `submitted_at = now()`, calcula `overall_score` (média)
  - `createEvaluation` (admin) — dispara avaliações para um ciclo

## Componente `EvaluationForm.tsx` (atualizar)
- Carrega competências + ratings existentes
- Slider 1–5 por competência com label semântico (Insatisfatório → Excepcional)
- Textarea de comentário por competência (opcional)
- Comentário geral
- Botão "Salvar rascunho" (mantém status `in_progress`) e "Enviar" (status `submitted`)
- Validação: todas competências preenchidas para enviar
- Skeleton enquanto carrega, toast em sucesso/erro

## Página `Avaliacao.tsx` (atualizar)
- **Header**: ciclo ativo (nome, datas, dias restantes)
- **Tabs**:
  - *Pendentes*: avaliações onde sou evaluator com status `pending`/`in_progress` → cards com botão "Avaliar" → abre `EvaluationForm` em dialog/sheet
  - *Recebidas*: avaliações onde sou evaluee com status `submitted` → mostra notas e comentários
  - *Histórico*: ciclos anteriores
- **Stats**: % concluídas, total pendentes, score médio recebido
- **Gráficos** (Recharts, dados reais):
  - Radar de competências do ciclo atual (média recebida)
  - Barra: distribuição de notas por competência

## Realtime
- Subscription em `evaluations` e `evaluation_ratings` para refetch quando status mudar

## Após Etapa 4
Sigo direto: 5 (OKRs) → 6 (PDI) → 7 (1:1) → 8 (Clima) → 9 (Treinamentos) → 10 (Dashboard real) → 11 (Notificações) → 12 (Polish) → 13 (Segurança final). Sem pausas.
