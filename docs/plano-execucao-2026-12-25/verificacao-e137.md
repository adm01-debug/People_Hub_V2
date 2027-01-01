# Verificacao E137 - rotas splat derivadas do App no teste de rotas relativas

Data: 2027-01-01 - Base: main e303c28d. Branch: `copilot/test-rotas-splat-260101-1230` (mergeada via PR #178, squash `c728cf2f`).

## Resumo

`src/test/regressions/routes-splat-relative.test.tsx` mantinha uma lista fixa de rotas `/*` no comentario, que podia divergir de `src/App.tsx`. O teste agora le `src/App.tsx`, extrai todas as rotas declaradas com `/*` e monta um bloco `describe.each` por rota encontrada (7 hoje: one-on-one, avaliacao, metas, feedback, clima, treinamentos, configuracoes). Rotas do App nao foram alteradas.

## Verificacao

| Comando | Saida |
|---|---|
| `rg -c '"pdi"' src/test/regressions/routes-splat-relative.test.tsx` | sem ocorrencia (exit 1) - a rota sem `/*` nao entra na lista |
| `npx vitest run src/test/regressions/routes-splat-relative.test.tsx` | `Test Files 1 passed (1)`, `Tests 29 passed (29)` |
| `npx vitest run` (worktree) | 29 passed no arquivo, suite completa verde na CI |
| `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| `npx eslint` (arquivo do teste) | exit 0 |
| `git diff --name-only origin/main` | so `src/test/regressions/routes-splat-relative.test.tsx` |
| CI da PR #178 | `a11y`, `build`, `Route + smoke regressions` (Node 22/24), `Sem divida nova de lint ou de tipo` - todos `pass` |

## Checklist da etapa

- [x] lista de rotas `/*` derivada do proprio `src/App.tsx`, sem lista fixa no comentario
- [x] `describe.each` gera um bloco por rota `/*` (7 rotas; `/pdi` nao tem `/*`)
- [x] rotas do App nao alteradas
- [x] vitest passa; CI verde e PR mergeada (#178)
- [x] inventario atualizado TS-034 resolvido (E137)
