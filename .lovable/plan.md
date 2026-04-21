

## Helper `announceSuccess` — reduzir duplicação do padrão `setTimeout 120ms + assertive`

Extrair o padrão `setTimeout(() => announce(msg, "assertive"), 120)` repetido em ~14 lugares para um helper único no contexto do `LiveAnnouncer`, espelhando o que já foi feito com `announceError`.

### Mudanças

**1. `src/components/a11y/live-announcer-context.ts`**
- Adicionar `AnnounceSuccessFn = (message: string) => void`.
- Estender o contexto com `announceSuccess: AnnounceSuccessFn`.

**2. `src/components/a11y/LiveAnnouncer.tsx`**
- Implementar `announceSuccess` com `useCallback`: `setTimeout(() => announce(message, "assertive"), 120)`.
- Incluir no `value` do provider (ao lado de `announce` e `announceError`).

**3. `src/hooks/useAnnounce.ts`**
- Adicionar `useAnnounceSuccess()` retornando `ctx?.announceSuccess ?? noopSuccess`.
- Manter `useAnnounce` e `useAnnounceError` inalterados (retrocompatível).

**4. Refatorar consumidores** — substituir `setTimeout(() => announce(msg, "assertive"), 120)` por `announceSuccess(msg)`:

- `src/hooks/usePDIMutations.ts` — 6 ocorrências (createPlan, updatePlan status×2, deletePlan, createAction, toggleAction, deleteAction)
- `src/hooks/useObjectiveMutations.ts` — 5 ocorrências (createObjective, deleteObjective, createKeyResult, updateKeyResultProgress)
- `src/hooks/useOneOnOneMutations.ts` — 3 ocorrências (createMeeting, completeMeeting, deleteMeeting)
- `src/hooks/useTrainings.ts` — verificar e migrar conclusão de treinamento (delay 120ms apenas; se for 150ms, manter literal)

Em cada hook: importar `useAnnounceSuccess`, declarar `const announceSuccess = useAnnounceSuccess();`, atualizar dependências de `useCallback`. Manter `useAnnounce` apenas se ainda houver uso direto não-coberto pelos helpers; caso contrário, remover do import.

### Critério de delay

`useNotifications.ts` usa **150ms** para INSERT realtime — **não migrar** (o helper cobre só o padrão dominante de 120ms pós-mutação). Manter literal.

### Testes

- Suítes existentes (`mutations-announce.test.tsx`, `notifications-announce.test.tsx`, `live-announcer.test.tsx`) testam invariante de comportamento, não implementação — devem permanecer verdes sem mudança.
- Adicionar 1 caso em `src/test/a11y/live-announcer.test.tsx`: `useAnnounceSuccess()("ok")` resulta em `role="alert"` contendo `"ok"` após o delay; e que fora do provider é noop.

### Critérios de sucesso

- Todas as suítes existentes verdes sem alteração.
- Novo caso de teste para `useAnnounceSuccess` verde.
- Eliminação de todos os `setTimeout(..., 120)` literais nos hooks de mutação migrados.
- Zero mudança de comportamento observável.

### Fora de escopo

- `useNotifications.ts` (delay 150ms, mantém literal).
- Mudar valor do delay.
- Toasts Sonner / UI de produção.

