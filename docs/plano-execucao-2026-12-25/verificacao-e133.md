# Verificação E133 — mock de login dos testes respeita o papel declarado

Data: 2027-01-01 · Base: main ed2ea54f. Branch: `copilot/fix-mock-login-papel-260101-1230` (mergeada via PR #176, squash `ed2ea54f`).

## Resumo

`src/test/mocks/auth.tsx` declarava `roles: ["colaborador"]` mas devolvia `hasRole` sempre `true`. O mock agora deriva `hasRole` da lista de papéis (padrão `colaborador`) e exporta `setMockRoles` / `resetMockRoles`; `ProtectedRoute` continua trocado (rota real é coberta na E134). Nenhum código de produção foi alterado.

## Verificação

| Comando | Saída |
|---|---|
| `grep -rn "hasRole: () => true" src/test/mocks/auth.tsx` | sem ocorrência (exit 1) |
| `npx vitest run` (worktree) | `Test Files 162 passed \| 1 skipped (163)` |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx eslint` (5 arquivos) | exit 0 |
| `git diff --name-only origin/main` | só `src/test/mocks/auth.tsx` + 4 arquivos de teste |
| CI da PR #176 | `a11y`, `build`, `Route + smoke regressions` (Node 22/24), `Sem divida nova de lint ou de tipo` — todos `pass` |

## Checklist da etapa

- [x] `hasRole` deriva da lista `roles` (padrão colaborador) e há função exportada para o teste trocar o papel
- [x] suíte completa passa; os 4 testes que passaram a declarar papel `admin`: `analyze-hot-tables-card.test.tsx`, `db-storage-card.test.tsx`, `job-history-view.test.tsx`, `slow-queries-card.test.tsx`
- [x] ProtectedRoute mantido como estava
- [x] só `src/test/mocks/auth.tsx` e arquivos de teste tocados
- [x] CI verde e PR mergeada (#176)
- [x] inventário atualizado TS-001 resolvido (E133)
