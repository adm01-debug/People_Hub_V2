# Onda 7: etapas E160 a E168

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 7: Cobrir com testes os módulos de RH que hoje não têm nenhum e entregar o que depende de decisão do dono.

### E160. Testar a geolocalização e o registro de ponto

- **Rastreio:** TS-012
- **Onda / ordem:** Onda 7 · depois de E025 · paralelizável com E161, E162, E163
- **Objetivo de negócio:** O registro de ponto e a leitura de localização passam a ter teste, para que uma quebra não chegue ao colaborador na hora de bater o ponto.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useGeolocation (src/hooks/useGeolocation.ts:23-75) não tem teste: trata permissão negada, posição indisponível e demais erros, com limite de 10 s (:59). O registro grava em time_entries por src/hooks/ponto/usePonto.ts:115. src/pages/Ponto.tsx só monta em teste de fumaça. A E025 muda o aviso de erro antes desta.
- **Escopo, fazer:**
  1. Criar teste de useGeolocation com navigator.geolocation simulado: sucesso, permissão negada, posição indisponível, tempo esgotado e sem suporte.
  2. Criar teste de interação da tela de Ponto: registrar entrada chama insert em time_entries com o tipo check_in.
  3. Cobrir a falha do insert conforme o comportamento entregue pela E025 (aviso visível ao colaborador).
- **Escopo, NÃO fazer:** Não alterar o hook nem a tela e não testar aqui as funções de servidor do ponto.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useGeolocation.test.ts (novo); src/test/regressions/ponto-register.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useGeolocation.test.ts src/test/regressions/ponto-register.test.tsx` → passa
  - [ ] `rg -l "useGeolocation" src --glob '*.test.*'` → 1 arquivo ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-012 → resolvido (E160)
- **Evidência a anexar:** Saída do vitest com os casos dos dois arquivos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E161. Testar os hooks das telas de Auditoria que ainda não têm teste

- **Rastreio:** TS-014
- **Onda / ordem:** Onda 7 · depois de E040 · paralelizável com E160, E162, E163
- **Objetivo de negócio:** As telas de Auditoria usadas pelo admin passam a ter teste nos pontos que hoje não têm nenhum.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Sem referência em testes: useSecurityAuditLog, useSecurityAlertSettings, useRateLimitHits, useRateLimitHitsSummary e useRateLimitHitTypes. Quatro deles só consultam se o usuário for admin (ex.: useRateLimitHits.ts:59-71) e chamam RPCs como get_rate_limit_hits (:79). A E040 altera a aba de limite antes desta.
- **Escopo, fazer:**
  1. Criar testes de contrato para os 5 hooks com o mock de Supabase e o mock de login por papel (E133).
  2. Para cada um: admin chama a RPC ou tabela certa com os parâmetros esperados; quem não é admin não chama nada; erro da chamada aparece em error.
  3. Em useSecurityAlertSettings, cobrir a leitura e a gravação por update_security_alert_settings (:68).
- **Escopo, NÃO fazer:** Não alterar os hooks nem as RPCs; defeito encontrado vira item novo.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useSecurityAuditLog.test.ts (novo); src/hooks/__tests__/useSecurityAlertSettings.test.ts (novo); src/hooks/__tests__/useRateLimitHits.test.ts (novo); src/hooks/__tests__/useRateLimitHitsSummary.test.ts (novo); src/hooks/__tests__/useRateLimitHitTypes.test.ts (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__` → passa, com os 5 arquivos novos
  - [ ] Para cada um dos 5 hooks: `rg -l "<nome do hook>\b" src --glob '*.test.*'` → 1 arquivo ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-014 → resolvido (E161)
- **Evidência a anexar:** Saída do vitest listando os 5 arquivos novos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E162. Testar o PDI por colaborador

