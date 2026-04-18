
User quer prevenir o bug que causou o problema do PDI (e provavelmente do Feedback): canais realtime com nome `Math.random()` causam re-subscriptions e perda de eventos quando o mesmo hook é instanciado várias vezes na árvore.

## Diagnóstico
Hooks com `Math.random()` no nome do canal (gera novo nome a cada render do `useEffect` se as deps mudam, e cria N canais quando hook é usado em N componentes):
- `useFeedbacks` — `feedbacks-rt-${Math.random()}` ❌
- `useOneOnOnes` — `oneonone-rt-${Math.random()}` ❌

Hooks já estáveis (nome determinístico baseado em `user.id`):
- `usePDIList` — `pdi-list-rt-${user.id}` ✅
- `useEvaluationsList` — `evaluations-list-rt-${user.id}` ✅
- `useObjectives` — verificar
- `useClimate`, `useTrainings`, `useNotifications`, `useDashboard` — verificar

## Padrão a aplicar

1. **Nome de canal determinístico**: `${feature}-rt-${user.id}` (ou `${feature}-rt-global` se não depende de user)
2. **Guard anti-double-subscribe** (StrictMode-safe): cleanup retorna `removeChannel`
3. **Hook chamado em vários componentes**: refatorar para padrão `useXList` (state + realtime, 1 instância) + `useXMutations` (sem state, sem subscription) — igual fizemos no PDI

## Escopo

### A. Substituir `Math.random()` por nomes estáveis
- `useFeedbacks`: canal `feedbacks-rt-${user.id}-${filter}`
- `useOneOnOnes`: canal `oneonone-rt-${user.id}`

### B. Auditar os demais hooks realtime e corrigir se necessário
- `useObjectives`, `useClimate`, `useTrainings`, `useNotifications`, `useDashboard`
- Se algum usar `Math.random()` ou for chamado em filhos: aplicar mesmo padrão

### C. Refatorar `useFeedbacks` no padrão list/mutations
`Feedback.tsx` chama `useFeedbacks` 4x (uma na página + uma por aba via `FeedList`). Cada uma cria subscription separada — exatamente o bug do PDI. Solução:
- `useFeedbacksList(filter)` — state + 1 subscription estável
- `useFeedbackMutations` — `sendFeedback`, `toggleReaction` (sem state)
- `FeedbackForm` consome `useFeedbackMutations`
- `FeedList` consome `useFeedbacksList(filter)`

### D. Refatorar `useOneOnOnes` no padrão list/mutations
`TopicsList`, `ActionsList`, `MeetingNotesEditor` chamam `useOneOnOnes` só por mutações. Mesmo problema.
- `useOneOnOnesList` — state + 1 subscription
- `useOneOnOneMutations` — todas as funções de escrita

## Arquivos
- editar: `src/hooks/useFeedbacks.ts` (renomear/dividir), `src/hooks/useOneOnOnes.ts` (renomear/dividir)
- criar: `src/hooks/useFeedbacksList.ts`, `src/hooks/useFeedbackMutations.ts`, `src/hooks/useOneOnOnesList.ts`, `src/hooks/useOneOnOneMutations.ts`
- editar consumidores: `src/pages/Feedback.tsx`, `src/components/feedback/FeedbackForm.tsx`, `src/components/feedback/FeedbackCard.tsx`, `src/pages/OneOnOne.tsx`, `src/components/oneonone/*.tsx`
- auditar (corrigir só se tiver problema): `useObjectives`, `useClimate`, `useTrainings`, `useNotifications`, `useDashboard`
- deletar (se existirem após migração): `src/hooks/useFeedbacks.ts`, `src/hooks/useOneOnOnes.ts`

## Validação
- DevTools → Network/WS: apenas 1 canal realtime ativo por feature, mesmo abrindo abas/filhos
- Enviar feedback → KPIs e Analytics atualizam sem reload
- Adicionar tópico/ação numa 1:1 → card atualiza imediatamente

## Próximas etapas
- Etapa 12 (Polish geral) → Etapa 13 (Segurança final)
