
Looking at the current `src/hooks/useFeedbacks.ts` shown in current-code: it's already split into `useFeedbacksList` (state + realtime) and `useFeedbackMutations` (stateless), plus `useProfilesList`. `FeedbackForm.tsx` already uses `useFeedbackMutations` and `useProfilesList` only. `Feedback.tsx` calls `useFeedbacksList` three times (once per tab via `FeedList` + once at page level for stats/analytics).

Remaining issue: each `useFeedbacksList` call creates its own realtime channel with a random suffix. On `/feedback` that's 4 channels (page-level "all" + 3 tabs). Plus the page-level "all" instance refetches the same 100 rows that the "all" tab also fetches — duplicate work.

Fix: keep the API but share data. Two viable approaches:

A) Single source of truth at page level, derive filtered lists in memory. Removes duplicate fetches and channels entirely.
B) Module-level subscription registry (ref-counted) so multiple `useFeedbacksList` calls share one channel per filter.

A is simpler, fewer moving parts, matches how Dashboard widgets typically work. B preserves the current API but adds complexity. Going with A.

# Plano — Consolidar useFeedbacks em uma única subscription

## Mudanças

### `src/hooks/useFeedbacks.ts`
- Manter `useFeedbacksList(filter)` mas refatorar para:
  - Sempre buscar TODOS os feedbacks do usuário (sem filtro de servidor) — query única.
  - Filtrar `feedbacks` no client conforme `filter` (`all` | `received` | `sent`) via `useMemo`.
  - Canal realtime único por usuário: `feedbacks-rt-${user.id}` (sem sufixo random, sem filter no nome).
  - Usar **module-level subscription registry** com ref-count: primeira chamada cria canal + estado compartilhado; chamadas subsequentes reaproveitam; última a desmontar remove o canal.
  - Estado compartilhado guardado em ref module-scope `{ data, loading, listeners: Set<setState> }`.
- `useFeedbackMutations` e `useProfilesList`: inalterados.

### Consumidores
- `src/pages/Feedback.tsx`: simplificar — chamar `useFeedbacksList("all")` UMA vez no page-level, passar `feedbacks` filtrados como prop para `FeedList` (que vira componente de apresentação puro recebendo `feedbacks`, `loading`, `onReact`).
- `FeedList` deixa de chamar o hook; recebe dados via props.

## Detalhes técnicos
- Registry pattern:
  ```ts
  let cache: { data, loading, channel, listeners: Set<Fn>, refCount: 0 } | null = null
  ```
- `useFeedbacksList` no mount: incrementa refCount, se 0→1 cria canal + faz fetch; subscribe local setState ao listener set. No unmount: decrementa, se →0 remove canal e zera cache.
- Filter aplicado client-side com `useMemo`.
- `toggleReaction` permanece no hook (precisa de `feedbacks` para achar reação existente) — usa cache compartilhado.

## Validação
- `/feedback`: `supabase.getChannels()` mostra exatamente 1 canal `feedbacks-rt-*`.
- Enviar feedback → todas as abas (Feed/Recebidos/Enviados) e KPIs atualizam simultaneamente via realtime.
- Trocar de aba não dispara nova query nem novo canal.
- Sem regressão visual.

## Próximas etapas
- Etapa 13: linter Cloud + RLS audit.