- **Rastreio:** TS-016
- **Onda / ordem:** Onda 7 · depois de E037 · paralelizável com E160, E161, E163
- **Objetivo de negócio:** A tela de PDI por colaborador, usada pelo gestor, passa a ter teste das contas e dos estados que mostra.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** usePDIByEmployee (src/hooks/usePDIByEmployee.ts:32-115) não tem teste: lê o perfil em profiles (:47) e conta planos ativos, concluídos e cancelados (:87-100). A mudança de status do plano fica em usePDIMutations.ts:51-70. A E037 muda o tratamento de erro do hook antes desta.
- **Escopo, fazer:**
  1. Criar teste de usePDIByEmployee com o mock de Supabase: colaborador com planos, sem planos, id ausente e erro de carga (como entregue pela E037).
  2. Afirmar as contagens de ativos, concluídos e cancelados para um conjunto fixo de planos.
  3. Acrescentar 1 caso de regra: mudar o plano para concluído e para cancelado segue o caminho de usePDIMutations.ts:68-70.
- **Escopo, NÃO fazer:** Não alterar os hooks nem a tela; defeito encontrado vira item novo.
- **Arquivos/objetos esperados:** src/hooks/__tests__/usePDIByEmployee.test.tsx (novo); ⚠ confirmar na execução: caso de status em teste novo ou em pdi-update-plan-status-announce.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/usePDIByEmployee.test.tsx` → passa
  - [ ] `rg -l "usePDIByEmployee" src --glob '*.test.*'` → 1 arquivo ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-016 → resolvido (E162)
- **Evidência a anexar:** Saída do vitest com os casos do hook.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E163. Testar trilhas e matrícula em treinamentos

- **Rastreio:** TS-017
- **Onda / ordem:** Onda 7 · paralelizável com E161, E162, E164
- **Objetivo de negócio:** Inscrição em trilhas e matrícula e conclusão de cursos passam a ter teste, para o colaborador não perder progresso por uma quebra silenciosa.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useLearningPaths (src/hooks/useLearningPaths.ts:33) não tem teste: carrega 5 tabelas (:49-54) e inscreve ou cancela em learning_path_enrollments (:96, :114). Em useTrainings.ts, enroll grava em training_enrollments (:263-281) e updateProgress conclui o curso quando o progresso chega a 100 (:283-306).
- **Escopo, fazer:**
  1. Criar teste de useLearningPaths com o mock de Supabase: carga com progresso, erro de carga, inscrever e sair da trilha.
  2. Criar teste de useTrainingMutations: enroll chama insert em training_enrollments; updateProgress com 100 grava status completed; erro mostra aviso.
  3. Limpar os mocks a cada caso para não depender da ordem dos testes.
- **Escopo, NÃO fazer:** Não alterar os hooks; não testar aqui a função de servidor de prazos de treinamento.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useLearningPaths.test.tsx (novo); src/hooks/__tests__/useTrainingMutations.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useLearningPaths.test.tsx src/hooks/__tests__/useTrainingMutations.test.tsx` → passa
  - [ ] `rg -l "useLearningPaths" src --glob '*.test.*'` → 1 arquivo ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-017 → resolvido (E163)
- **Evidência a anexar:** Saída do vitest com os casos dos dois arquivos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E164. Testar a lista de objetivos e a configuração de ciclo

- **Rastreio:** TS-018
- **Onda / ordem:** Onda 7 · depois de E006 · paralelizável com E162, E163, E165
- **Objetivo de negócio:** A lista de objetivos e a configuração de ciclo de avaliação passam a ter teste de filtros, leitura e permissão.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useObjectivesList (src/hooks/useObjectivesList.ts:150) usa get_okr_metrics (:57), a tabela objectives (:127) e get_okr_periods (:143). useCycleConfig (src/hooks/useCycleConfig.ts:71) libera o progresso só para admin ou gestor (:75) e grava competências do ciclo (:108-131). Nenhum tem teste. A E006 muda a lista de períodos antes.
- **Escopo, fazer:**
  1. Criar teste de useObjectivesList: filtros e período viram os parâmetros certos das chamadas; lista vazia e erro.
  2. Criar teste de useCycleConfig: leitura das competências, ciclo nulo, gravação com sucesso e com erro, e progresso oculto para colaborador.
  3. Usar o mock de login por papel da E133 no caso do colaborador.
