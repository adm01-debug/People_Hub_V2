

## Erro do Radar — não há regressão a corrigir

Investiguei o código e o estado runtime e o erro **não está ocorrendo atualmente**.

### Evidências

| Verificação | Resultado |
|---|---|
| `src/components/charts/PerformanceRadarChart.tsx` | `PolarAngleAxis`/`PolarRadiusAxis` importados direto de `recharts`. Apenas `PolarGrid` é wrappado. |
| `src/pages/Avaliacao.tsx` (radar de competências) | Mesmo padrão correto. |
| `src/components/charts/recharts-fixes.tsx` | Comentário JSDoc documenta exatamente esse erro como **já mitigado** — explica por que axes não podem ser wrappados. |
| `code--read_console_logs` filtrando "angleAxisId" | Sem ocorrências. |
| `code--read_runtime_errors` filtrando "Radar" | Sem ocorrências. |
| Versão Recharts | `^2.15.4` (compatível com o padrão atual). |

### Causa do erro (histórica)

O invariant é disparado quando `<Radar>` não consegue achar `<PolarAngleAxis>`/`<PolarRadiusAxis>` por identidade de tipo. Isso aconteceria se algum desses axes fosse envolto em `forwardRef` (mudando `child.type`). O arquivo `recharts-fixes.tsx` proíbe explicitamente essa prática e exporta apenas `CartesianGrid` e `PolarGrid` (que são seguros para wrap).

### Plano

**Nenhuma alteração de código necessária.** A blindagem já está em vigor. Para evitar reintrodução acidental:

1. **Lint guard** — adicionar regra `no-restricted-imports` em `eslint.config.js` que bloqueia exportar `PolarAngleAxis`, `PolarRadiusAxis`, `XAxis`, `YAxis` a partir de `@/components/charts/recharts-fixes`.
2. **Teste de regressão** — criar `src/test/regressions/radar-axes.test.tsx` que monta `PerformanceRadarChart` e o radar de `Avaliacao.tsx`, falhando se qualquer console.error contiver "angleAxisId" ou "radiusAxisId".

### Se você está vendo o erro agora

Compartilhe:
- Print do console do navegador, **ou**
- Rota/ação que dispara o erro (Dashboard? Avaliação → aba Analytics? outro lugar?), **ou**
- Mensagem completa do stack trace.

Sem repro confirmado, o reforço descrito acima (lint + teste) é o máximo defensivo a fazer agora.

### Não escopo

- Sem mexer em `PerformanceRadarChart.tsx` ou no radar de `Avaliacao.tsx` — código correto.
- Sem mudar versão do Recharts.
- Sem alterar `recharts-fixes.tsx` (a doutrina já está correta).

