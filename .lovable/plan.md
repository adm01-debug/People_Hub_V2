

## Auditoria de imports `CartesianGrid`/`PolarGrid` em charts

### Resultado da auditoria

Varri todos os 14 arquivos que importam de `recharts`. **Todos os charts que usam `CartesianGrid` ou `PolarGrid` já importam dos wrappers** em `@/components/charts/recharts-fixes`:

| Arquivo | Grid usado | Import correto? |
|---|---|---|
| `src/components/charts/ENPSTrendChart.tsx` | CartesianGrid | ✅ wrapper |
| `src/components/charts/FeedbackCharts.tsx` | CartesianGrid | ✅ wrapper |
| `src/components/charts/FeedbackTrendChart.tsx` | CartesianGrid | ✅ wrapper |
| `src/components/charts/OKRProgressChart.tsx` | CartesianGrid | ✅ wrapper |
| `src/components/charts/OneOnOneFrequencyChart.tsx` | CartesianGrid | ✅ wrapper |
| `src/components/charts/TeamProgressChart.tsx` | CartesianGrid | ✅ wrapper |
| `src/components/charts/PerformanceRadarChart.tsx` | PolarGrid | ✅ wrapper |
| `src/components/trainings/TrainingsAnalytics.tsx` | CartesianGrid | ✅ wrapper |
| `src/pages/Metas.tsx` | CartesianGrid | ✅ wrapper |
| `src/pages/PDI.tsx` | CartesianGrid | ✅ wrapper |
| `src/pages/Avaliacao.tsx` | CartesianGrid + PolarGrid | ✅ wrapper |
| `src/components/charts/EngagementPieChart.tsx` | nenhum (PieChart) | n/a |
| `src/components/ui/chart.tsx` | nenhum (genérico) | n/a |

### Mudanças necessárias

**Nenhuma.** A migração para os wrappers já foi 100% concluída em iterações anteriores. Nenhum arquivo do projeto importa `CartesianGrid` ou `PolarGrid` diretamente de `recharts`.

### Recomendação opcional (separada deste pedido)

Para impedir regressão futura, posso adicionar uma regra ESLint `no-restricted-imports` proibindo `CartesianGrid`/`PolarGrid` vindos de `recharts` (com mensagem apontando para `@/components/charts/recharts-fixes`). Não faço sem aprovação — peça se quiser que eu planeje essa proteção.

