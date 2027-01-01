# Verificacao E083 - Resumo mensal de engajamento ligado na visao geral do Clima (D23)

Data: 2027-01-01 - Base: main `07559288`. Branch: `copilot/feat-resumo-mensal-clima-270101-0300` (mergeada via PR #193, squash `c5da4841edd82103ef358acce956155c270e9806`).

## Resumo

Antes: a edge `engagement-insights` ja aceitava `monthly_summary` (`index.ts:25,284,305`) mas nenhuma tela pedia o resumo: em `src` existia apenas o tipo (`useEngagementInsights.ts:8`). O RH nao tinha como acionar o resumo mensal.

Depois (opcao A da D23 - geracao so no clique, sem agendamento, sem tabela e sem mudar a edge):
- `src/components/clima/MonthlySummaryCard.tsx` (novo, 173 linhas): cartao "Resumo do mes" que chama `generate("monthly_summary", period)` no clique; seletor de periodo (30/60/90 dias ou mes atual) apenas visual; trata carregando (skeleton), erro (`role="alert"`) e amostra insuficiente (`result.payload.nota === "sem_amostra"` -> `EmptyState` "Amostra insuficiente no periodo" citando `INSIGHT_MIN_N`); exibe headline, diagnostico por time e recomendacoes priorizadas, com rodape de aviso de IA.
- `src/components/clima/index.ts`: exporta `MonthlySummaryCard`.
- `src/pages/Clima.tsx`: renderiza `{isAdmin && <MonthlySummaryCard />}` no fim da aba Visao Geral (so administrador, como as abas de IA) - 2 linhas.
- `src/test/regressions/monthly-summary-card.test.tsx` (novo, 6 testes): clique pede `monthly_summary`; `sem_amostra` mostra o aviso; estados de carregando, erro e resultado.
- Inventario `matriz_rastreabilidade.md`: RM-023 e CN-012 -> `resolvido (E083)`; RM-025 -> `parcial (E083)` (producao em E159). CSV `plano_200_etapas.csv` linha E083 -> `concluido,copilot,193,,2027-01-01`.

Sem mudanca na edge function, em SQL ou em migration.

Nao verificado: publicacao de producao no Vercel, captura do cartao em Clima e log de rede 200 em producao. Vercel pausado por contencao de gastos - a conferencia fica para a reativacao (E159).

## Verificacao

| Comando | Saida |
|---|---|
| `npx vitest run src/test/regressions/monthly-summary-card.test.tsx` | 6 testes passando (1 arquivo) |
| `npx vitest run src/test/regressions/clima-pillars-tab.test.tsx src/test/regressions/monthly-summary-card.test.tsx` | 12 testes passando (2 arquivos) |
| `npx eslint src/components/clima/MonthlySummaryCard.tsx src/pages/Clima.tsx src/components/clima/index.ts src/test/regressions/monthly-summary-card.test.tsx` | exit 0 (limpo) |
| `npx tsc --noEmit -p tsconfig.app.json` | 0 erros |
| `node scripts/ci/typecheck-ratchet.mjs` | 0/0 |
| `node scripts/ci/lint-ratchet.mjs` | 30/30 |
| `rg -n 'monthly_summary' src/components src/pages` | 2 ocorrencias (`MonthlySummaryCard.tsx:31` e `:54`) |
| CI da PR #193 | toda verde; `mergeable: MERGEABLE` |
| `gh pr merge 193 --squash --delete-branch` | squash `c5da4841` na main em 2027-01-01T05:38:22Z; branch remota apagada |

## Checklist da etapa

- [x] `npx vitest run src/test/regressions/<novo teste>.test.tsx` -> passa (6/6 em `monthly-summary-card.test.tsx`)
- [x] `rg -n 'monthly_summary' src/components src/pages` -> 2 ocorrencias
- [ ] Em producao, como administrador: Clima, Visao Geral, gerar o resumo -> resumo exibido ou aviso de amostra insuficiente (evidencia: captura e log de rede 200) - NAO VERIFICADO (Vercel pausado por contencao de gastos)
- [x] CI da PR verde e PR mergeada na main (#193, squash `c5da4841`)
- [ ] Publicacao de producao no Vercel pronta no commit do merge - NAO VERIFICADO (Vercel pausado por contencao de gastos)
- [x] Inventario atualizado: RM-023 e CN-012 -> resolvido (E083); RM-025 -> parcial (E083), producao em E159

## Evidencia

PR #193 (`https://github.com/adm01-debug/People_Hub_V2/pull/193`), squash `c5da4841edd82103ef358acce956155c270e9806` na main. Diff: `src/components/clima/MonthlySummaryCard.tsx` (novo), `src/components/clima/index.ts`, `src/pages/Clima.tsx`, `src/test/regressions/monthly-summary-card.test.tsx` (novo). Validacao local: vitest 6/6 (e 12/12 com `clima-pillars-tab`), eslint exit 0, tsc 0 erros, ratchets 0/0 e 30/30, `rg monthly_summary` 2 ocorrencias. Worktree `e083` e branch local removidos apos o merge.