- **Escopo, NÃO fazer:** Não alterar os hooks nem as RPCs; defeito encontrado vira item novo.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useObjectivesList.test.tsx (novo); src/hooks/__tests__/useCycleConfig.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useObjectivesList.test.tsx src/hooks/__tests__/useCycleConfig.test.tsx` → passa
  - [ ] `rg -l "useObjectivesList|useCycleConfig" src --glob '*.test.*'` → 2 arquivos ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-018 → resolvido (E164)
- **Evidência a anexar:** Saída do vitest com os casos dos dois arquivos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E165. Testar as ações e a leitura de avaliações

- **Rastreio:** TS-019
- **Onda / ordem:** Onda 7 · depois de E036 · paralelizável com E163, E164, E166
- **Objetivo de negócio:** Criar, salvar e enviar avaliações passa a ter teste, para que uma nota não se perca sem ninguém perceber.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Sem teste: useEvaluationMutations (cria, atualiza e exclui ciclo em evaluation_cycles e cria avaliações, :22-115), useEvaluationsList (:86) e useEvaluationDetail, que apaga e regrava as notas em evaluation_ratings (:62-78) e depois atualiza evaluations (:91-92). A E036 muda o tratamento de erro de carga antes desta.
- **Escopo, fazer:**
  1. Criar teste de useEvaluationMutations: cada ação chama a tabela e a operação certas e mostra aviso de sucesso ou de erro.
  2. Criar teste de useEvaluationsList e useEvaluationDetail: leitura, estado vazio e erro de carga (como entregue pela E036).
  3. Em useEvaluationDetail, cobrir o salvamento: falha ao apagar as notas devolve false e não chama o insert (:62-68); envio grava status submitted.
- **Escopo, NÃO fazer:** Não alterar os hooks nem a máquina de estados da avaliação; defeito encontrado vira item novo.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useEvaluationMutations.test.tsx (novo); src/hooks/__tests__/useEvaluationsList.test.tsx (novo); src/hooks/__tests__/useEvaluationDetail.test.tsx (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__` → passa, com os 3 arquivos novos de avaliação
  - [ ] `rg -l "useEvaluationMutations|useEvaluationsList|useEvaluationDetail" src --glob '*.test.*'` → 3 arquivos ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-019 → resolvido (E165)
- **Evidência a anexar:** Saída do vitest listando os 3 arquivos novos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E166. Testar 1:1 e feedback

- **Rastreio:** TS-020, TS-021
- **Onda / ordem:** Onda 7 · paralelizável com E164, E165, E167
- **Objetivo de negócio:** Mudança que esconda uma reunião 1:1 ou troque quem vê um feedback passa a reprovar no CI antes de chegar ao colaborador.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Nenhum teste importa src/hooks/useOneOnOnesList.ts nem src/hooks/useFeedbacks.ts. Do 1:1 só o anúncio de createMeeting é testado (src/test/regressions/mutations-announce.test.tsx:173). O filtro de recebidos e enviados fica em useFeedbacks.ts:135-141.
- **Escopo, fazer:**
  1. Criar src/hooks/__tests__/useOneOnOnesList.test.tsx com o mock de src/test/mocks/supabase.ts: lista mapeada, join em objeto ou array, vazio e erro.
  2. No mesmo arquivo, testar createMeeting (useOneOnOneMutations.ts:17-46): insert leva manager_id do usuário logado; erro não gera notificação.
  3. Criar src/hooks/__tests__/useFeedbacks.test.tsx: filtros all, received e sent; envio sem destinatário devolve erro; insert leva from_id do usuário.
