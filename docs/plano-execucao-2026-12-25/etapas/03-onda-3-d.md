# Onda 3: etapas E086 a E092

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 3: Religar o que deveria rodar sozinho: lembretes, alertas, webhooks, API pública e avisos do pulso.

### E086. Remover a foto anterior quando o colaborador troca o avatar

- **Rastreio:** UI-026
- **Onda / ordem:** Onda 3 · paralelizável com E084, E085, E087
- **Objetivo de negócio:** Ao trocar a foto, a foto anterior do colaborador deixa de ficar guardada sem uso no armazenamento.
- **Tipo:** codigo-front · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** ProfileTab.tsx:45-60 sobe a foto nova em caminho novo (`upsert: false`) e grava profiles.avatar_url; nada remove a anterior (nenhum `remove(` no arquivo). A política que deixa o dono da pasta excluir existe em 20261230215000:47-58, ainda sem prova de aplicação em produção.
- **Escopo, fazer:**
  1. Guardar o avatar_url anterior antes do upload. Depois de gravar o novo com sucesso, remover o objeto anterior do bucket `avatars`.
  2. Remover só se o caminho anterior estiver na pasta do próprio usuário; falha na remoção não desfaz a troca nem mostra erro.
  3. Teste do componente com o cliente simulado: a troca chama `remove` com o caminho anterior; sem foto anterior, não chama.
- **Escopo, NÃO fazer:** Não apagar o que já acumulou no bucket (E188); não mudar política de acesso nem o limite de tamanho da foto.
- **Arquivos/objetos esperados:** src/components/configuracoes/ProfileTab.tsx; src/test/regressions/<novo teste>.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/<novo teste>.test.tsx` → passa
  - [ ] `rg -nF '.remove(' src/components/configuracoes/ProfileTab.tsx` → 1 ocorrência
  - [ ] Em produção: trocar a foto 2 vezes → o arquivo da 1ª troca não existe mais na pasta do usuário (evidência: listagem do bucket antes e depois)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: UI-026 → em andamento
- **Evidência a anexar:** Saída do teste e as duas listagens da pasta do usuário de teste no bucket.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E087. Salvar os favoritos ao fechar a aba usando a sessão do usuário

- **Rastreio:** HK-025
- **Onda / ordem:** Onda 3 · paralelizável com E085, E086, E088
- **Objetivo de negócio:** Os favoritos alterados logo antes de fechar a aba passam a ser salvos de verdade na conta do usuário.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** flushPushSync (serverSync.ts:187-225) envia, no fechamento da aba, só a chave pública: por sendBeacon na URL e, na reserva, como Bearer. A função replace_user_pinned só pode ser executada por usuário logado (20260514211523). Leitura estática: o envio tende a ser recusado. ⚠ confirmar na execução, em navegador.
- **Escopo, fazer:**
  1. Confirmar antes: em navegador logado, alterar um favorito e fechar a aba; registrar o status da chamada a replace_user_pinned.
  2. Guardar em memória o token da sessão no ouvinte de autenticação que já existe (serverSync.ts:347-352).
  3. No fechamento: fetch com keepalive e Authorization com o token da sessão; remover o ramo sendBeacon; sem token, não enviar.
  4. Ajustar src/test/regressions/pinned-pagehide-flush.test.ts ao novo contrato (hoje ele exige sendBeacon).
- **Escopo, NÃO fazer:** Não gravar o token em localStorage nem em URL; não mudar a sincronização normal nem a função do banco.
- **Arquivos/objetos esperados:** src/hooks/pinned/serverSync.ts; src/test/regressions/pinned-pagehide-flush.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -n 'sendBeacon' src/hooks/pinned/serverSync.ts` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/pinned-pagehide-flush.test.ts` → passa
  - [ ] Em produção: alterar um favorito, fechar a aba e reabrir → favorito mantido e chamada com status 2xx (evidência: log de rede preservado)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-025 → resolvido (E087)
- **Evidência a anexar:** Status da chamada antes e depois da correção, saída do rg e do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E088. Agrupar as recargas do Dashboard disparadas por eventos em tempo real

- **Rastreio:** HK-032
- **Onda / ordem:** Onda 3 · depois de E035 · paralelizável com E086, E087, E089
- **Objetivo de negócio:** O Dashboard deixa de recarregar tudo várias vezes seguidas quando chegam muitas alterações ao mesmo tempo.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useDashboard.ts:365-374 escuta 8 tabelas em um canal e, a cada evento, invalida a raiz do cache (linhas 397-407): cada escrita dispara de novo todas as consultas do Dashboard. O mesmo arquivo é alterado pela E035, por isso esta etapa vem depois dela.
- **Escopo, fazer:**
  1. No efeito do canal (useDashboard.ts:397-407), trocar a invalidação direta por uma agrupada: temporizador de 1 a 2 s reiniciado a cada evento.
  2. Cancelar o temporizador na limpeza do efeito.
  3. Teste com relógio simulado: 5 eventos em 1 s geram 1 invalidação; evento isolado gera 1 depois da espera.
- **Escopo, NÃO fazer:** Não mudar as consultas, as chaves de cache nem a lista de tabelas; não trocar por atualização periódica.
- **Arquivos/objetos esperados:** src/hooks/useDashboard.ts; src/test/regressions/<novo teste>.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/<novo teste>.test.tsx` → passa
  - [ ] Em produção: com o Dashboard aberto, fazer 3 alterações seguidas em outra aba → 1 rodada de consultas no log de rede, não 3 (evidência: captura)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-032 → resolvido (E088)
