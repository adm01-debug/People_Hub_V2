
User is asking again about charts. The system already has charts (PerformanceRadarChart, FeedbackTrendChart, TeamProgressChart, EngagementPieChart, ENPSTrendChart, OKRProgressChart) used in Dashboard. But they're with mock data. Given we're in the middle of the "10/10" sequential plan (just finished Etapa 3), this request fits naturally into Etapa 10 (dashboard with real data) but can also be expanded to add charts to module pages now.

Best interpretation: enrich existing modules with interactive Recharts visualizations fed by real data where available, and ensure dashboard charts remain. Keep concise.

# Plano — Gráficos interativos com Recharts em todos os módulos

## O que já existe
Dashboard já tem 3 gráficos (tendência de feedbacks, progresso por equipe, radar de competências). Existem também `EngagementPieChart`, `ENPSTrendChart`, `OKRProgressChart` criados mas não usados em todas as páginas.

## O que vou adicionar

**Feedback** (`/feedback`)
- Barra: feedbacks por tipo (elogio/construtivo/sugestão/pedido) — dados reais via `useFeedbacks`
- Linha: evolução semanal de feedbacks enviados/recebidos
- Tooltip interativo, legenda clicável

**Avaliação** (`/avaliacao`)
- Radar: competências médias do colaborador no ciclo
- Barra horizontal: distribuição de notas por competência
- Donut: status das avaliações (pendente/em andamento/concluída)

**Metas/OKRs** (`/metas`)
- `OKRProgressChart` integrado com dados reais
- Gauge/progress radial por objetivo
- Linha temporal: evolução de progresso ao longo do trimestre

**PDI** (`/pdi`)
- Donut: ações concluídas vs pendentes
- Barra: ações por área de foco
- Linha: evolução de progresso semanal

**1:1** (`/1on1`)
- Barra: 1:1s realizadas por mês
- Donut: status (agendada/concluída/cancelada)

**Clima** (`/clima`)
- `ENPSTrendChart` + `EngagementPieChart` reais
- Barra: respostas por pergunta
- Heatmap simplificado (barras empilhadas) por departamento

**Treinamentos** (`/treinamentos`)
- Donut: progresso pessoal (concluídos/em andamento/não iniciados)
- Barra: horas de treinamento por mês

## Padrão técnico
- Todos via `ChartContainer` (`src/components/ui/chart.tsx`) — tooltips e tema já consistentes
- Cores via design tokens HSL (primary/success/warning/info)
- Loading com `Skeleton`, empty state quando 0 dados
- Gráficos responsivos (`ResponsiveContainer`)
- Onde já temos dados reais (feedback): consumir hooks; resto: dados mock claramente marcados até a etapa correspondente conectar ao banco

## Observação
Conexão completa de cada módulo ao banco continua nas Etapas 4–9 do plano "10/10". Esta entrega cobre a camada de visualização — quando os hooks reais chegarem, os gráficos passam a refletir dados reais sem reescrever componentes.
