
Refator puramente estrutural — sem mudança de comportamento. Clima.tsx (251 linhas) → ~120 linhas, com 3 componentes filhos focados.

## Extrações

### 1. `src/components/clima/ClimaMetricCard.tsx` (~25 linhas)
Move o `MetricCard` interno (hoje no rodapé do arquivo). Props: `label`, `value`, `icon`, `suffix`. Zero lógica.

### 2. `src/components/clima/SurveysTab.tsx` (~70 linhas)
Encapsula a TabsContent "surveys": filtro de status (chips), loading, empty state, lista de `SurveyCard`.

Props:
```ts
{
  loading: boolean;
  isAdmin: boolean;
  surveys: Survey[];
  totalProfiles: number;
  hasAnswered: (id: string) => boolean;
  onRespond: (s: Survey) => void;
  onEditQuestions: (s: Survey) => void;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
}
```
Estado local: `statusFilter` (movido de Clima.tsx — só essa aba consome).

### 3. `src/components/clima/DimensionsTab.tsx` (~40 linhas)
Encapsula a TabsContent "dimensions": Card com barras de satisfação por pesquisa. Recebe `surveys` + `metricsBySurvey` e calcula `dimensions` internamente (lógica hoje no topo de Clima.tsx).

Props:
```ts
{
  surveys: Survey[];
  metricsBySurvey: Record<string, { satisfaction: number | null }>;
}
```

### 4. `src/components/clima/index.ts`
Adicionar 3 exports.

### 5. `src/pages/Clima.tsx`
- Remove: `MetricCard` local, cálculo de `dimensions`, cálculo de `filteredSurveys`, estado `statusFilter`.
- JSX das duas tabs vira `<SurveysTab ... />` e `<DimensionsTab ... />`.
- Mantém: header, KPIs (usando `ClimaMetricCard`), tab Overview (charts), tab Comments, dialogs.

## Resultado esperado
- Clima.tsx ~120 linhas, foco em orquestração de hooks + dialogs
- 3 componentes coesos e testáveis isoladamente
- Zero mudança de comportamento (mesmas props chegando aos mesmos lugares)

## Validação
- TS build limpo
- Smoke /clima: filtros, contagem, barras de dimensão idênticas
