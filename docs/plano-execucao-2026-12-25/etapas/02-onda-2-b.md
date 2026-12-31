# Onda 2: etapas E041 a E048

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 2: Tirar das telas a informação que não é verdadeira e o erro que hoje aparece como lista vazia ou zero.

### E041. Mostrar erro na comparação de limpeza quando a lista de execuções falha

- **Rastreio:** HK-005
- **Onda / ordem:** Onda 2 · paralelizável com E039, E040, E042
- **Objetivo de negócio:** O administrador passa a ver um aviso quando a lista de execuções de limpeza falha, em vez de concluir que não houve execução.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: useCleanupIndexComparison.ts:108-109 trata o erro da 1ª RPC com setError, mas :114-116 só faz if (!runsRes.error) setRuns(...), sem else. O card já exibe error em CleanupIndexComparisonCard.tsx:363-364. Sem PR aberta.
- **Escopo, fazer:**
  1. No ramo de erro de runsRes (useCleanupIndexComparison.ts:114), chamar setError com a mensagem, sem apagar o erro da 1ª RPC se já houver.
  2. Conferir em CleanupIndexComparisonCard.tsx:363 que a mensagem aparece quando só a 2ª RPC falha; ajustar o card só se ela ficar escondida.
  3. Criar teste: get_cleanup_job_runs devolve erro → o card mostra o texto do erro.
- **Escopo, NÃO fazer:** Não mudar as RPCs nem o gráfico de comparação.
- **Arquivos/objetos esperados:** src/hooks/useCleanupIndexComparison.ts; src/components/audit/CleanupIndexComparisonCard.tsx (só se a mensagem ficar escondida); src/test/regressions/cleanup-comparison-runs-error.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -c "setError\(" src/hooks/useCleanupIndexComparison.ts` → 3 (hoje 2)
  - [ ] `npx vitest run src/test/regressions/cleanup-comparison-runs-error.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-005 → resolvido (E041)
- **Evidência a anexar:** Saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E042. Calcular histórico e banco de horas sobre o período inteiro, não só as 200 últimas marcações

- **Rastreio:** AP-020
- **Onda / ordem:** Onda 2 · paralelizável com E040, E041, E043 · sequencial com E033 (mesmo arquivo)
- **Objetivo de negócio:** Colaborador com muitas marcações passa a ver histórico, banco de horas e análises do período inteiro, não só das 200 últimas batidas.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: usePonto.ts:63-68 busca time_entries com .limit(200). Os mesmos entries alimentam HistoryTab.tsx:20-24: janelas de até 90 dias (AnalyticsCard.tsx:119-123) e a compensação, que usa compensationWindowDays (padrão 180, CompensationRulesCard.tsx:38). Com 4 batidas por dia, 200 cobrem cerca de 50 dias.
- **Escopo, fazer:**
  1. Em usePonto.fetchEntries, trocar .limit(200) por .gte('entry_at', início) cobrindo a maior janela da aba: 180 dias ou compensationWindowDays, o maior.
  2. Paginar com .range() até esgotar o período, porque a API devolve um lote por chamada (⚠ confirmar na execução o teto, padrão 1000 linhas).
  3. Manter a ordem decrescente e a agregação no cliente; o status continua derivado da marcação mais recente.
  4. Criar teste com 90 dias × 4 marcações (360 linhas): o hook devolve as 360 e a consulta não leva limite de 200.
- **Escopo, NÃO fazer:** Não mover a agregação para o banco nem criar RPC ou migration; não mudar as janelas oferecidas nos cards.
- **Arquivos/objetos esperados:** src/hooks/ponto/usePonto.ts; src/hooks/ponto/__tests__/usePonto-period.test.tsx (novo); ⚠ confirmar: src/pages/Ponto.tsx, só se a janela precisar vir da configuração de jornada
- **Checklist de conclusão:**
  - [ ] `rg -n "limit\(200\)" src/hooks/ponto/usePonto.ts` → 0 ocorrências
  - [ ] `npx vitest run src/hooks/ponto/__tests__/usePonto-period.test.tsx` → passa (360 marcações em 90 dias)
  - [ ] Em produção: o log de rede de /ponto mostra a consulta de time_entries com filtro entry_at=gte e sem limit=200 (evidência: log de rede)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-020 → resolvido (E042)
