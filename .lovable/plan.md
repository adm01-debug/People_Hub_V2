

## Corrigir warning "Function components cannot be given refs" no Clima

### Causa raiz

`src/components/charts/PerformanceRadarChart.tsx` importa `PolarGrid`, `PolarAngleAxis` e `PolarRadiusAxis` diretamente de `recharts` em vez de usar os wrappers com `forwardRef` de `src/components/charts/recharts-fixes.tsx`. Esses três componentes do Recharts são function components sem suporte a ref, causando o warning quando o React tenta encaminhar refs internamente.

Os wrappers já existem em `recharts-fixes.tsx` — basta trocar os imports.

### Mudança

**`src/components/charts/PerformanceRadarChart.tsx`** — alterar a linha de import:

De:
```ts
import { RadarChart, Radar, ResponsiveContainer, Tooltip, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
```

Para:
```ts
import { RadarChart, Radar, ResponsiveContainer, Tooltip } from "recharts";
import { PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "./recharts-fixes";
```

Nenhum outro arquivo precisa mudar. O JSX permanece idêntico — os wrappers têm a mesma API.