- **Evidência a anexar:** Saída do teste e captura do log de rede do Dashboard.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E089. Guardar na sessão a última análise de IA do ponto

- **Rastreio:** AP-025, AP-024
- **Onda / ordem:** Onda 3 · paralelizável com E087, E088, E090
- **Objetivo de negócio:** A análise de IA do ponto deixa de sumir quando o colaborador troca de aba dentro do sistema.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D34
- **Contexto mínimo:** AiInsightsCard.tsx:62 guarda a resposta só em estado do componente e handleGenerate (linhas 95-125) apenas chama setData: ao sair da aba ela some e é preciso gerar de novo, com novo custo. O cache de consultas do app não é limpo ao sair da conta, por isso a chave precisa levar o id do usuário.
- **Escopo, fazer:**
  1. Só com D34 = sem histórico. Guardar a última resposta no cache de consultas do app, em chave que inclui o id do usuário.
  2. Ao montar o cartão, ler dessa chave como valor inicial; gerar de novo substitui o valor guardado.
  3. Teste do componente: gerar, desmontar e montar de novo → a análise aparece sem nova chamada à função.
- **Escopo, NÃO fazer:** Não criar tabela nem histórico; não criar seletor de período (a janela segue em 30 dias); não usar localStorage.
- **Arquivos/objetos esperados:** src/components/ponto/AiInsightsCard.tsx; src/test/regressions/<novo teste>.test.tsx
- **Checklist de conclusão:**
  - [ ] `npx vitest run src/test/regressions/<novo teste>.test.tsx` → passa
  - [ ] Em produção: gerar a análise, ir a outra aba do Ponto e voltar → análise visível e nenhuma chamada nova a ponto-insights (evidência: log de rede)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: AP-025, AP-024 → resolvido (E089)
- **Evidência a anexar:** Saída do teste e log de rede mostrando uma única chamada à função.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E090. Abrir Integrações & API com menu e cabeçalho

