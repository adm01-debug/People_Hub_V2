# Onda 1: etapas E026 a E032

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 1: Fechar o que expõe o sistema e o que já quebra para o colaborador: acesso indevido, permissões do banco e telas que falham sem avisar.

### E026. Diferenciar erro de leitura da configuração de ponto de ausência de configuração

- **Rastreio:** HK-024
- **Onda / ordem:** Onda 1 · depois de E025 · paralelizável com E024, E027, E028
- **Objetivo de negócio:** Quando a configuração de ponto não carrega, o colaborador é avisado e o sistema não age como se ela não existisse.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/ponto/useTimeConfiguration.ts:51-52` devolve vazio quando a leitura falha, e quem chama aplica os padrões em silêncio (`docs/estado/02-hooks-e-logica.md:118`). O efeito prático foi omitido no documento público e enviado ao dono em privado; reconfirmar antes de mexer.
- **Escopo, fazer:**
  1. Fazer a leitura da configuração distinguir três estados: carregada, inexistente e erro.
  2. Em erro, manter a regra mais restritiva em quem consome a configuração e mostrar aviso com opção de tentar de novo.
  3. Teste: leitura com erro não cai nos padrões e mostra o aviso; ausência de configuração segue como hoje.
- **Escopo, NÃO fazer:** Não mudar o comportamento de quando a configuração realmente não existe. Não descrever o efeito em texto público.
- **Arquivos/objetos esperados:** src/hooks/ponto/useTimeConfiguration.ts; os caminhos informados pelo dono (consumidores da configuração)
- **Checklist de conclusão:**
  - [ ] `rg -n 'if \(error\) return null' src/hooks/ponto/useTimeConfiguration.ts` → 0 ocorrências
  - [ ] `npx vitest run <teste novo do hook>` → passa nos 3 estados (carregada, inexistente, erro)
  - [ ] Dono confirma por escrito que o efeito descrito em privado no item HK-024 não ocorre mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-024 → resolvido (E026)
- **Evidência a anexar:** Saída do teste e confirmação do dono.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E027. Não tratar falha ao carregar perfil e papéis como usuário sem papel

- **Rastreio:** HK-003
- **Onda / ordem:** Onda 1 · paralelizável com E025, E026, E029 · sequencial com E024 (mesmo arquivo)
- **Objetivo de negócio:** Uma falha passageira ao entrar deixa de fazer o gestor ou o RH parecer um usuário sem permissões.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useAuth.tsx:37-53` lê perfil, e-mail e papéis sem olhar o erro das 3 consultas; se uma falha, o usuário fica sem perfil ou sem papel, sem aviso. O arquivo está igual ao auditado. Já existe `src/hooks/__tests__/useAuth.test.tsx`.
- **Escopo, fazer:**
  1. Ler o erro das 3 respostas; em erro, registrar no logger e não gravar a lista de papéis como vazia.
  2. Expor um estado de erro de carregamento e uma ação de tentar de novo.
  3. Mostrar ao usuário um aviso com o botão Tentar de novo no lugar da tela sem permissões.
  4. Acrescentar ao teste existente os casos: erro em papéis, erro em perfil e nova tentativa com sucesso.
- **Escopo, NÃO fazer:** Não mudar quais papéis existem nem as regras de acesso. A espera dos papéis depois do login é a E028.
- **Arquivos/objetos esperados:** src/hooks/useAuth.tsx; src/hooks/__tests__/useAuth.test.tsx; src/components/auth/ProtectedRoute.tsx (⚠ confirmar onde exibir o aviso)
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useAuth.test.tsx` → passa, com o caso de erro em `user_roles` que não zera os papéis
  - [ ] Em produção, bloqueando no navegador o pedido de `user_roles` ao entrar → aparece o aviso com Tentar de novo (evidência: captura)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-003 → resolvido (E027)
- **Evidência a anexar:** Saída do teste e captura do aviso.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E028. Fazer a proteção por papel esperar os papéis carregarem depois do login

- **Rastreio:** UI-002
- **Onda / ordem:** Onda 1 · depois de E027 · paralelizável com E026, E029, E030 · sequencial com E024 (mesmo arquivo)
- **Objetivo de negócio:** O administrador deixa de receber "Acesso negado" indevido ao abrir uma tela restrita logo depois de entrar.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/components/auth/ProtectedRoute.tsx:17,39` consulta o papel assim que `loading` termina. Em `src/hooks/useAuth.tsx:56-60` o evento de login carrega os papéis depois, sem religar `loading`; só a abertura do app espera (`:67-71`). O efeito em uso real não foi testado.
- **Escopo, fazer:**
  1. No evento de login, manter o estado de carregamento, ou uma marca de papéis carregados, até perfil e papéis chegarem.
  2. Fazer a proteção por papel esperar essa marca antes de negar o acesso.
  3. Teste: login seguido de rota restrita a admin não redireciona nem mostra "Acesso negado" enquanto os papéis carregam.
