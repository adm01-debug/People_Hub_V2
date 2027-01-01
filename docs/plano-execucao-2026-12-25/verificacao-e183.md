# Verificacao E183 - Estado real do roteiro de Engajamento (D26)

Data: 2027-01-01 (UTC) - squash na main: `39f14298` (mergeada em 2027-01-01) - Base: main `7055331e`. Branch: `copilot/docs-roteiro-engajamento-estado-270101-0147` (mergeada via PR #191).

## Resumo

O roteiro de Engajamento vivia so no `.lovable/plan.md`, escrito pelo Lovable e desatualizado (descreve como
futuro o que ja entrou nas PRs #41 a #62 e #71). Pela decisao D26 (opcao A, aplicada por padrao em 2027-01-01
por ausencia de resposta do dono, conforme o texto da propria decisao), o estado real passa a ficar registrado
no repositorio **sem tocar no plano do Lovable**:

- `docs/estado/roteiro-engajamento-estado.md` (novo, 174 linhas): 8 secoes `## Etapa A` a `## Etapa H`, cada
  uma com status (feito/parcial), PRs e prova por arquivo lido, e o que falta com a decisao que destrava.
  Etapas A, B, E e F = feito; C, D, G e H = parcial (pendencias C-01, D-01, G-01/E083, H-01/E156).
- O documento registra que `.lovable/plan.md` permanece so como historico e nao foi editado a mao.
- Limite de 150 linhas por componente registrado como **orientacao** (nao regra de bloqueio): 13 de 24 `.tsx`
  de `src/components/clima` passam de 150 linhas, listados no documento.
- Verificacao em producao (E159) pendente porque o Vercel esta pausado: o documento marca tudo como
  "entregue no codigo" e "NAO VERIFICADO" em producao.
- Inventario `matriz_rastreabilidade.md`: EA-096, RM-034, RM-036, CN-007, CN-008, CN-009 -> resolvido (E183).
- CSV `plano_200_etapas.csv` linha E183 -> `concluido,copilot,191,,2027-01-01`.

Nao verificado: publicacao de producao no Vercel (pausado por contencao de gastos) e conferencia das telas de
Clima em producao; a prova das etapas e por codigo lido no repositorio e por PR mergeada na main.

## Verificacao

| Comando | Saida |
|---|---|
| `rg -c "^## Etapa [A-H]" docs/estado/roteiro-engajamento-estado.md` | 8 |
| `rg -c "#[0-9]+" docs/estado/roteiro-engajamento-estado.md` | 14 |
| `git diff --stat origin/main -- .lovable/plan.md` | vazio (0 linhas) |
| `ls docs/plano-execucao-2026-12-25/verificacao-*.md` | listado; modelo seguido de `verificacao-e154.md` |
| Conferencia de nomes de migrations citados no doc contra `supabase/migrations/` | todos existem (11 de 11) |
| `gh pr view <n>` das 18 PRs citadas (#41..#188) | todas MERGED; titulos conferem com o doc |
| `PillarsTab.tsx` / `FactorsHeatmap.tsx` / `usePulseTrend.ts` / `useActionPlans.ts` / `useOpinionChannel.ts` | existem no repo |
| CI da PR | registrada na PR |

## Checklist da etapa

- [x] `rg -c "^## Etapa [A-H]" docs/estado/roteiro-engajamento-estado.md` -> 8
- [x] `git diff --stat origin/main -- .lovable/plan.md` na branch da PR -> vazio
- [x] Cada etapa marcada como feita cita ao menos 1 numero de PR: `rg -c "#[0-9]+"` -> 14 (>= 8)
- [x] CI da PR verde e PR mergeada na main (#191, squash registrado na PR)
- [x] Inventario atualizado: RM-036, CN-007, EA-096, RM-034, CN-008, CN-009 -> resolvido (E183)
- [ ] Em producao (E159): telas de Clima conferidas - NAO VERIFICADO (Vercel pausado por contencao de gastos)

## Evidencia

Documento novo `docs/estado/roteiro-engajamento-estado.md`; resposta da D26 (opcao A); PR #191.