- **Evidência a anexar:** Saída do rg e do teste; log de rede da consulta em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E043. Avisar quando uma lista foi cortada (violações CLT, alertas de compensação, execuções de limpeza)

- **Rastreio:** AP-027, AP-034, AP-016
- **Onda / ordem:** Onda 2 · paralelizável com E041, E042, E044 · sequencial com E059 (mesmo arquivo)
- **Objetivo de negócio:** Quem lê as listas de violações, alertas e execuções passa a saber quando está vendo só uma parte delas.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: CltComplianceCard.tsx:74 mostra só violations.slice(0, 8), sem dizer que há mais; CompensationAlertsHistoryCard.tsx:127 usa .limit(200) e :265 conta 'N registros' como se fosse tudo; CleanupHealthCard.tsx:20 usa useCleanupRunLog(100) e soma totais sobre essas 100. Sem PR aberta.
- **Escopo, fazer:**
  1. CltComplianceCard: quando violations.length > 8, mostrar abaixo da lista '+N outras violações' com o número real.
  2. CompensationAlertsHistoryCard: quando rows.length === 200, dizer no cabeçalho (:265) 'mostrando os 200 mais recentes'.
  3. CleanupHealthCard: dizer na descrição do card (:53-55) que totais e médias são das últimas 100 execuções.
  4. Criar teste: 9 violações → aparece '+1'; 200 linhas de alerta → aparece 'os 200 mais recentes'.
- **Escopo, NÃO fazer:** Não criar RPC de contagem total nem paginação; só o aviso de corte.
- **Arquivos/objetos esperados:** src/components/ponto/CltComplianceCard.tsx; src/components/ponto/CompensationAlertsHistoryCard.tsx; src/components/audit/CleanupHealthCard.tsx; src/test/regressions/truncated-lists-notice.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/truncated-lists-notice.test.tsx` → passa
  - [ ] `rg -n "200 mais recentes" src/components/ponto/CompensationAlertsHistoryCard.tsx` → 1 ocorrência ou mais
  - [ ] `rg -n "últimas 100 execuções" src/components/audit/CleanupHealthCard.tsx` → 1 ocorrência ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-027, AP-034, AP-016 → resolvido (E043)
- **Evidência a anexar:** Saída do teste e dos dois rg.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E044. Aplicar o período na consulta do relatório de desenvolvimento e avisar no limite de 1000 linhas

- **Rastreio:** AP-035
- **Onda / ordem:** Onda 2 · depois de E036 · paralelizável com E042, E043, E045
- **Objetivo de negócio:** O RH passa a ver indicadores de desenvolvimento calculados sobre o período escolhido e é avisado quando o volume passa do limite carregado.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: useDevelopmentReport.ts:86-99 busca as 1000 linhas mais recentes de training_enrollments e pdi_actions sem filtro de data; o período (filters.from e filters.to) só é aplicado depois, no navegador (:157), e não há aviso de corte. Depende da E036 (mesmo hook). Sem PR aberta.
- **Escopo, fazer:**
  1. Passar filters.from e filters.to a fetchAll e filtrar na consulta: matrículas com enrolled_at ou completed_at dentro do intervalo.
  2. O intervalo começa no menor entre filters.from e 6 meses antes de filters.to, porque o gráfico mensal (:189-190) usa 6 meses.
  3. Em pdi_actions, manter as ações não concluídas fora do filtro de data: 'atrasadas' (:169) não depende do período.
  4. Devolver truncated quando uma consulta trouxer 1000 linhas e avisar em RelatorioDesenvolvimento.tsx; teste cobrindo filtro e aviso.
- **Escopo, NÃO fazer:** Não criar RPC agregada nem migration; não mudar as fórmulas dos KPIs.
- **Arquivos/objetos esperados:** src/hooks/useDevelopmentReport.ts; src/pages/RelatorioDesenvolvimento.tsx; src/test/regressions/development-report-period.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "\.(gte|lte|or)\(" src/hooks/useDevelopmentReport.ts` → 1 ocorrência ou mais (filtro de período na consulta)
  - [ ] `npx vitest run src/test/regressions/development-report-period.test.tsx` → passa
  - [ ] Em produção: o log de rede de /relatorios/desenvolvimento mostra training_enrollments com filtro de data na URL (evidência: log de rede)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-035 → resolvido (E044)
