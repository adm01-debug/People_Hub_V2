# Onda 1: etapas E019 a E025

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 1: Fechar o que expõe o sistema e o que já quebra para o colaborador: acesso indevido, permissões do banco e telas que falham sem avisar.

### E019. Garantir o mínimo de respondentes nos indicadores de risco e de liderança

- **Rastreio:** RM-027, RM-028
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E017, E018, E020
- **Objetivo de negócio:** Nenhum indicador de risco ou de liderança aparece quando poucas pessoas responderam, preservando o anonimato.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O roteiro de Engajamento (`.lovable/plan.md`) exige um mínimo de respondentes antes de mostrar qualquer número. Dois indicadores não garantem esse mínimo. Detalhe técnico omitido no documento público, enviado ao dono em privado; reconfirmar antes de mexer.
- **Escopo, fazer:**
  1. Receber do dono a especificação privada e reconfirmar os dois cálculos no código de hoje.
  2. Migration nova e idempotente: piso fixo de 3 respondentes nos dois indicadores; abaixo disso não devolve número.
  3. Aplicar o mesmo piso em todo ponto de entrada indicado pelo dono na especificação privada.
  4. Validar em Postgres descartável com grupos de 2 e de 3 respondentes e pedir a aprovação do dono (aplicação na E031).
- **Escopo, NÃO fazer:** Não mudar fórmulas além do piso de respondentes. No texto da PR, descrever só a correção.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono
- **Checklist de conclusão:**
  - [ ] Descartável: grupo com 2 respondentes → os dois indicadores não devolvem valor numérico para o grupo
  - [ ] Descartável: grupo com 3 respondentes → os dois indicadores devolvem valor
  - [ ] Dono confirma por escrito que os itens RM-027 e RM-028 foram tratados em todos os pontos de entrada
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E031
  - [ ] Inventário atualizado: RM-027, RM-028 → em andamento
- **Evidência a anexar:** Número da PR, saída dos 2 testes e a confirmação do dono.
- **Rollback:** Migration inversa: restaurar a definição anterior das duas consultas.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E020. Parar de enviar o nome do gestor ao serviço externo de IA

- **Rastreio:** RM-029
- **Onda / ordem:** Onda 1 · paralelizável com E018, E019, E021
- **Objetivo de negócio:** O nome dos gestores deixa de sair da empresa para um serviço externo de inteligência artificial.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O roteiro de Engajamento (`.lovable/plan.md`) diz que nenhum dado individual identificável entra no pedido à IA. Uma função de servidor não cumpre isso. Detalhe técnico omitido no documento público, enviado ao dono em privado; reconfirmar antes de mexer.
- **Escopo, fazer:**
  1. Receber do dono a especificação privada e reconfirmar no código de hoje o que é enviado ao serviço externo.
  2. Trocar o nome por um rótulo neutro por gestor antes do envio e recompor o nome no servidor, depois da resposta.
  3. Ajustar o formato de resposta pedido à IA para usar o rótulo e publicar a função.
- **Escopo, NÃO fazer:** Não enviar identificador interno no lugar do nome. Não mudar o texto das análises nem outros indicadores.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono
- **Checklist de conclusão:**
  - [ ] Teste da função com o serviço externo simulado: o corpo enviado não contém nenhum nome de gestor da entrada → 0 ocorrências
  - [ ] Mesma chamada: a resposta devolvida à tela traz o nome correto de cada gestor
  - [ ] Dono confirma por escrito que o item RM-029 foi tratado
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: RM-029 → resolvido (E020)
- **Evidência a anexar:** Número da PR, saída do teste com o serviço simulado e confirmação do dono.
- **Rollback:** Reverter a PR e republicar a versão anterior da função.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E021. Definir quem pode ver os resultados agregados de engajamento e aplicar a regra na consulta

- **Rastreio:** DB-004
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E019, E020, E022
- **Objetivo de negócio:** Os resultados agregados de engajamento passam a ser vistos só por quem o dono definir.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D18
- **Contexto mínimo:** A auditoria classificou a consulta de resultados de engajamento como risco médio, sem dizer quem pode chamá-la (`docs/estado/07-banco-de-dados-declarado.md`). Detalhe técnico omitido no documento público, enviado ao dono em privado; reconfirmar antes de mexer. Decisão D18.
- **Escopo, fazer:**
  1. Condição: decisão D18 registrada para os resultados agregados de engajamento.
  2. Receber do dono a especificação privada e reconfirmar no código de hoje.
  3. Migration nova e idempotente: aplica na consulta a checagem de papel das consultas vizinhas de Clima, conforme D18.
  4. Se a tela de pilares ficar visível a quem perde o acesso, ocultá-la para esse papel. Validar no descartável (aplicação na E031).
