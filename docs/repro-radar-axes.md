# Repro — Recharts Radar invariant (`angleAxisId` / `radiusAxisId`)

## Histórico do bug

O Recharts identifica `PolarAngleAxis` / `PolarRadiusAxis` por **identidade de tipo** (referência exata da função componente). Quando esses eixos são re-exportados com wrapping (ex.: `forwardRef`, HOC, `memo`), o `Radar` filho não consegue casar com o eixo correspondente e o Recharts dispara:

```
Invariant failed: Specifying a(n) angleAxisId requires a corresponding angleAxisId on the targeted graphical component Radar
```

O Radar do Dashboard (`src/pages/Dashboard.tsx` → seção "Competências") e o de `src/pages/Avaliacao.tsx` são os call sites afetados.

## Repro manual (forçar localmente)

> ⚠️ Estes passos quebram a UI de propósito. Reverta antes de commitar.

1. Abrir `src/components/charts/recharts-fixes.tsx`.
2. Adicionar um wrapper falso para `PolarAngleAxis`:
   ```tsx
   import { PolarAngleAxis as RawAngle } from "recharts";
   export const PolarAngleAxis = forwardRef((props: any, _ref) => <RawAngle {...props} />);
   ```
3. Em `PerformanceRadarChart.tsx`, trocar o import direto de `recharts` por esse wrapper.
4. `npm run dev` e abrir:
   - **Rota `/`** (Dashboard) → card "Competências" no grid de baixo.
   - **Rota `/avaliacao`** → gráfico radar inline.
5. **Sintoma esperado:**
   - Console mostra `Invariant failed: ... angleAxisId ...`.
   - O warn dev-only `[PerformanceRadarChart] Radar montado sem eixos esperados` aparece com `hasAngleAxis: false`.
   - `console.trace` aponta para `Dashboard.tsx` / `Avaliacao.tsx`.
6. **Reverter** os passos 1–3 antes de qualquer commit.

## Como confirmar a correção

Quatro guards precisam estar verdes simultaneamente:

| Guard | Onde | O que verifica |
|---|---|---|
| 1. ESLint | `eslint.config.js` (regras `no-restricted-syntax` para `forwardRef` em axes + `no-restricted-imports` em `recharts`) | Bloqueia wrappers de `PolarAngleAxis`/`PolarRadiusAxis` em qualquer arquivo. |
| 2. Eixos não-wrapped | `src/components/charts/recharts-fixes.tsx` | Só wrappa `CartesianGrid`/`PolarGrid`. Nunca eixos. |
| 3. Diagnóstico runtime (dev-only) | `src/components/charts/PerformanceRadarChart.tsx` | `useEffect` inspeciona `.recharts-polar-angle-axis` / `.recharts-polar-radius-axis` no DOM e emite `console.warn` + `console.trace` se faltar. |
| 4. Testes de regressão | `src/test/regressions/radar-axes.test.tsx` (standalone + Avaliacao) e `src/test/regressions/dashboard-radar-axes.test.tsx` (Dashboard) | Falham se `console.error/warn` mencionar `angleAxisId`, `radiusAxisId` ou `Invariant failed` durante render. |

Rodar:
```bash
npm run lint
npm test -- radar-axes dashboard-radar-axes
```

Se todos os 4 guards estão verdes e o repro manual acima reproduz o bug, a correção está validada (porque o repro força a quebra deliberadamente; em estado limpo, nenhum sintoma deve aparecer).

## Sinais visuais esperados em estado saudável

- Dashboard `/` → card "Competências":
  - Se `competencies.length >= 3`: radar polar normal.
  - Se `competencies.length < 3`: `EmptyState` com "Sem dados suficientes".
- Avaliacao `/avaliacao` → radar inline na aba de competências.

Nenhum invariant no console em nenhum dos casos.