- **Escopo, NÃO fazer:** Não alterar a lista de rotas restritas. Fazer depois da E027, pois é o mesmo arquivo.
- **Arquivos/objetos esperados:** src/hooks/useAuth.tsx; src/components/auth/ProtectedRoute.tsx; src/hooks/__tests__/useAuth.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/hooks/__tests__/useAuth.test.tsx` → passa o caso de login seguido de rota de admin sem acesso negado
  - [ ] Em produção, administrador: sair, entrar e abrir `/admin/feature-flags` → a tela abre sem aviso de acesso negado (evidência: gravação)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-002 → resolvido (E028)
- **Evidência a anexar:** Saída do teste e gravação do login seguido da tela restrita.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E029. Tirar de produção a página de demonstração de acessibilidade

- **Rastreio:** PR-010, UI-021
- **Onda / ordem:** Onda 1 · paralelizável com E027, E028, E030
- **Objetivo de negócio:** Uma página interna de teste deixa de estar acessível aos colaboradores em produção.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D27
- **Contexto mínimo:** `src/App.tsx:122` registra `/demo/feedback-announce` para qualquer usuário logado, sem o layout do app. `src/pages/DemoFeedbackAnnounce.tsx` é ferramenta de teste de leitor de tela. Decisão D27: sem resposta do dono, vale a opção (A), só em desenvolvimento.
- **Escopo, fazer:**
  1. Registrar a rota só quando `import.meta.env.DEV` for verdadeiro (opção A de D27).
  2. Se o dono escolher (B): manter a rota e restringi-la a admin, como as rotas vizinhas de `/admin`.
  3. Ajustar `src/test/regressions/routes-smoke.test.tsx` se ele depender desta rota (⚠ confirmar na execução).
- **Escopo, NÃO fazer:** Não apagar a página nem os testes de acessibilidade que a usam. Não mexer em outras rotas.
- **Arquivos/objetos esperados:** src/App.tsx; src/pages/DemoFeedbackAnnounce.tsx (só leitura); src/test/regressions/routes-smoke.test.tsx (⚠ confirmar)
- **Checklist de conclusão:**
  - [ ] `npm run build` seguido de `rg -l 'feedback-announce' dist` → 0 arquivos (⚠ confirmar que o empacotador retira a rota)
  - [ ] Em produção, usuário logado abre `/demo/feedback-announce` → página de não encontrado (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-010, UI-021 → resolvido (E029)
- **Evidência a anexar:** Captura da página de não encontrado em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E030. Não levar quem não é administrador a uma tela proibida pela bolinha de status

- **Rastreio:** UI-013
- **Onda / ordem:** Onda 1 · paralelizável com E027, E028, E029
- **Objetivo de negócio:** Colaboradores e gestores deixam de ser levados a "Acesso negado" ao clicar no indicador de conexão do cabeçalho.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/components/layout/RealtimeStatusDot.tsx:86-87` é um link para `/status`, e `AppHeader.tsx:233` o mostra a todos. Hoje `/status` e `/realtime-status` são só de admin (`src/App.tsx:118,120`); para os demais o clique nega o acesso e volta ao início.
- **Escopo, fazer:**
  1. Renderizar o indicador como link só para quem tem papel admin.
  2. Para os demais, mostrar o mesmo indicador sem link e sem "Clique para ver detalhes" no rótulo acessível.
  3. Teste de renderização nos dois casos: admin tem link para `/status`; colaborador não tem link.
