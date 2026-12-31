# Verificação E121 — cobertura não conta testes nem fixtures (TS-037)

Data: 2026-12-31 (UTC) · Base: `main` `b75bc6b2` (merge da E149, PR #165).

## Resumo

- **Causa:** `vitest.config.ts:32` excluía da cobertura só `src/test/**`, `src/**/*.test.tsx` e
  `src/integrations/**`. Arquivos `*.test.ts` fora daqueles padrões e tudo em `__tests__`
  (inclusive fixtures) entravam na conta como se fossem código do produto.
- **Mudança:** `vitest.config.ts:32` passa a usar
  `exclude: ["src/test/**/*", "src/**/*.{test,spec}.{ts,tsx}", "src/**/__tests__/**", "src/integrations/**/*"]`.
  O `include` dos testes não foi alterado e não há `thresholds` (isso é a E122).
- **Efeito medido (`npm run test:coverage`):**

| Métrica | Antes | Depois |
|---|---|---|
| Linhas | 46.19% (6343/13732) | **45.85% (6247/13622)** |
| Statements | 43.6% (6854/15717) | 43.24% (6743/15592) |
| Branches | 33.73% (4306/12765) | 33.49% (4259/12716) |
| Functions | 36.82% (1624/4410) | 36.64% (1610/4393) |
| Arquivos no `coverage-summary.json` | 525 (2 contaminados) | **523 (0 contaminados)** |
| Test Files / Tests | 163 passed (163) · 1310 passed \| 3 skipped | 163 passed (163) · 1312 passed \| 3 skipped |

- A queda de 46.19% → 45.85% não é regressão: são os próprios fixtures que deixaram de contar.
  O número de depois é a base real da E122.

## Evidências

| Verificação | Saída |
|---|---|
| `git diff --stat` | `vitest.config.ts | 2 +-` (1 inserção, 1 deleção) |
| `rg -c -F '{test,spec}.{ts,tsx}' vitest.config.ts` | 2 (include dos testes e exclude da cobertura) |
| Filtrar `coverage/coverage-summary.json` por `__tests__|\/fixtures\/|\.test\.|\.spec\.|\/test\/` | 0 de 523 arquivos |
| Antes (`30ae86b5`): contaminados | 2 — `src/lib/ponto/__tests__/fixtures/legacyMonthlyRows.ts` e `legacyPdfRows.ts` (156 + 96 linhas) |
| `npx vitest run --coverage` | exit 0 — 163 test files, 1312 passed \| 3 skipped, 46.04s |
| `npm run lint` | exit 0 — 30 warnings, 0 erros |
| `node scripts/ci/lint-ratchet.mjs` | baseline=30, atual=30, novas=0 — OK |
| `npm run typecheck` | exit 0 |

Os logs completos antes/depois ficam em `~/projetos/_tmp/copilot/e121_antes.log` e `e121_depois.log`.

## Checklist da etapa

- [x] `rg -c "\{test,spec\}\.\{ts,tsx\}" vitest.config.ts` → 2
- [x] `npm run test:coverage` → a tabela de cobertura não lista nenhum arquivo `*.test.ts` nem de `__tests__`
- [x] CI da PR #166 verde e PR #166 mergeada na main (squash `1d186d20a57972390201d239d2309e5b1edfce62`, 2026-12-31T23:27:25Z)
- [x] Inventário atualizado: TS-037 → resolvido (E121)

## Observações

- A especificação fala em "52 arquivos `*.test.ts`". No `coverage-summary.json` deixado pelo
  `vitest run --coverage` só apareceram 2 arquivos contaminados — justamente os 2 fixtures acima.
  Os `*.test.tsx` já eram excluídos pelo padrão antigo; os `*.test.ts` não apareceram como
  entrada do relatório gerado (NÃO VERIFICADO se eram filtrados por outro caminho do vitest).
  A evidência objetiva do ganho é a remoção dos 2 fixtures (113 linhas, 106 cobertas, 128 statements).
- Os 1310 → 1312 testes passados são os 2 casos novos que a E149 (#165) já trouxe para a main.
- Rollback: reverter este PR (restaura a linha antiga de `exclude`).
- Produção: Vercel pausado por contenção de gastos — NÃO VERIFICADO.