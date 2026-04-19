
User reports /feedback occasionally going blank after navigation. Need to investigate before proposing fixes.

Let me check the obvious suspects:
1. `useFeedbacks.ts` has a module-level shared cache with refCount + setTimeout(releaseCache, 0) — classic source of stale subscriptions/blank renders during nav.
2. `FeedbackForm` and other consumers might use `useProfilesList` with the new restricted profiles RLS — query could now return empty for users without relationships, potentially throwing.
3. Recent profiles RLS hardening (Etapa 13) may have broken `feedbacks` join (`from:profiles!...`, `to:profiles!...`) — if joined profile is filtered out by RLS, returns null, but the query itself shouldn't fail. However, the SELECT chain might silently drop rows or the query might fail under specific conditions.

Let me look at code first to ground the diagnosis.

Findings from current context:
- `useFeedbacksList` cache logic: `setTimeout(releaseCache, 0)` after unmount. If user navigates away and back fast, between unmount and next mount the cache is destroyed, channel removed, then a new component mounts and recreates cache. Should work but there's a race: inside `releaseCache`, it checks `refCount > 0` and `listeners.size > 0`. On fast nav: A unmounts (refCount 1→0), setTimeout queued. B mounts before timeout fires (refCount 0→1, listener added). Timeout fires → checks refCount (1) → returns early. Good.
  - BUT: if the only consumer is the page itself (single instance), and React StrictMode double-invokes effects, the cleanup runs, then setup re-runs. refCount goes 1→0→1. Timeout fires after re-mount → safe.
  - Real risk: if `cache` is non-null but `cache.channel` was removed. Looking again — `releaseCache` sets `cache = null` after removing channel. So next mount reinitializes. Safe.
  - Hidden issue: `useEffect` returns cleanup that references `cache` via closure but reads the live module variable. After `cache = null`, the cleanup still calls `cache.listeners.delete` guarded by `if (cache && listenerRef.current)`. OK.

- A more likely cause: Initial `useState` reads `cache?.data ?? []` and `cache?.loading ?? true`. If user navigates away then back, the previous `cache` was destroyed, so initial state is `loading: true`. But if `useAuth` has `user` synchronously available, `ensureCache` runs and `fetchAll` starts. Should render skeletons, not white.

- White screen usually = thrown error during render, not loading. Suspects:
  - `feedback.from?.full_name` etc — `?.` guards null. OK.
  - `formatDistanceToNow(new Date(feedback.created_at))` — invalid date would throw. Possible if cache holds stale shape.
  - `FeedbackCharts` — may throw on empty data without guards.
  - `FeedbackForm` calling `useProfilesList` — if profiles list throws or RLS returns 0 rows, form just renders empty select. No throw.

- Likely real bug: After Etapa 13 RLS tightening on `profiles`, the foreign-table joins `from:profiles!feedbacks_from_id_fkey` and `to:profiles!feedbacks_to_id_fkey` may return `null` for counterparts the user can't see. Then on a public feedback between two strangers, `feedback.from` is null and `feedback.to` is null. UI handles that ("Usuário"). No crash.
  - BUT: realtime channel — `supabase.channel(\`feedbacks-rt-${userId}\`).on(...)` after Realtime RLS hardening (only personal channels `notif-rt-<uid>`, `user-rt-<uid>` allowed), the `feedbacks-rt-<userId>` channel may now be REJECTED by realtime RLS. When subscribe fails, postgres_changes events stop arriving. Not a white screen but a data-staleness bug.

- Actual white-screen cause hypothesis: When realtime channel fails to subscribe (CHANNEL_ERROR), the Supabase client may throw inside the callback, or error boundary catches and shows blank if no boundary exists. Looking at App.tsx — no ErrorBoundary. So any thrown error in a child renders blank.

- Additional check: dev-server log for HMR errors, and console logs.

I have enough to plan. Will run quick read-only diagnostics in default mode.

# Plano — Investigar tela branca em /feedback

## Hipótese principal
A Etapa 13 endureceu a Realtime RLS para aceitar somente canais pessoais (`notif-rt-<uid>`, `user-rt-<uid>`). O hook `useFeedbacksList` ainda assina `feedbacks-rt-<userId>`, que provavelmente é **rejeitado pelo realtime** agora. A rejeição não causa branco sozinha, mas combinada com:
- Falta de **ErrorBoundary** no App
- Possíveis throws em consumers (`FeedbackCharts`, `formatDistanceToNow` com data inválida vinda de cache stale)
- Cache module-level com race em fast-nav

…pode produzir tela branca intermitente.

## Diagnóstico (read-only, faço agora se aprovado)
1. `code--exec` com `tail` no dev-server log + grep por "vite", "HMR", "error".
2. `code--read_console_logs` filtrado por error/warning para ver runtime errors recentes.
3. `code--view` em `FeedbackCharts.tsx` e `FeedbackForm.tsx` para checar throws potenciais.
4. `supabase--read_query` confirmando policies de `realtime.messages` (se rejeitam canal `feedbacks-rt-*`).

## Correções planejadas (modo default)

### 1. ErrorBoundary global (defesa em profundidade)
Criar `src/components/ErrorBoundary.tsx` e envolver as Routes em `App.tsx`. Qualquer throw vira UI de erro com botão "Recarregar", nunca tela branca.

### 2. Realtime channel: nome pessoal
Trocar `feedbacks-rt-${userId}` por `user-rt-${userId}` (já liberado pela RLS) e usar o filtro do postgres_changes para a tabela. Se o padrão atual exigir canal por tabela, ajustar a policy de `realtime.messages` para aceitar `feedbacks-rt-*` autenticado, mas o caminho mais seguro é consolidar em um canal pessoal único.

### 3. Robustez do hook `useFeedbacksList`
- Validar `created_at` antes de cachear (descartar/normalizar inválidos).
- Tratar status do `subscribe()` — se `CHANNEL_ERROR`, log warn + retry com backoff, sem throw.
- Garantir que `fetchAll` em erro não deixa `loading: true` indefinido (já trata, ok — mas adicionar `error` no estado para UI mostrar retry).

### 4. Guards em `FeedbackCharts` / `FeedbackCard`
- `FeedbackCharts`: short-circuit se `feedbacks.length === 0`.
- `FeedbackCard`: `safeFormatDistance` que catch e retorna "—" em data inválida.

### 5. (Opcional) Migration: ajustar realtime RLS
Se decidirmos manter canal `feedbacks-rt-*`, criar policy permitindo `topic LIKE 'feedbacks-rt-%'` apenas para autenticados (sem cross-user leak porque o payload já é filtrado por RLS da tabela `feedbacks`). Decidir após confirmar diagnóstico.

## Entregável
- Causa raiz confirmada (com evidência de logs).
- ErrorBoundary global ativo.
- Hook `useFeedbacksList` resiliente (canal pessoal, validação, retry).
- /feedback estável em fast-nav e hot-reload.

## Próximas etapas
- Re-rodar Notificações E2E (Etapa 11) já com ErrorBoundary cobrindo.
- Smoke test cross-módulo (Etapa 10) verificando que outros hooks de realtime (notifications, dashboard) também usam canais permitidos pela nova RLS.
