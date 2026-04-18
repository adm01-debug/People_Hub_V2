
A Etapa 8 (Clima) já foi implementada em mensagens anteriores — o hook `useClimate.ts`, os componentes em `src/components/clima/` e a página `Clima.tsx` já estão conectados ao banco com realtime, eNPS calculado a partir de respostas reais e gráficos populados dinamicamente.

A próxima etapa pendente conforme o plano-mestre é a **Etapa 10: Dashboard real**.

# Plano — Etapa 10: Dashboard real

## 1. Hook `useDashboard` (novo)
`src/hooks/useDashboard.ts` — agrega dados de todos os módulos com realtime único:
- KPIs: progresso médio de objetivos do usuário, feedbacks recebidos no mês, 1:1s realizadas/agendadas, cursos em andamento, eNPS atual, score médio de avaliações recebidas
- Séries para gráficos: evolução mensal de feedbacks, progresso de objetivos por período, frequência de 1:1s, radar de competências (média das avaliações recebidas)
- Atividades recentes: últimos 5 eventos cross-módulo (feedback recebido, KR atualizado, 1:1 marcada, curso concluído, avaliação submetida)
- Próximas ações: 1:1s próximas, KRs com deadline próximo, avaliações pendentes para responder

## 2. Página `Dashboard.tsx` (reescrever)
- 4 KPI cards no topo (objetivos, feedbacks, 1:1s, treinamentos)
- Linha 2: eNPS card + score médio avaliações
- Grid de gráficos: TeamProgressChart (objetivos), FeedbackTrendChart, OneOnOneFrequencyChart, PerformanceRadarChart
- Coluna lateral/inferior: lista de atividades recentes + próximas ações com links para módulos

## 3. Empty states
- Se sem dados em qualquer módulo, mostrar mensagem amigável + CTA para o módulo correspondente

## Arquivos
- criar: `src/hooks/useDashboard.ts`
- editar: `src/pages/Dashboard.tsx`

## Validação
- `/dashboard` mostra KPIs reais do usuário teste.qa
- Gráficos refletem dados seedados (objetivos, feedbacks, 1:1s, avaliações)
- Atividades recentes lista eventos reais ordenados por data
- Atualizar progresso de KR em outra aba reflete no dashboard via realtime

## Próximas etapas
11 Notificações → 12 Polish → 13 Segurança final.