- **Rastreio:** PR-015
- **Onda / ordem:** Onda 3 · depois de E075 · paralelizável com E087, E088, E089 · sequencial com E069, E070, E079, E084 (mesmo arquivo)
- **Objetivo de negócio:** O administrador abre Integrações & API com o menu e o cabeçalho do sistema, sem ficar preso numa página solta.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AdminIntegracoes.tsx:462-463 devolve um contêiner cru, sem AppLayout; a rota é /admin/integracoes (App.tsx:125). As outras páginas importam `AppLayout` de `@/components/layout` (ex.: Clima.tsx:7,107). A PR #81 altera o mesmo arquivo e não acrescenta o layout.
- **Escopo, fazer:**
  1. Fazer só depois de a E075 fechar (PR #81 mergeada ou descartada), para não gerar conflito no arquivo.
  2. Envolver o retorno de AdminIntegracoes em `<AppLayout>`, mantendo o conteúdo como está.
  3. Teste de contrato por leitura de fonte: o arquivo importa e usa AppLayout.
- **Escopo, NÃO fazer:** Não mexer nas abas, nos formulários nem na página de sinalizadores (E062).
- **Arquivos/objetos esperados:** src/pages/AdminIntegracoes.tsx; src/test/regressions/hardening-lote3-contracts.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -c 'AppLayout' src/pages/AdminIntegracoes.tsx` → 3 ou mais (import, abertura e fechamento)
  - [ ] Em produção, como administrador: abrir /admin/integracoes → menu lateral e cabeçalho visíveis (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: PR-015 → resolvido (E090)
- **Evidência a anexar:** Saída do rg e captura da página em produção.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E091. Aplicar em produção as demais migrations aprovadas da onda (pulso, tempo real, tokens)

- **Rastreio:** RM-007, LC-013, DB-010
- **Onda / ordem:** Onda 3 · depois de E082, E084, E081
- **Objetivo de negócio:** O aviso do pulso, a atualização em tempo real das análises e os tokens de API passam a valer em produção.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** As migrations das etapas E082 (aviso do pulso), E084 (tempo real de ai_insights) e E081 (tokens, só se a E080 registrou falha) estão na main e ainda não foram aplicadas. O dono aplica SQL em produção à mão. A E082 depende das permissões aplicadas na E015.
- **Escopo, fazer:**
  1. Pré-condição: aprovação do dono registrada para cada migration e E015 fechada. Registrar antes o corpo atual das funções que serão recriadas.
  2. Dono aplica na ordem dos timestamps: E081 (se existir), E082 e E084.
  3. Conferir com as consultas dos checks; pedir a regeração de types.ts se algum tipo mudar.
- **Escopo, NÃO fazer:** Não aplicar migration fora desta lista; não gerar rodada de pulso real nem criar token real só para testar.
- **Arquivos/objetos esperados:** nenhum arquivo novo (aplicação em produção das migrations das etapas E081, E082 e E084)
- **Checklist de conclusão:**
  - [ ] `select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'ai_insights'` → 1
  - [ ] `select pg_get_functiondef('public.generate_pulse_occurrence(uuid,boolean)'::regprocedure) ilike '%notif%'` → true
  - [ ] Se a E081 foi aplicada: `select pg_get_functiondef('public.verify_api_token(text)'::regprocedure) ilike '%.digest(%'` → true
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: RM-007, LC-013, DB-010 → resolvido (E091)
- **Evidência a anexar:** Saída das consultas antes e depois e o corpo anterior das funções recriadas.
- **Rollback:** Migrations inversas das etapas de origem, usando o corpo anterior registrado no passo 1.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E092. Verificação da Onda 3 em produção

- **Rastreio:** EA-093, EA-014, EA-068, RM-007
- **Onda / ordem:** Onda 3 · depois de E074, E076, E079, E091, E078
- **Objetivo de negócio:** O dono passa a ter prova de que avisos automáticos, webhooks e API pública funcionam em produção depois da onda.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 3. Depende das aplicações em produção (E074, E076, E091) e das correções de função (E078, E079). O erro da API pública não deve ser provocado em produção: a prova do 500 é o teste de contrato da E079. Notificação real só existe se houve evento real no período.
- **Escopo, fazer:**
  1. Rodar as consultas dos checks, só em leitura, e registrar por job a última execução e o resultado.
  2. Contar as notificações criadas desde a E074, por tipo, sem listar pessoas. Tipo sem evento no período fica registrado como sem evento.
  3. Conferir a entrega de teste da E076 e uma chamada à API pública com token de teste criado e revogado pelo dono.
  4. Fluxo: se tudo passar, fechar a onda; se algum job faltar ou falhar, reabrir a etapa de origem e avisar o dono.
- **Escopo, NÃO fazer:** Não corrigir nada aqui; não forçar notificação com dado falso; não provocar erro em produção; não copiar o comando dos jobs.
- **Arquivos/objetos esperados:** nenhum arquivo do repositório (leituras em produção)
- **Checklist de conclusão:**
  - [ ] `select j.jobname, count(*) filter (where d.status = 'succeeded') from cron.job j left join cron.job_run_details d using (jobid) group by 1` → todo job esperado com 1 ou mais
  - [ ] `select type, count(*) from notifications where created_at > '<data da E074>' group by 1` → contagem por tipo registrada
  - [ ] API pública: GET em /employees com o token de teste → 200 e `data` é lista; teste de contrato da E079 → passa
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-093, EA-014, EA-068, RM-007 → em andamento
- **Evidência a anexar:** Tabela job a job, contagem por tipo, captura da entrega de webhook e log da chamada à API.
- **Rollback:** Nada a desfazer (somente leitura); o token de teste é revogado pelo dono ao final.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
