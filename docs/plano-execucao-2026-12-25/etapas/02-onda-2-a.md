# Onda 2: etapas E033 a E040

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 2: Tirar das telas a informação que não é verdadeira e o erro que hoje aparece como lista vazia ou zero.

### E033. Mostrar só o que é verdade nos selos de notificação e de geolocalização do ponto

- **Rastreio:** PR-012, PR-013
- **Onda / ordem:** Onda 2 · paralelizável com E034, E035, E036 · sequencial com E042 (mesmo arquivo)
- **Objetivo de negócio:** O colaborador deixa de ver um selo de lembrete que não existe e passa a ver o estado real da localização antes de bater o ponto.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: SettingsTab.tsx:27-41 tem o card 'Preferências pessoais' só com 'Notificações Push' e selo fixo 'Ativado' (:35-38); o app não tem push. PontoTabsBar.tsx:33-34 mostra bolinha verde e 'Geolocalização Ativa' sempre; Ponto.tsx:22 já tem geo = useGeolocation(true) e :42 só passa canReview. Sem PR aberta.
- **Escopo, fazer:**
  1. Em SettingsTab.tsx, remover o card 'Preferências pessoais' (:27-41), que só contém o selo fixo, e o import de Badge se ficar sem uso.
  2. Em PontoTabsBar.tsx, receber a prop geoStatus (tipo GeoStatus de @/hooks/useGeolocation) e passá-la em Ponto.tsx:42 com geo.status.
  3. Mostrar verde e 'Geolocalização ativa' só em 'granted'; 'Verificando localização' em idle e requesting; 'Localização indisponível' nos demais.
  4. Criar teste que renderiza PontoTabsBar (dentro de <Tabs>) com 'granted' e com 'denied' e confere o texto de cada caso.