- **Escopo, NÃO fazer:** Não alterar os hooks nem o mock compartilhado. Se o teste revelar defeito, registrar item novo em vez de corrigir aqui.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useOneOnOnesList.test.tsx (novo); src/hooks/__tests__/useFeedbacks.test.tsx (novo); src/hooks/useOneOnOnesList.ts (leitura); src/hooks/useOneOnOneMutations.ts (leitura); src/hooks/useFeedbacks.ts (leitura)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useOneOnOnesList.test.tsx src/hooks/__tests__/useFeedbacks.test.tsx` → passa
  - [ ] `rg -l "hooks/useOneOnOnesList|hooks/useFeedbacks" src -g '*.test.*' | wc -l` → 2 ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-020, TS-021 → resolvido (E166)
- **Evidência a anexar:** Saída do vitest com os casos novos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E167. Testar o fluxo de ausências e a agenda

- **Rastreio:** TS-022, TS-028
- **Onda / ordem:** Onda 7 · depois de E100 · paralelizável com E165, E166, E168
- **Objetivo de negócio:** Aprovar, recusar ou cancelar uma ausência e montar a agenda do dia ficam protegidos por teste: quebra vira alerta no CI.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/hooks/useLeaveWorkflow.ts (decisão em :109-126, cancelamento em :128-141) e src/hooks/useAgenda.ts não são importados por nenhum teste. A página tem 2 casos em src/pages/__tests__/AusenciasWorkflow.test.tsx. O mock de Supabase não tem auth.getUser, usado em useLeaveWorkflow.ts:48.
- **Escopo, fazer:**
  1. Criar src/hooks/__tests__/useLeaveWorkflow.test.tsx: decide_leave_approval com approved e rejected; erro da RPC vira toast; cancelamento envia o id.
  2. Simular supabase.auth.getUser dentro do próprio teste para usePendingApprovalsForMe: sem usuário, devolve lista vazia.
  3. Criar src/hooks/__tests__/useAgenda.test.tsx com data fixa: bucketFor (:56-74) em cada faixa, atrasados primeiro, lista vazia e erro.
- **Escopo, NÃO fazer:** Não alterar os hooks nem src/test/mocks/supabase.ts. Não testar a tela de cancelamento, que é da E100.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useLeaveWorkflow.test.tsx (novo); src/hooks/__tests__/useAgenda.test.tsx (novo); src/hooks/useLeaveWorkflow.ts (leitura); src/hooks/useAgenda.ts (leitura)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useLeaveWorkflow.test.tsx src/hooks/__tests__/useAgenda.test.tsx` → passa
  - [ ] `rg -l "hooks/useLeaveWorkflow|hooks/useAgenda" src -g '*.test.*' | wc -l` → 2 ou mais
  - [ ] `npx vitest run src/hooks/__tests__/useAgenda.test.tsx` 3 vezes seguidas → passa nas 3 (sem depender da data do dia)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-022, TS-028 → resolvido (E167)
- **Evidência a anexar:** Saída do vitest com os casos novos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E168. Testar o cadastro da organização

- **Rastreio:** TS-023
- **Onda / ordem:** Onda 7 · depois de E057 · paralelizável com E166, E167, E169
- **Objetivo de negócio:** Cadastro de departamentos, cargos, locais e vínculos fica protegido por teste: gravar ou apagar errado passa a reprovar no CI.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/hooks/useOrganization.ts não monta árvore: são 5 listas de cadastro (:55-123) e dois mutadores genéricos (:143-180). Nenhum teste o importa. src/pages/__tests__/Organizacao.test.tsx tem 1 caso. A PR #86 testa só a aba de Configurações, que é outra unidade.
- **Escopo, fazer:**
  1. Criar src/hooks/__tests__/useOrganization.test.tsx: cada lista consulta a tabela certa, devolve [] quando vazia e repassa o erro do banco.
  2. Testar useOrgUpsert: com id chama update e eq por id; sem id chama insert; sucesso invalida a lista da tabela. Testar useOrgDelete por id.
  3. Em Organizacao.test.tsx, acrescentar 1 caso: sem departamentos, a aba mostra o texto de vazio de Organizacao.tsx:196.
- **Escopo, NÃO fazer:** Não criar tela nem lógica de organograma: o hook não tem árvore. Não tocar no que a PR #86 entrega.
- **Arquivos/objetos esperados:** src/hooks/__tests__/useOrganization.test.tsx (novo); src/pages/__tests__/Organizacao.test.tsx; src/hooks/useOrganization.ts (leitura); src/pages/Organizacao.tsx (leitura)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useOrganization.test.tsx src/pages/__tests__/Organizacao.test.tsx` → passa
  - [ ] `rg -c "it\(" src/pages/__tests__/Organizacao.test.tsx` → 2 ou mais
  - [ ] `rg -l "hooks/useOrganization" src -g '*.test.*' | wc -l` → 1 ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-023 → resolvido (E168)
- **Evidência a anexar:** Saída do vitest com os casos novos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