- **Escopo, NÃO fazer:** Não alterar o cálculo nem o mínimo de respondentes. Não mexer nas outras listas citadas em D18.
- **Arquivos/objetos esperados:** os caminhos informados pelo dono
- **Checklist de conclusão:**
  - [ ] Descartável: papel fora da regra de D18 chama a consulta → recusado; papel dentro da regra → recebe os resultados
  - [ ] Em produção, depois da E031: perfil fora da regra abre Clima → sem erro na tela e sem os resultados (evidência: captura)
  - [ ] Dono confirma por escrito que o item DB-004 foi tratado conforme D18
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E031
  - [ ] Inventário atualizado: DB-004 → em andamento
- **Evidência a anexar:** Decisão D18, número da PR e saída do teste com os 3 papéis.
- **Rollback:** Migration inversa: restaurar a definição anterior da consulta.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E022. Exigir credencial de agendador na função de lembrete de ponto

- **Rastreio:** BE-003, EA-094, AG-008, VM-009
- **Onda / ordem:** Onda 1 · depois de E004 · paralelizável com E020, E021, E023
- **Objetivo de negócio:** Os lembretes de ponto só disparam pelo agendador, e não por qualquer pessoa que descubra o endereço da função.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Na main, `supabase/functions/ponto-reminders/index.ts` não confere quem chama (`ESTADO_ATUAL.md`, decisão 3 do dono). A PR #82 acrescenta a checagem, com resposta 401 sem a credencial do agendador, e a migration `20270106100000_ponto_reminders_cron.sql`, que agenda a tarefa.
- **Escopo, fazer:**
  1. Ler a E004: registrar se já existe tarefa de lembrete de ponto em produção e se o segredo do agendador existe.
  2. Rever o diff da #82 (2 arquivos) sem escrever na branch. Pedir a aprovação do dono, pois há migration.
  3. Íntegra e aprovada: mergear e publicar a função. Já mergeada: fechar como resolvido por terceiros, com prova.
  4. Quebrada: avisar o dono e abrir PR própria só com a checagem. A migration do agendamento é aplicada na Onda 3.
