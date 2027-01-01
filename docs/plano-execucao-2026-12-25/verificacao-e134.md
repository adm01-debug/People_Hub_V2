# Verificacao E134 - protecao de rota real por papel contra a tabela de rotas do App

Data: 2026-12-31 - Base: main 356588be. Branch: `copilot/test-protecao-rotas-papeis-270101-0220` (mergeada via PR #182, squash `356588be`).

## Resumo

`routes-smoke.test.tsx` usava `makeProtectedRoute` (copia local) em vez do componente real, e nao havia teste do `hasRole` nem do bloqueio por papel das rotas com role declaradas em `src/App.tsx`. O teste novo `protected-route-roles.test.tsx` monta o `ProtectedRoute` real (mocka somente `@/hooks/useAuth` via `vi.hoisted`), le `src/App.tsx` por regex `/<Route\s+path="([^"]+)"\s+element=\{<Protected\b([^>]*)>/g` (:203) e valida as 5 rotas com role e as 3 `/admin/*`. `routes-smoke.test.tsx` passou a usar o `ProtectedRoute` real e `useAuth.test.tsx` ganhou caso do `hasRole`.

Mudancas: `src/components/auth/ProtectedRoute.tsx:8` (`export interface ProtectedRouteProps`); `src/test/regressions/protected-route-roles.test.tsx` (novo, 16 casos); `src/test/regressions/routes-smoke.test.tsx` (migrado); `src/hooks/__tests__/useAuth.test.tsx` (caso `hasRole`).

## Verificacao

| Comando | Saida |
|---|---|
| `npx vitest run src/test/regressions/protected-route-roles.test.tsx` | `Test Files 1 passed (1)`, `Tests 16 passed (16)` |
| `npx vitest run src/test/regressions/routes-smoke.test.tsx` | `Test Files 1 passed (1)`, `Tests 75 passed (75)` |
| `npx vitest run src/hooks/__tests__/useAuth.test.tsx` | `Test Files 1 passed (1)`, `Tests 6 passed (6)` |
| `rg -n "makeProtectedRoute" src/test/regressions/routes-smoke.test.tsx` | 0 ocorrencias |
| Mutacao local: `if (false && ...)` em `ProtectedRoute.tsx:70` | `Tests  6 failed | 10 passed (16)` (restaurada em seguida) |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx eslint` (arquivos tocados) | exit 0 |
| CI da PR #182 | verde - todos os jobs `pass` |

## Checklist da etapa

- [x] teste novo passa com 1 caso por rota com role em `src/App.tsx` (5 rotas) e 3 `/admin/*`
- [x] `makeProtectedRoute` removido de `routes-smoke.test.tsx` (0 ocorrencias)
- [x] mutacao local `false` na condicao de papel faz o teste novo falhar (6 falhas)
- [x] CI da PR verde e PR mergeada na main (#182, squash `356588be`)
- [x] inventario atualizado: TS-002, EA-028, AG-028 -> resolvido (E134)
- [ ] Producao/Vercel: NAO VERIFICADO - Vercel pausado por contencao de gastos

## Evidencia

Saida do teste novo (`Tests 16 passed (16)`), `routes-smoke` (`Tests 75 passed (75)`), `useAuth` (`Tests 6 passed (6)`) e da mutacao (`Tests  6 failed | 10 passed (16)`).