- **Escopo, NÃO fazer:** Não criar preferência de notificação nem mexer no fluxo de bater ponto ou no cálculo de perímetro.
- **Arquivos/objetos esperados:** src/pages/ponto/SettingsTab.tsx; src/pages/ponto/PontoTabsBar.tsx; src/pages/Ponto.tsx; src/test/regressions/ponto-geo-status-badge.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "Notificações Push|Ativado" src/pages/ponto/SettingsTab.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/ponto-geo-status-badge.test.tsx` → passa
  - [ ] Em produção: abrir /ponto com a localização bloqueada no navegador → a barra não mostra 'Geolocalização ativa' em verde (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-012, PR-013 → resolvido (E033)
- **Evidência a anexar:** Saída do rg e do teste; captura de /ponto com a localização bloqueada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E034. Usar a jornada configurada na meta diária do ponto

- **Rastreio:** PR-011, EA-036, EA-086, AP-021
- **Onda / ordem:** Onda 2 · paralelizável com E033, E035, E036 · sequencial com E038 (mesmo arquivo)
- **Objetivo de negócio:** Quem tem jornada diferente de 8 horas passa a ver a meta e o tempo restante corretos na tela de bater ponto.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: PunchCard.tsx:43 escreve '08:00' fixo; TodayStatusCard.tsx:10-11 usa DAILY_TARGET_MIN (constants.ts:23 = 480); HoursBankCard.tsx:81 diz 'meta diária de 8h', embora o cálculo (:62) já use a jornada. As PRs #45 e #46 corrigiram os outros cards. Sem PR aberta.
- **Escopo, fazer:**
  1. Em PunchCard e TodayStatusCard, ler useShiftConfig(user?.id) e usar config?.workMinutesPerDay ?? DAILY_TARGET_MIN, como em HoursBankCard.tsx:53,62.
  2. No círculo do PunchCard, trocar o '08:00' fixo pela meta em HH:MM calculada desse valor.
  3. Em HoursBankCard.tsx:81, trocar 'meta diária de 8h' pelo valor formatado da jornada configurada.
  4. Acrescentar ao bloco 'meta diária do Ponto' de hardening-bypass-mocks.test.tsx (:111-120) um caso para os dois arquivos de src/pages/ponto.
- **Escopo, NÃO fazer:** Não alterar o cálculo do banco de horas nem a tela de configuração de jornada.
- **Arquivos/objetos esperados:** src/pages/ponto/PunchCard.tsx; src/pages/ponto/TodayStatusCard.tsx; src/components/ponto/HoursBankCard.tsx; src/test/regressions/hardening-bypass-mocks.test.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n ">08:00<|meta diária de 8h" src/pages/ponto src/components/ponto` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/hardening-bypass-mocks.test.tsx` → passa
  - [ ] Em produção: usuário de teste com jornada de 6h abre /ponto → o círculo mostra 06:00 e 'Restante' parte de 6h (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-011, EA-036, EA-086, AP-021 → resolvido (E034)
- **Evidência a anexar:** Saída do rg e do teste; captura de /ponto com jornada diferente de 8h.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E035. Mostrar erro no Dashboard quando uma consulta falha, em vez de zero

- **Rastreio:** HK-007
- **Onda / ordem:** Onda 2 · paralelizável com E033, E034, E036 · sequencial com E049 (mesmo arquivo)
- **Objetivo de negócio:** O gestor passa a ver um aviso de falha no Dashboard, em vez de ler zero como se fosse dado real.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: fetchDashboardMain (useDashboard.ts:101-325) dispara 10 consultas e não lê .error de nenhuma; falha vira lista vazia e indicador 0. Só o radar trata erro (:342-343, :417). Dashboard.tsx:32-46 não recebe erro da carga principal. Sem PR aberta.
- **Escopo, fazer:**
  1. Em fetchDashboardMain, depois do Promise.all, checar .error das 10 respostas e lançar Error com mensagem em português na primeira falha.
  2. No retorno de useDashboard, expor mainError (texto ou null) e reloadMain, no molde de competenciesError e reloadCompetencies (:417-427).
  3. Em Dashboard.tsx, quando mainError existir, mostrar aviso com botão 'Tentar de novo' no lugar dos indicadores zerados.
  4. Criar teste de regressão: uma das consultas devolve erro → a página mostra o aviso e não mostra os KPIs zerados.
- **Escopo, NÃO fazer:** Não mudar as consultas, os cálculos dos indicadores nem o layout dos cards.
- **Arquivos/objetos esperados:** src/hooks/useDashboard.ts; src/pages/Dashboard.tsx; src/test/regressions/dashboard-main-error.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/dashboard-main-error.test.tsx` → passa
  - [ ] `npx vitest run src/test/regressions/dashboard-radar-axes.test.tsx src/test/regressions/dashboard-feature-flag-v2.test.tsx` → passa
  - [ ] Em produção: bloquear no navegador as chamadas a /rest/v1/feedbacks e recarregar / → aviso de erro com 'Tentar de novo' (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-007 → resolvido (E035)
- **Evidência a anexar:** Saída dos testes; captura do Dashboard com a consulta bloqueada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E036. Mostrar erro de carga na avaliação e no relatório de desenvolvimento, em vez de tela vazia

- **Rastreio:** HK-008, HK-009, HK-010
- **Onda / ordem:** Onda 2 · paralelizável com E034, E035, E037
- **Objetivo de negócio:** RH e avaliadores passam a ver um aviso quando avaliações ou o relatório de desenvolvimento não carregam, em vez de tela vazia.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: useDevelopmentReport.ts:86-104 grava enrollRes.data e actionsRes.data sem ler error; useEvaluationDetail.ts:24-46 ignora o erro das 3 consultas; useEvaluationsList.ts:125-134 não devolve error nem avisa (modelo: useObjectivesList.ts:176-185). Sem PR aberta.
- **Escopo, fazer:**
  1. useDevelopmentReport: ler os dois error, devolver error e mostrar aviso com 'Tentar de novo' em RelatorioDesenvolvimento.tsx no lugar dos gráficos.
  2. useEvaluationDetail: ler os 3 error, devolver error e, em EvaluationForm.tsx, mostrar mensagem com 'Tentar de novo' em vez do formulário.
  3. useEvaluationsList: acrescentar o useEffect de toast de erro para as 3 queries, igual ao de useObjectivesList.ts:176-185.
  4. Criar src/test/regressions/evaluation-load-errors.test.tsx com um caso por hook: resposta com erro → aviso, nunca lista vazia como sucesso.
- **Escopo, NÃO fazer:** Não alterar as consultas, o salvamento da avaliação nem os KPIs do relatório (o período é da E044).
- **Arquivos/objetos esperados:** src/hooks/useDevelopmentReport.ts; src/pages/RelatorioDesenvolvimento.tsx; src/hooks/useEvaluationDetail.ts; src/components/evaluation/EvaluationForm.tsx; src/hooks/useEvaluationsList.ts
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/evaluation-load-errors.test.tsx` → passa (3 casos: relatório, formulário, lista)
  - [ ] `rg -c "Res\.error" src/hooks/useDevelopmentReport.ts src/hooks/useEvaluationDetail.ts` → pelo menos 2 e 3 ocorrências, nessa ordem
  - [ ] Em produção: bloquear /rest/v1/training_enrollments e abrir /relatorios/desenvolvimento → aviso de erro, sem gráficos zerados (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-008, HK-009, HK-010 → resolvido (E036)
- **Evidência a anexar:** Saída do teste e do rg; captura do relatório com a consulta bloqueada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E037. Mostrar erro de carga na busca global, no ranking de aprendizagem e no PDI por colaborador

- **Rastreio:** HK-012, HK-015, HK-017
- **Onda / ordem:** Onda 2 · paralelizável com E035, E036, E038
- **Objetivo de negócio:** Quem busca um colega, vê o ranking ou abre o PDI de alguém passa a saber quando houve falha de carga, em vez de concluir que não há nada.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: useGlobalSearchIndex.ts:52-98 não lê .error das 4 consultas e :126 só faz console.warn; useLearningPaths.ts:247-249 manda o erro do ranking para console.error e zera a lista; usePDIByEmployee.ts:46-52 descarta o error do perfil. Sem PR aberta.
- **Escopo, fazer:**
  1. useGlobalSearchIndex: lançar se alguma das 4 consultas tiver .error, devolver error e mostrar em GlobalSearch.tsx 'Não foi possível carregar a busca'.
  2. useLearningLeaderboard: devolver error e, em RankingAprendizagemTab.tsx, mostrar a falha antes do vazio 'Ainda não há pontuação' (:23-30).
  3. usePDIByEmployee: ler error da consulta de perfil, devolver profileError e mostrar aviso em PDIEmployee.tsx no lugar do cabeçalho vazio.
  4. Criar src/test/regressions/load-errors-search-ranking-pdi.test.tsx com um caso por hook (resposta com erro → mensagem de falha na tela).
- **Escopo, NÃO fazer:** Não mudar o cache da busca, a RPC do ranking nem a regra de quem pode ver o PDI.
- **Arquivos/objetos esperados:** src/hooks/useGlobalSearchIndex.ts; src/components/layout/GlobalSearch.tsx; src/hooks/useLearningPaths.ts; src/pages/treinamentos/RankingAprendizagemTab.tsx; src/hooks/usePDIByEmployee.ts e src/pages/PDIEmployee.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/load-errors-search-ranking-pdi.test.tsx` → passa (3 casos)
  - [ ] Em produção: bloquear a chamada rpc/get_learning_leaderboard e abrir a aba de ranking em /treinamentos → mensagem de falha, não 'Ainda não há pontuação' (evidência: captura)
  - [ ] Em produção: bloquear /rest/v1/profiles e abrir a busca global → linha 'Não foi possível carregar a busca' (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-012, HK-015, HK-017 → resolvido (E037)
- **Evidência a anexar:** Saída do teste; capturas do ranking e da busca com a consulta bloqueada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E038. Avisar quando os feriados não carregam, porque isso distorce o banco de horas

- **Rastreio:** HK-022, AP-029
- **Onda / ordem:** Onda 2 · paralelizável com E036, E037, E040 · sequencial com E034 (mesmo arquivo)
- **Objetivo de negócio:** Colaborador e RH passam a ser avisados quando os feriados não carregam, em vez de ver um saldo de banco de horas calculado errado.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: useHolidays.ts:25-30 desestrutura só data; erro vira lista vazia e feriado conta como dia útil. Consumidores: HoursBankCard.tsx:50, AnalyticsCard.tsx:58, AiInsightsCard.tsx:74, CompensationRulesCard.tsx:33 e HolidaysCard.tsx:34,43. Sem PR aberta.
- **Escopo, fazer:**
  1. Em useHolidays, ler error da consulta, guardar em estado e devolver error no retorno (hoje: holidays, nonWorkingDates, loading).
  2. Em HoursBankCard e AnalyticsCard, quando error existir, mostrar junto ao saldo: 'Feriados não carregaram; o saldo pode estar incorreto'.
  3. Em HolidaysCard, mostrar mensagem de erro no lugar da lista vazia quando error existir.
  4. Criar teste de regressão: consulta de holidays com erro → o hook devolve error e HoursBankCard mostra o aviso.
- **Escopo, NÃO fazer:** Não mexer na recarga da lista (é a E039) nem na fórmula do banco de horas.
- **Arquivos/objetos esperados:** src/hooks/ponto/useHolidays.ts; src/components/ponto/HoursBankCard.tsx; src/components/ponto/AnalyticsCard.tsx; src/components/ponto/HolidaysCard.tsx; src/test/regressions/holidays-load-error.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/holidays-load-error.test.tsx` → passa
  - [ ] `rg -n "const \{ data \} = await supabase" src/hooks/ponto/useHolidays.ts` → 0 ocorrências
  - [ ] Em produção: bloquear /rest/v1/holidays e abrir /ponto, aba Histórico → aviso no card Banco de horas (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-022, AP-029 → resolvido (E038)
- **Evidência a anexar:** Saída do teste e do rg; captura do card com a consulta bloqueada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E039. Recarregar a lista de feriados de forma confiável depois de criar ou remover

- **Rastreio:** AP-028
- **Onda / ordem:** Onda 2 · depois de E038 · paralelizável com E037, E040, E041
- **Objetivo de negócio:** O RH cadastra ou remove um feriado e a lista continua visível e atualizada, sem sumir.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: HolidaysCard.tsx:34 e :43-46 criam duas instâncias de useHolidays; a segunda recebe fromISO + '#contador', valor que vai para .gte("date", ...) em useHolidays.ts:28 e pode devolver erro ou lista vazia. Depende da E038 (mesmo hook). Sem PR aberta.
- **Escopo, fazer:**
  1. Em useHolidays, criar um contador interno, incluí-lo nas dependências do efeito e devolver reload(), que o incrementa.
  2. Em HolidaysCard, usar uma única instância do hook, remover reloadKey, fresh e displayed, e chamar reload() depois de criar ou remover.
  3. Criar teste: após createHoliday com sucesso, a consulta é refeita com a mesma data inicial (sem '#') e a lista mostra o novo feriado.
- **Escopo, NÃO fazer:** Não mudar o intervalo de datas do card nem as permissões de quem cria feriado.
- **Arquivos/objetos esperados:** src/hooks/ponto/useHolidays.ts; src/components/ponto/HolidaysCard.tsx; src/test/regressions/holidays-reload.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -n "reloadKey|\bfresh\b" src/components/ponto/HolidaysCard.tsx` → 0 ocorrências
  - [ ] `rg -c "useHolidays\(" src/components/ponto/HolidaysCard.tsx` → 1
  - [ ] `npx vitest run src/test/regressions/holidays-reload.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-028 → resolvido (E039)
- **Evidência a anexar:** Saída dos dois rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E040. Corrigir a aba de limite de notificações: erro escondido, chamada duplicada e recarga fora do lugar

- **Rastreio:** HK-018, HK-019, AP-010
- **Onda / ordem:** Onda 2 · paralelizável com E038, E039, E041 · sequencial com E050, E061 (mesmo arquivo)
- **Objetivo de negócio:** O administrador vê o motivo quando o filtro de tipos falha, e o resumo de limite de notificações deixa de quebrar ou recarregar fora de hora.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Hoje: useRateLimitHitTypes.ts:27-29 só faz console.warn e zera os tipos; useRateLimitHitsSummary.ts:52-53 chama setHourlyBuckets duas vezes e a segunda grava o payload cru; RateLimitHitsSummaryCard.tsx:28-32 chama reload() dentro de useMemo. Sem PR aberta.
- **Escopo, fazer:**
  1. useRateLimitHitTypes: devolver error e mostrar a mensagem junto ao filtro de tipo em RateLimitHitsTab.tsx (hook usado em :50).
  2. useRateLimitHitsSummary: apagar a linha 53 (segunda chamada de setHourlyBuckets).
  3. RateLimitHitsSummaryCard: trocar o useMemo de :28-32 por useEffect com a mesma dependência [reloadKey].
  4. Criar teste: a RPC de resumo devolve hourly_buckets que não é lista → o card renderiza vazio sem lançar.
- **Escopo, NÃO fazer:** Não remover o bloco de simulação (é a E061) nem alterar os textos do limite (é a E050).
- **Arquivos/objetos esperados:** src/hooks/useRateLimitHitTypes.ts; src/components/audit/RateLimitHitsTab.tsx; src/hooks/useRateLimitHitsSummary.ts; src/components/audit/RateLimitHitsSummaryCard.tsx; src/test/regressions/rate-limit-summary-payload.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `rg -c "setHourlyBuckets\(" src/hooks/useRateLimitHitsSummary.ts` → 3 (hoje 4)
  - [ ] `rg -n "void reload\(\)" -B3 src/components/audit/RateLimitHitsSummaryCard.tsx` → o bloco começa com useEffect, não useMemo
  - [ ] `npx vitest run src/test/regressions/rate-limit-summary-payload.test.tsx` → passa
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-018, HK-019, AP-010 → resolvido (E040)
- **Evidência a anexar:** Saída dos dois rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