- **Escopo, NÃO fazer:** Não mudar as rotas `/status` e `/realtime-status` nem a lógica de conexão do indicador.
- **Arquivos/objetos esperados:** src/components/layout/RealtimeStatusDot.tsx; teste novo do indicador (⚠ confirmar o local)
- **Checklist de conclusão:**
  - [ ] `npx vitest run <teste novo do indicador>` → passa: colaborador sem elemento de link; admin com link para `/status`
  - [ ] Em produção, colaborador: o indicador do cabeçalho aparece e não é clicável (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-013 → resolvido (E030)
- **Evidência a anexar:** Saída do teste e captura do cabeçalho visto por um colaborador.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E031. Aplicar em produção as demais migrations aprovadas da onda (canal de opiniões, anonimato, engajamento, administrador)

- **Rastreio:** RM-021, RM-027, RM-028, DB-004, EA-059, DB-018
- **Onda / ordem:** Onda 1 · depois de E017, E019, E021, E011 · sequencial com E008, E012 (mesmo arquivo)
- **Objetivo de negócio:** As correções do canal de opiniões, do anonimato, do engajamento e do administrador passam a valer em produção.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** As migrations de E017, E019, E021 e, se D17 mandar, E011 só valem depois de aplicadas no banco oficial, à mão, pelo dono (`docs/agentes/banco.md`). Não há registro confiável de migrations aplicadas; a E005 dá o ponto de partida.
- **Escopo, fazer:**
  1. Registrar o estado anterior de cada objeto alterado (definição atual das consultas e policies) e o backup.
  2. Com uma aprovação registrada por migration, aplicar na ordem: E017, E019, E021 e E011 (se houver).
  3. Depois de cada uma, rodar em produção a conferência da própria etapa antes de seguir para a próxima.
  4. Registrar em `docs/agentes/banco.md` a data e o nome de cada migration aplicada.
- **Escopo, NÃO fazer:** Não aplicar em bloco sem conferir uma a uma. Não aplicar migration sem aprovação registrada nem fora desta lista.
- **Arquivos/objetos esperados:** as migrations novas de E017, E019, E021 e E011; docs/agentes/banco.md
- **Checklist de conclusão:**
  - [ ] Produção: `SELECT count(*) FROM pg_policies WHERE tablename LIKE 'opinion_channel%'` → igual ao do descartável da E017, e 0 com `manager`
  - [ ] Produção: definição das consultas de E019 e E021 lida no catálogo → idêntica à das migrations aprovadas
  - [ ] Se a E011 retirou o papel: `SELECT count(*) FROM public.user_roles WHERE role='admin'` → 1 ou mais, e o dono confirma seu acesso
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: RM-021, RM-027, RM-028, DB-004, EA-059, DB-018 → resolvido (E031)
- **Evidência a anexar:** Aprovações por migration, estado anterior registrado e saída das conferências.
- **Rollback:** Aplicar as migrations inversas na ordem contrária ou restaurar o estado anterior registrado.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E032. Verificação da Onda 1 em produção

- **Rastreio:** EA-002, CN-006, HK-023, RM-022, UI-012
- **Onda / ordem:** Onda 1 · depois de E015, E031, E006, E025, E018, E024, E028, E008, E009
- **Objetivo de negócio:** O dono recebe a prova de que as correções urgentes de acesso, ponto, objetivos e opiniões funcionam em produção.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 1. Confere em produção, com contas de teste de cada papel, o que as etapas E006 a E031 entregaram. Não corrige nada: o que falhar volta para a etapa de origem.
- **Escopo, fazer:**
  1. Usuário comum: abrir Painel e Clima sem erro de permissão; cadastrar objetivo de um trimestre de 2027; enviar uma opinião.
  2. Usuário comum: com a rede cortada, registrar ponto e ver o aviso. Administrador: abrir Configurações, aba Auditoria.
  3. Conta de teste com segundo fator: entrar e confirmar que o código é pedido. Conferir o fechamento de E008 e E009.
  4. Fluxo: tudo passou → fechar a Onda 1 e seguir para a Onda 2. Algo falhou → reabrir a etapa de origem e avisar o dono.
- **Escopo, NÃO fazer:** Não corrigir nada nesta etapa. Não usar contas de pessoas reais nem deixar dados de teste sem marcar.
- **Arquivos/objetos esperados:** nenhum arquivo do repositório é alterado
- **Checklist de conclusão:**
  - [ ] Roteiro de 7 passos executado em produção → tabela passo × passou ou falhou, com uma captura de tela por passo
  - [ ] `SELECT has_function_privilege('authenticated','public.has_role(uuid, app_role)','EXECUTE')` em produção → true
  - [ ] Objetivo de teste de 2027 e opinião de teste criados no roteiro → removidos ou marcados como teste ao final (registro)
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-002, CN-006, HK-023, RM-022, UI-012 → em andamento
- **Evidência a anexar:** Tabela do roteiro com 7 capturas e a lista de etapas reabertas, se houver.
- **Rollback:** Não se aplica: só leitura, exceto os dados de teste, que são apagados ao final.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