- **Evidência a anexar:** Saída do rg e do teste; log de rede da consulta em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E045. Não mostrar 100% de adesão quando o total de pessoas é zero

- **Rastreio:** CN-014
- **Onda / ordem:** Onda 2 · paralelizável com E043, E044, E046
- **Objetivo de negócio:** A pesquisa de clima deixa de mostrar 100% de adesão quando o sistema não sabe quantas pessoas deveriam responder.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: SurveysTab.tsx:75 passa totalProfiles={totalProfiles || s.respondent_count}; com total 0 o denominador vira o número de respondentes e SurveyCard.tsx:59,117 exibe 100%. Sem PR aberta.
- **Escopo, fazer:**
  1. Em SurveysTab.tsx:75, passar totalProfiles sem o fallback para respondent_count.
  2. Em SurveyCard.tsx:115-119, quando totalProfiles for 0, mostrar um hífen no lugar do percentual e não desenhar a barra de progresso.
  3. Criar teste: totalProfiles 0 e 3 respondentes → o card não mostra '100%'.
- **Escopo, NÃO fazer:** Não mudar como o total de pessoas é calculado em Clima.tsx nem a regra de amostra do pulso.
- **Arquivos/objetos esperados:** src/components/clima/SurveysTab.tsx; src/components/clima/SurveyCard.tsx; src/test/regressions/clima-adesao-sem-base.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "totalProfiles \|\| s.respondent_count" src/components/clima/SurveysTab.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/clima-adesao-sem-base.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: CN-014 → resolvido (E045)
- **Evidência a anexar:** Saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E046. Mostrar datas reais e tirar o tooltip genérico no Plano de Carreira

- **Rastreio:** PR-007, PR-008
- **Onda / ordem:** Onda 2 · paralelizável com E044, E045, E047
- **Objetivo de negócio:** O colaborador vê no Plano de Carreira a data em que entrou no nível atual e a previsão do próximo, sem rótulos genéricos.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: PlanoCarreira.tsx:73 grava date 'Definido' ou '-' (render :178) e :85 põe a mesma descrição 'Requisito para o próximo nível.' em todo requisito (tooltip :234-245). O select (:51) não traz started_at nem expected_next_step_date, que existem em user_career_progress (types.ts:5965,5969).
- **Escopo, fazer:**
  1. Incluir started_at e expected_next_step_date no select de user_career_progress (PlanoCarreira.tsx:51).
  2. No nível atual, mostrar 'Desde' e started_at; no próximo, 'Previsão' e expected_next_step_date quando houver; nos demais, nenhuma linha de data.
  3. Formatar com os helpers de @/lib/dates (⚠ confirmar na execução se cada coluna é date ou timestamptz antes de escolher o helper).
  4. Remover o ícone e o tooltip de descrição do requisito (:234-245) e o campo description fixo (:85).
