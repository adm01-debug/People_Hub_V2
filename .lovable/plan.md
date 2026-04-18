
User wants to split `useEvaluations` so the list and detail concerns don't both ship the realtime subscription + heavy joined query when the form just needs one record.

Current structure:
- `useEvaluations()` returns: cycles, competencies, evaluations list, getEvaluationDetails, saveRatings, refetch
- Subscribes to `evaluations` + `evaluation_ratings` realtime
- `EvaluationForm` calls `useEvaluations()` only to use `competencies`, `getEvaluationDetails`, `saveRatings` — but pays for the full list query + realtime + notification logic

Issue: when form opens, two `useEvaluations` instances mount (page + form) → duplicate list fetch, duplicate realtime channel, duplicate competencies fetch.

Consumers of `useEvaluations` today:
- `src/pages/Avaliacao.tsx` — needs list + cycles + competencies (for stats)
- `src/components/evaluation/EvaluationForm.tsx` — needs competencies + getEvaluationDetails + saveRatings

# Plano — Refatorar useEvaluations em hooks separados

## 1. Novo `useEvaluationsList` (renomeia o atual)
`src/hooks/useEvaluationsList.ts`:
- Mantém: cycles, competencies, evaluations list, loading, refetch
- Mantém: realtime em `evaluations` + `evaluation_ratings`
- Remove: `getEvaluationDetails`, `saveRatings`

## 2. Novo `useEvaluationDetail(evaluationId)`
`src/hooks/useEvaluationDetail.ts`:
- Recebe `evaluationId` como argumento
- Estados: `evaluation`, `ratings`, `competencies` (busca só as competências, não a lista geral), `loading`, `saving`
- Função `save(ratings, generalComment, submit)` — move a lógica de `saveRatings` pra cá; dispara notification ao avaliado
- Sem realtime (form é sessão de edição curta; refresh manual ao abrir basta)
- `refetch()` para recarregar após save

## 3. Atualizar consumidores
- `src/pages/Avaliacao.tsx`: trocar `useEvaluations` → `useEvaluationsList`
- `src/components/evaluation/EvaluationForm.tsx`: trocar `useEvaluations` → `useEvaluationDetail(evaluationId)`; simplifica o `useEffect` inicial (o hook já carrega)

## 4. Remover `useEvaluations.ts` antigo
Após migração, deletar o arquivo. Manter exports de tipos (`Cycle`, `Competency`, `EvaluationRow`, `Rating`) num arquivo `src/hooks/evaluations.types.ts` reutilizado por ambos.

## Arquivos
- criar: `src/hooks/useEvaluationsList.ts`, `src/hooks/useEvaluationDetail.ts`, `src/hooks/evaluations.types.ts`
- editar: `src/pages/Avaliacao.tsx`, `src/components/evaluation/EvaluationForm.tsx`
- deletar: `src/hooks/useEvaluations.ts`

## Validação
- Abrir `/avaliacao`: lista carrega normalmente, 1 só canal realtime
- Abrir um formulário: form carrega competências + dados, sem duplicar lista nem subscription
- Salvar rascunho / enviar avaliação continua funcionando, notificação ao avaliado dispara
- Após enviar, lista da página principal atualiza via realtime (subscription do List dispara)

## Próximas etapas
12 Polish → 13 Segurança final.
