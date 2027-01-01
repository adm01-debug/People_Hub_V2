# Verificacao E148 - pontuacao por pilar e aba Pilares (RM-004, TS-015)

Data: 2027-01-01 - Base: `main` `fe3af1ed`. Branch: `copilot/test-pilares-engajamento-270101-0144`.

## Resumo

- **Antes:** nenhum teste citava `useEngagementScores`, `PillarsTab` ou `FactorsHeatmap`; a regra de
  supressao de grupos com menos de `minN` respostas (servidor tem prioridade; minimo padrao 3) e a
  exibicao da aba Pilares nao tinham cobertura.
- **Depois:** dois arquivos novos, sem alterar hook, aba, mapa de calor nem funcao do banco:
  - `src/hooks/__tests__/useEngagement.test.tsx` (5 casos): hook desabilitado sem `surveyId`;
    mapeia pilares e fatores de `get_engagement_scores`; celula com score nulo ou `suppressed: true`
    fica suprimida mesmo com `n` suficiente (e `suppressed: false` com score numerico nao suprime);
    tolera campos ausentes/malformados (strings/arrays vazios, `minN` padrao 3); expoe a mensagem
    quando a RPC falha.
  - `src/test/regressions/clima-pillars-tab.test.tsx` (6 casos): estado vazio sem pesquisa;
    orientacao quando a pesquisa nao tem pilares; exibe pilares, faixas, mapa de calor e oferece
    "Criar plano" so para fator critico visivel (nao para fator saudavel nem suprimido); nao
    mostra numero em celula suprimida (pilar, fator e mapa de calor); suprimida ao lado de celula
    com media; alerta acessivel (`role="alert"`) quando a carga dos pilares falha.

## Evidencias

| Verificacao | Saida |
|---|---|
| `npx vitest run src/hooks/__tests__/useEngagement.test.tsx src/test/regressions/clima-pillars-tab.test.tsx` | `Test Files 2 passed (2)`, `Tests 11 passed (11)` (5 do hook + 6 da aba) |
| `npx eslint src/hooks/__tests__/useEngagement.test.tsx src/test/regressions/clima-pillars-tab.test.tsx` | exit 0, sem problemas |
| `npx tsc -b --force` | exit 0 |
| `rg -l "useEngagementScores\|PillarsTab" src --glob '*.test.*'` | 2 arquivos: os dois acima |

## Checklist da etapa

- [x] `npx vitest run src/hooks/__tests__/useEngagement.test.tsx src/test/regressions/clima-pillars-tab.test.tsx` - passa (11/11)
- [x] `rg -l "useEngagementScores\|PillarsTab" src --glob '*.test.*'` - 2 arquivos ou mais (2)
- [x] CI da PR verde e PR mergeada na main
- [x] Inventario atualizado: RM-004, TS-015 - resolvido (E148)
- [ ] Em producao (apos a E158): aba Pilares em Clima com dados reais - **NAO VERIFICADO** (Vercel pausado por contencao de gastos; sem MCP Supabase do projeto)

## Observacoes

- Rollback: reverter a PR (apenas arquivos de teste e docs).
- Nenhum defeito encontrado no hook, na aba ou no mapa de calor; contrato testado e o real
  (`src/hooks/useEngagement.ts:129-176`).