- **Escopo, NÃO fazer:** Não criar coluna nova nem mexer na regra de progresso ou nos requisitos.
- **Arquivos/objetos esperados:** src/pages/PlanoCarreira.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n "\"Definido\"|Requisito para o próximo nível" src/pages/PlanoCarreira.tsx` → 0 ocorrências
  - [ ] `rg -c "started_at|expected_next_step_date" src/pages/PlanoCarreira.tsx` → 2 ou mais
  - [ ] Em produção: abrir /plano-carreira com usuário que tem trilha → nível atual com data real e requisitos sem ícone de informação (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-007, PR-008 → resolvido (E046)
- **Evidência a anexar:** Saída dos dois rg; captura de /plano-carreira.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E047. Fazer o clique numa reunião da Agenda de 1:1 abrir a reunião

- **Rastreio:** PR-006
- **Onda / ordem:** Onda 2 · paralelizável com E045, E046, E049
- **Objetivo de negócio:** Quem clica numa reunião na Agenda de 1:1 passa a chegar ao cartão completo dela, em vez de nada acontecer.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: OneOnOne.tsx:211-213 passa onOpenMeeting como função vazia; AgendaView.tsx:156,165,175 repassa o clique. As abas usam defaultValue="agenda" (:192), sem estado, e o cartão completo (OneOnOneCard) fica nas abas Próximas e Histórico. Sem PR aberta.
- **Escopo, fazer:**
  1. Em OneOnOne.tsx, controlar as abas com estado (value e onValueChange) no lugar de defaultValue (:192).
  2. Em onOpenMeeting, trocar para a aba 'upcoming' ou 'past', conforme a reunião esteja ou não na lista upcoming, e rolar até o cartão dela.
  3. Dar ao cartão um identificador por reunião para a rolagem (⚠ confirmar na execução como OneOnOneCard recebe o id).
  4. Criar teste: clicar numa reunião da Agenda ativa a aba correta e o cartão da reunião fica visível.
- **Escopo, NÃO fazer:** Não criar tela ou modal novo de detalhes nem alterar a grade da agenda (a grade é da E048).
- **Arquivos/objetos esperados:** src/pages/OneOnOne.tsx; src/components/oneonone/OneOnOneCard.tsx (só o identificador, se faltar); src/test/regressions/one-on-one-agenda-open.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "abrir detalhes futuramente" src/pages/OneOnOne.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/one-on-one-agenda-open.test.tsx` → passa
  - [ ] Em produção: em /one-on-one, clicar numa reunião da Agenda → abre a aba com o cartão da reunião (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-006 → resolvido (E047)
- **Evidência a anexar:** Saída do rg e do teste; captura depois do clique.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E048. Listar as reuniões de 1:1 que caem fora da grade de horário

- **Rastreio:** CN-002
- **Onda / ordem:** Onda 2 · depois de E047 · paralelizável com E046, E049, E050
- **Objetivo de negócio:** Reuniões de 1:1 marcadas à noite, de madrugada ou no fim de semana deixam de sumir da visão semanal.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: AgendaWeekGrid.tsx:17 desenha só 08h a 20h e :27 só 5 dias; AgendaView.tsx:82-83 filtra a semana de segunda a sexta. Reunião fora do horário não tem célula, e a de fim de semana nem entra na lista. Depende da E047 (o clique abre a reunião). Sem PR aberta.
- **Escopo, fazer:**
  1. Em AgendaView.tsx, calcular as reuniões da semana inteira (segunda a domingo) que caem fora de 08h a 20h ou no fim de semana.
  2. Abaixo da grade semanal, listar essas reuniões em 'Fora do horário da grade' (dia, hora e participante), só quando houver alguma.
  3. Cada item chama onOpenMeeting, o mesmo handler da grade.
  4. Criar teste: reunião às 21h de quarta e outra no sábado aparecem na lista; reunião às 10h de terça não aparece nela.
- **Escopo, NÃO fazer:** Não redesenhar a grade nem ampliar os horários ou os dias dela.
- **Arquivos/objetos esperados:** src/components/oneonone/AgendaView.tsx; src/components/oneonone/AgendaWeekGrid.tsx (só exportar a faixa de horas, se preciso); src/test/regressions/one-on-one-agenda-outside-grid.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/one-on-one-agenda-outside-grid.test.tsx` → passa
  - [ ] `rg -n "Fora do horário da grade" src/components/oneonone` → 1 ocorrência ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: CN-002 → resolvido (E048)
- **Evidência a anexar:** Saída do teste e do rg.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
