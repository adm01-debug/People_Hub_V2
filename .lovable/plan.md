
Auditando `useDashboard.ts`: o hook **já está totalmente implementado** com KPIs agregados reais de todos os módulos (objetivos, feedbacks, 1:1s, treinamentos, avaliações, eNPS), gráficos (tendência de feedback 6 meses, frequência de 1:1 8 semanas, radar de competências, barras de objetivos), atividades recentes, próximos eventos e realtime com canal estável `dashboard-rt-${user.id}` escutando 6 tabelas.

A página `Dashboard.tsx` já consome o hook (a não ser que esteja desatualizada — preciso verificar).

# Plano — Etapa 10: Dashboard real

## Estado atual
- Hook `useDashboard.ts` ✅ completo: KPIs, 4 datasets de gráfico, atividades, upcoming, realtime estável.
- Realtime publication: 6 tabelas já incluídas na migração anterior.

## O que preciso verificar/ajustar
1. **Página Dashboard.tsx** — confirmar que renderiza usando o hook (não dados mockados). Se tiver mock, substituir por dados reais.
2. **Loading/empty states** — garantir Skeleton enquanto `loading=true` e mensagens amigáveis quando arrays vazios.
3. **eNPS no KPI** — usa pesquisa ativa; com Pulse Q1 2026 seedado, deve mostrar valor real.
4. **Score de avaliações recebidas** — agora que Joaquim tem 2 evals submitted (4.4 e 4.0), KPI deve mostrar 4.2.
5. **Radar de competências** — populado pelas 10 ratings inseridas no seed do Joaquim.
6. **E2E rápido**: navegar a `/`, validar todos os 6 KPIs com números reais, 4 gráficos renderizados, listas de atividades/upcoming preenchidas.

## Arquivos
- editar (se necessário): `src/pages/Dashboard.tsx` para conectar ao hook e adicionar Skeleton/empty states
- nenhuma migration nova prevista

## Validação E2E
- `/` carrega; KPIs mostram: Objetivos avg, Feedbacks no mês + delta vs anterior, 1:1 próximas/realizadas, Treinamentos em andamento/concluídos, eNPS real (Pulse Q1), Score médio recebido (4.2), Avaliações pendentes (3).
- Gráficos: barras de objetivos (5 KRs), linha/área de feedback por mês, barras de frequência de 1:1 nas últimas 8 semanas, radar de competências.
- Realtime: enviar feedback em outra aba → KPI "Feedbacks no mês" sobe sem reload.

## Próximas etapas
- Etapa 11: Notificações (já implementadas, validar)
- Etapa 12: Polish geral
- Etapa 13: Segurança final
