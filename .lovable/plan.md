

## Silenciar o warning `Function components cannot be given refs` apontando para `App`

### Causa provável

O projeto já tem um arquivo de correção para Recharts (`src/components/charts/recharts-fixes.tsx`) justamente para os componentes que costumam disparar esse warning (`CartesianGrid`, `PolarGrid`, `PolarAngleAxis`, `PolarRadiusAxis`).

Mas ainda existem telas que **continuam importando esses subcomponentes diretamente de `recharts`**, sem usar os wrappers já criados. Isso explica por que o warning aparece no app inteiro e acaba apontando para `App`, mesmo que a origem real esteja mais abaixo na árvore.

### Arquivos que precisam ser ajustados

Trocar importação direta de `recharts` pelos wrappers em:

- `src/pages/Avaliacao.tsx`
- `src/pages/Metas.tsx`
- `src/pages/PDI.tsx`
- `src/components/trainings/TrainingsAnalytics.tsx`
- `src/components/charts/PerformanceRadarChart.tsx`

### Implementação

1. Manter `BarChart`, `Pie`, `Tooltip`, `ResponsiveContainer`, etc. importados normalmente de `recharts`.
2. Remover apenas estes imports diretos quando aparecerem:
   - `CartesianGrid`
   - `PolarGrid`
   - `PolarAngleAxis`
   - `PolarRadiusAxis`
3. Reimportá-los de:
   - `@/components/charts/recharts-fixes` ou `./recharts-fixes`, conforme o arquivo
4. Não mexer em `LiveAnnouncer`, `Toaster`, `Sonner`, `ProtectedRoute` ou `App` — a hipótese anterior não é a mais forte para este warning específico.

### Exemplo do padrão

Em vez de:
```tsx
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
```

Ficar:
```tsx
import { RadarChart } from "recharts";
import { PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "@/components/charts/recharts-fixes";
```

E em arquivos de chart internos:
```tsx
import { PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "./recharts-fixes";
```

### Cobertura adicional

Depois disso, fazer uma varredura rápida por todo `src/` para garantir que **nenhum** `CartesianGrid`/`PolarGrid`/`PolarAngleAxis`/`PolarRadiusAxis` continue vindo direto de `recharts`.

### Validação

- Abrir as rotas que renderizam gráficos:
  - `/avaliacao`
  - `/metas`
  - `/pdi`
  - `/treinamentos`
  - `/dashboard`
- Confirmar que o browser não mostra mais o warning de ref.
- Reexecutar o smoke test existente `src/test/regressions/routes-smoke.test.tsx`, que já captura `console.error` crítico durante o render das rotas principais.
- Se restar algum warning, o próximo alvo secundário será revisar apenas componentes usados com `asChild` em Radix, mas isso deve ser desnecessário após alinhar todos os imports de Recharts.

### Resultado esperado

- Warning silenciado no browser.
- Nenhuma alteração visual ou funcional nos gráficos.
- Sem risco de regressão no `LiveAnnouncer` nem novo erro de runtime.

### Notas técnicas

- `react-router-dom` `NavLink` já é `forwardRef`, então o `AppSidebar` não é o suspeito principal.
- `NotificationsBell` também já usa `forwardRef` no trigger.
- O problema está mais coerente com os subcomponentes de gráfico que já motivaram a criação de `recharts-fixes.tsx`, mas ainda não foram adotados de forma consistente em todo o projeto.

