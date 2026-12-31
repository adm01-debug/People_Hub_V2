# Verificação E149 — tendência do pulso por fator (RM-008)

Data: 2026-12-31 (UTC) · Base: `main` `30ae86b5` (merge da E120, PR #164).

## Resumo

- **Antes:** `src/hooks/usePulseTrend.ts:40-43` chamava `get_pulse_trend` com `_factor_id: null`
  fixo (só média geral). Em `PulseSurveysTab.tsx` o único seletor do cabeçalho era o de série
  (`aria-label="Selecionar série de pulso"`). A função no banco já aceita o fator
  (`get_pulse_trend(_factor_id uuid DEFAULT NULL, _months integer DEFAULT 12)`).
- **Depois:** `usePulseTrend(months = 12, factorId: string | null = null)` repassa `_factor_id: factorId`
  e inclui `factorId` nas dependências do efeito (`src/hooks/usePulseTrend.ts`). Sem fator, o
  comportamento é idêntico ao de antes (`null` → média geral).
- Em `PulseSurveysTab.tsx`: novo estado `selectedFactor` e seletor "Fator" (`aria-label="Selecionar fator"`)
  com a opção "Média geral" e os fatores de `useEngagementTaxonomy()`; o seletor só é renderizado
  quando `factors.length > 0`. Ao trocar o fator, `usePulseTrend` é chamado com o id escolhido.
  O gráfico e a função do banco não foram alterados.
- `usePulseTrend` tem um único chamador no repositório (este componente); nenhum outro foi afetado.

## Evidências

| Verificação | Saída |
|---|---|
| `rg -n "_factor_id: null" src/hooks/usePulseTrend.ts` | 0 ocorrências (exit 1) |
| `npx vitest run src/test/regressions/clima-pulse-tab.test.tsx` | 6 passed (6) — inclui caso novo "trocar de fator consulta a tendência com o fator escolhido" e "oculta o seletor de fator quando não há fatores cadastrados" |
| `npx eslint` nos 3 arquivos tocados | exit 0, sem problemas |
| `npm run typecheck` (`tsc -b --force`) | exit 0 |

## Checklist da etapa

- [x] `rg -n "_factor_id: null" src/hooks/usePulseTrend.ts` → 0 ocorrências
- [x] `npx vitest run src/test/regressions/clima-pulse-tab.test.tsx` → passa, com caso novo de troca de fator
- [ ] Em produção (após a E158): aba de pulso em Clima, escolher um fator → chamada `get_pulse_trend`
      com `_factor_id` preenchido (log de rede) — **NÃO VERIFICADO** (Vercel pausado por contenção de gastos)
- [x] CI da PR #165 verde e PR #165 mergeada na main (squash `b75bc6b254341a001aa91995e875b23b045d82e3`, 2026-12-31T23:19:35Z)
- [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado) — **NÃO VERIFICADO** (Vercel pausado)
- [x] Inventário atualizado: RM-008 → resolvido (E149)

## Observações

- Rollback: reverter este PR.
- Cobertura indireta: a tela não altera o contrato do RPC; o banco (k-anonimato mínimo 3, só admin)
  permanece o mesmo.
