

## Announce assertivo em PDI — completar lacunas (`createAction` e `deleteAction`)

`usePDIMutations.ts` já tem o padrão `setTimeout(() => announce(msg, "assertive"), 120)` em `createPlan`, `updatePlan` (status), `deletePlan` e `toggleAction`. Faltam **dois callbacks** sem anúncio em sucesso/erro: `createAction` e `deleteAction`.

### Mudanças (apenas `src/hooks/usePDIMutations.ts`)

**1. `createAction`** (linhas 80-95)
- Sucesso: `setTimeout(() => announce("Ação adicionada ao plano PDI", "assertive"), 120);`
- Erro: `announce("Erro ao adicionar ação", "assertive");` (imediato, junto do toast).

**2. `deleteAction`** (linhas 110-117)
- Sucesso: `setTimeout(() => announce("Ação excluída", "assertive"), 120);`
- Erro: `announce("Erro ao excluir ação", "assertive");` (imediato).
- Adicionar `announce` no array de dependências do `useCallback`.

### Cobertura de teste

Estender `src/test/regressions/mutations-announce.test.tsx` com dois casos:
- `usePDIMutations.createAction({ plan_id: "p1", title: "Estudar testes" })` → `role="alert"` contém `"Ação adicionada ao plano PDI"`.
- `usePDIMutations.deleteAction("a1")` → `role="alert"` contém `"Ação excluída"`.

Reaproveita o mock Supabase chainable já existente no arquivo (retorna `{ error: null }` em insert/delete).

### Critérios de sucesso

- Suíte `mutations-announce.test.tsx` passa com 5 casos (3 atuais + 2 novos).
- Sem regressão nas demais suítes.
- Nenhuma alteração em UI/produção além do hook.

### Fora de escopo

- `createPlan`, `updatePlan`, `deletePlan`, `toggleAction` (já cobertos).
- Toasts Sonner.
- Cenários de erro nos novos testes (somente happy path, consistente com os existentes).

