# Verificacao E154 - Descricao do risco de engajamento alinhada aos 4 sinais reais (D24)

Data: 2027-01-01 - Base: main `7d41db2d`. Branch: `copilot/docs-e154-risco-270101-0500` (mergeada via PR #188, squash `0aa53819`).

## Resumo

Antes: a aba de risco de engajamento em Clima (`src/components/clima/EngagementRiskTab.tsx`) descrevia o risco como mistura de "tendencia de fatores + turnover + absenteismo" e `.lovable/plan.md:46` tambem citava turnover. A formula da migration `supabase/migrations/20260728170000_*.sql` (`:58-66`) usa apenas 4 sinais: eNPS, queda do eNPS, ausencias e falta de 1:1, com piso de k-anonimato `_min_n`. Desligamentos/turnover nao entram no calculo.

Depois (opcao A da D24, aplicada por default sem resposta do dono, conforme o texto da propria decisao):
- `EngagementRiskTab.tsx` (`~:82-87`): descricao reescrita citando os 4 sinais reais e o aviso "Desligamentos nao entram no calculo".
- `.lovable/plan.md:46`: texto do risco alinhado (sem "turnover").
- `DECISOES.md` D24: registrada a opcao (A) aplicada por default em 2027-01-01.
- Inventario `matriz_rastreabilidade.md` RM-026: `parcial` -> `resolvido (E154) PR #188 (squash 0aa53819)`; CSV `plano_200_etapas.csv` linha E154 -> `concluido,copilot,188,,2027-01-01`.
- `docs/estado/09-testes.md`: linha de atualizacao E154.

Sem mudanca de logica, SQL ou testes novos: a formula e os testes existentes nao foram alterados; a migration nao foi editada.

Nao verificado: publicacao de producao no Vercel, captura da aba em Clima e conferencia visual em producao. Vercel pausado por contencao de gastos - a conferencia fica para a reativacao. Tambem nao verificado: o cabecalho da migration `20260728170000_*.sql:4-5` ainda menciona "tendencia de fatores + turnover + absenteismo" (comentario antigo, fora do escopo da E154; anotado para etapa posterior).

## Verificacao

| Comando | Saida |
|---|---|
| `rg -n -i "desligamento" src/components/clima/EngagementRiskTab.tsx` | 1 ocorrencia (aviso de que nao entra no calculo) |
| `rg -n -i "turnover" .lovable/plan.md` | 0 ocorrencias |
| `npx eslint src/components/clima/EngagementRiskTab.tsx` | exit 0 (limpo) |
| `npx tsc --noEmit -p tsconfig.app.json` | 0 erros |
| `npx vitest run src/test/regressions` | 107 arquivos / 585 testes passando |
| CI da PR #188 | 6 checks, todos SUCCESS/SKIPPED/NEUTRAL; `mergeable: MERGEABLE` |
| `gh pr merge 188 --squash --delete-branch` | squash `0aa53819` na main; branch remota apagada |

## Checklist da etapa

- [x] `rg -n -i "desligamento" src/components/clima/EngagementRiskTab.tsx` -> 1 ocorrencia (aviso de que nao entra no calculo)
- [x] `rg -n -i "turnover" .lovable/plan.md` -> 0 ocorrencias
- [ ] Em producao: aba de risco de engajamento em Clima -> descricao cita eNPS, queda do eNPS, ausencias e 1:1 - NAO VERIFICADO (Vercel pausado por contencao de gastos)
- [x] CI da PR verde e PR mergeada na main (#188, squash `0aa53819`)
- [ ] Publicacao de producao no Vercel pronta no commit do merge - NAO VERIFICADO (Vercel pausado por contencao de gastos)
- [x] Inventario atualizado: RM-026 -> resolvido (E154)

## Evidencia

PR #188 (`https://github.com/adm01-debug/People_Hub_V2/pull/188`), squash `0aa5381997dd84271de65bf0faa964213addff2f` na main. Diff: `src/components/clima/EngagementRiskTab.tsx`, `.lovable/plan.md`. Validacao local: eslint exit 0, tsc 0 erros, `npx vitest run src/test/regressions` 107 files/585 tests passando, `rg -i turnover .lovable/plan.md` 0 ocorrencias.