- **Escopo, NÃO fazer:** Não aplicar a migration do agendamento nesta etapa. Não remover a função. Não registrar o valor do segredo.
- **Arquivos/objetos esperados:** supabase/functions/ponto-reminders/index.ts; supabase/migrations/20270106100000_ponto_reminders_cron.sql (da PR #82, só revisão)
- **Checklist de conclusão:**
  - [ ] POST à função publicada usando só a chave pública do site → status 401 e corpo com `Unauthorized`
  - [ ] `rg -n 'x-cron-secret' supabase/functions/ponto-reminders/index.ts` na main → 1 ou mais ocorrências
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: BE-003, EA-094, AG-008 → resolvido (E022)
- **Evidência a anexar:** Número do merge, aprovação do dono e saída da chamada com 401.
- **Rollback:** Reverter a PR e republicar a versão anterior da função.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E023. Declarar por função se o gateway exige login e validar a sessão nas duas funções de IA

- **Rastreio:** BE-021
- **Onda / ordem:** Onda 1 · depois de E004 · paralelizável com E021, E022, E024
- **Objetivo de negócio:** Fica declarado, função por função, quem pode chamar o servidor, e as funções de IA só atendem usuário com sessão válida.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/estado/08-backend-ci-e-documentacao.md:99-102` registra que o `supabase/config.toml` não declara `verify_jwt` por função e que o valor efetivo não foi verificado. O detalhe das funções afetadas foi omitido no documento público; reconfirmar antes de mexer.
- **Escopo, fazer:**
  1. Ler na E004 o `verify_jwt` efetivo de cada função publicada.
  2. Declarar no `supabase/config.toml` um bloco por função com o valor lido, sem mudar o comportamento atual.
  3. Nas funções indicadas pelo dono em privado, validar a sessão de quem chama dentro do código e recusar com 401 quem não tem.
  4. Pedir a aprovação do dono e publicar as funções alteradas.
- **Escopo, NÃO fazer:** Não desligar `verify_jwt` de nenhuma função. Não tocar no bloco tratado na E008. Não mudar a lógica de IA.
- **Arquivos/objetos esperados:** supabase/config.toml; os caminhos informados pelo dono
- **Checklist de conclusão:**
  - [ ] `rg -c '^\[functions\.' supabase/config.toml` → igual ao número de pastas em `supabase/functions` depois da E008
  - [ ] Chamada às funções indicadas pelo dono só com a chave pública do site, sem sessão → status 401
  - [ ] Em produção, usuário logado usa as telas de IA de Clima e de Ponto → respondem como antes (evidência: capturas)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Função publicada em produção (data de atualização registrada)
  - [ ] Inventário atualizado: BE-021 → resolvido (E023)
- **Evidência a anexar:** Tabela função × valor declarado × valor lido no painel, e saída das chamadas.
- **Rollback:** Reverter a PR e republicar as versões anteriores das funções.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E024. Pedir o segundo fator no login de quem o ativou e permitir desativá-lo pela tela

- **Rastreio:** UI-012, LC-012
- **Onda / ordem:** Onda 1 · paralelizável com E022, E023, E025 · sequencial com E027, E028 (mesmo arquivo)
- **Objetivo de negócio:** Quem ativou o segundo fator passa a ser cobrado por ele ao entrar e consegue desativá-lo pela própria tela.
- **Tipo:** codigo-front · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D09
- **Contexto mínimo:** A ativação funciona desde a PR #47 (`src/components/configuracoes/SecurityTab.tsx:40,57`). Em `src/pages/Auth.tsx:83` o login usa só a senha, sem passo de segundo fator, e a tela não oferece desativar. Obrigatoriedade por papel e regra de senha dependem da decisão D09.
- **Escopo, fazer:**
  1. No login, depois da senha, verificar se a conta tem fator ativo e pedir o código antes de liberar o acesso.
  2. Na aba Segurança, oferecer Desativar para quem tem fator ativo, com confirmação.
  3. Testes: login com fator pede o código; código errado não entra; desativar remove o fator.
  4. Se D09 for (A): exigir o segundo fator de administradores e RH em PR separada, depois de validar em ambiente de teste.
- **Escopo, NÃO fazer:** Não tornar o segundo fator obrigatório sem a decisão D09. Não alterar a regra de senha no painel sem o dono.
- **Arquivos/objetos esperados:** src/pages/Auth.tsx; src/components/configuracoes/SecurityTab.tsx; src/hooks/useAuth.tsx (⚠ confirmar se o nível da sessão passa por aqui); src/components/auth/ProtectedRoute.tsx (⚠ confirmar)
- **Checklist de conclusão:**
  - [ ] `rg -n 'mfa\.' src/pages/Auth.tsx src/hooks/useAuth.tsx` → 1 ou mais ocorrências (⚠ confirmar o nome da chamada na execução)
  - [ ] `npx vitest run <testes novos do login e da aba Segurança>` → passam os 3 casos do passo 3
  - [ ] Em produção, conta de teste com fator ativo: senha correta → pede o código; sem ele não chega ao Painel (evidência: gravação)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-012, LC-012 → resolvido (E024)
- **Evidência a anexar:** Saída dos testes e gravação do login com segundo fator em conta de teste.
- **Rollback:** Reverter a PR. Contas com fator ativo voltam a entrar só com a senha.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E025. Avisar o colaborador quando a batida de ponto não for registrada

- **Rastreio:** HK-023
- **Onda / ordem:** Onda 1 · paralelizável com E023, E024, E027
- **Objetivo de negócio:** O colaborador é avisado na hora quando a batida de ponto não foi registrada e pode tentar de novo.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em `src/hooks/ponto/usePonto.ts:126-127` a falha ao gravar a batida vai só para o console; em `:70-72` o erro ao carregar o histórico é ignorado. `src/pages/ponto/useGuardedPontoAction.ts` só avisa bloqueio de perímetro. O arquivo está igual ao auditado.
- **Escopo, fazer:**
  1. No tratamento de erro da batida, mostrar aviso destrutivo "Batida não registrada. Tente de novo." e devolver falha a quem chamou.
  2. No carregamento do histórico, guardar o erro e mostrar na lista um aviso com botão de tentar de novo.
  3. Teste do hook: inserção com erro dispara o aviso e não atualiza a última batida.
- **Escopo, NÃO fazer:** Não criar fila offline nem reenvio automático. Não mudar as regras de perímetro.
- **Arquivos/objetos esperados:** src/hooks/ponto/usePonto.ts; src/pages/Ponto.tsx; src/pages/ponto/HistoryTab.tsx (⚠ confirmar onde exibir o erro do histórico); src/hooks/ponto/__tests__/usePonto.test.ts (novo)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/ponto/__tests__` → passa, com o caso de inserção com erro mostrando o aviso
  - [ ] Em produção, com a rede cortada no navegador: registrar ponto → aparece o aviso de batida não registrada (evidência: captura)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-023 → resolvido (E025)
- **Evidência a anexar:** Saída do teste e captura do aviso com a rede cortada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
