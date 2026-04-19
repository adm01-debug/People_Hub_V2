
Warning vem de Recharts internamente passar refs para `CartesianGrid`/`PolarGrid`/`PolarRadiusAxis` (function components sem forwardRef). Solução: criar wrappers locais com `React.forwardRef` e substituir os usos nos chart components.

## Abordagem

Criar 1 arquivo utilitário com wrappers forwardRef:

**`src/components/charts/recharts-fixes.tsx`** (~30 linhas)
```tsx
import { forwardRef } from "react";
import {
  CartesianGrid as RCartesianGrid,
  PolarGrid as RPolarGrid,
  PolarRadiusAxis as RPolarRadiusAxis,
  PolarAngleAxis as RPolarAngleAxis,
} from "recharts";

export const CartesianGrid = forwardRef<any, any>((props, _ref) => <RCartesianGrid {...props} />);
CartesianGrid.displayName = "CartesianGrid";

export const PolarGrid = forwardRef<any, any>((props, _ref) => <RPolarGrid {...props} />);
PolarGrid.displayName = "PolarGrid";

export const PolarRadiusAxis = forwardRef<any, any>((props, _ref) => <RPolarRadiusAxis {...props} />);
PolarRadiusAxis.displayName = "PolarRadiusAxis";

export const PolarAngleAxis = forwardRef<any, any>((props, _ref) => <RPolarAngleAxis {...props} />);
PolarAngleAxis.displayName = "PolarAngleAxis";
```
Refs são "engolidas" (wrappers ignoram — esses subcomponentes do Recharts não usam refs internamente, só silencia warning).

## Arquivos a editar (substituir imports de `recharts` para esses 4 símbolos)

1. `src/components/charts/OneOnOneFrequencyChart.tsx` — `CartesianGrid`
2. `src/components/charts/TeamProgressChart.tsx` — `CartesianGrid`
3. `src/components/charts/PerformanceRadarChart.tsx` — `PolarGrid`, `PolarAngleAxis`, `PolarRadiusAxis`
4. `src/components/charts/ENPSTrendChart.tsx` — `CartesianGrid`
5. `src/components/charts/OKRProgressChart.tsx` — `CartesianGrid`
6. `src/components/charts/FeedbackTrendChart.tsx` — `CartesianGrid`
7. `src/components/charts/FeedbackCharts.tsx` — `CartesianGrid` (2 usos)

Demais imports (`Bar`, `XAxis`, `YAxis`, etc.) continuam vindo de `recharts` normalmente.

## Validação
- TS build limpo.
- Console limpo: warning "Function components cannot be given refs" não aparece mais ao renderizar Dashboard, /clima, /metas, /feedback.
- Visual idêntico (wrappers só repassam props).
