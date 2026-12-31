# Onda 1: etapas E013 a E018

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 1: Fechar o que expõe o sistema e o que já quebra para o colaborador: acesso indevido, permissões do banco e telas que falham sem avisar.

### E013. Devolver a permissão de execução das funções usadas dentro das regras de acesso (has_role e auxiliares)

- **Rastreio:** EA-002, DB-011, EA-047, LC-011
- **Onda / ordem:** Onda 1 · depois de E003 · paralelizável com E011, E012, E014
- **Objetivo de negócio:** Usuários logados voltam a ler e gravar seus dados, porque as regras de acesso conseguem executar as funções de que dependem.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `supabase/migrations/20260723153721_0470eb19-a51b-4fdb-a5a8-f4b319d0a58c.sql:4-8` revoga de `authenticated` a execução de `has_role`, `is_manager_of`, `is_profile_related`, `get_my_manager_id` e `log_security_event`. Nenhuma migration nem PR devolve. É o risco crítico nº 1 do `ESTADO_ATUAL.md`.
- **Escopo, fazer:**
  1. Ler o resultado da E003. Se produção já tem a permissão, a migration só versiona esse estado.
  2. Migration nova e idempotente: GRANT EXECUTE a `authenticated` das 4 funções usadas em policies. `anon` continua sem.
  3. `log_security_event`: conceder só se algum chamador rodar com o direito do usuário (⚠ confirmar na execução); senão manter revogada.
  4. Validar em Postgres descartável com uma tabela com RLS que use `has_role` e pedir a aprovação do dono (aplicação na E015).
- **Escopo, NÃO fazer:** Não editar a migration antiga. Não conceder a `anon` nem a `PUBLIC`. Não alterar o corpo das funções.
- **Arquivos/objetos esperados:** supabase/migrations/<nova>_grant_rls_helpers.sql; supabase/migrations/20260723153721_0470eb19-a51b-4fdb-a5a8-f4b319d0a58c.sql (só leitura); supabase/migrations/20270105090000_lgpd_own_audit_rpc.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] Descartável, como `authenticated`: `SELECT count(*)` em tabela com policy `has_role(auth.uid(),'admin')` → número, sem `permission denied`
  - [ ] `has_function_privilege('anon','public.has_role(uuid, app_role)','EXECUTE')` no descartável → false
  - [ ] `rg -n "log_security_event" supabase/migrations` → cada chamador classificado (definer ou invoker) e a decisão registrada na PR
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E015
  - [ ] Inventário atualizado: EA-047, LC-011 → resolvido (E013)
- **Evidência a anexar:** Número da PR, saída das consultas no descartável e a decisão sobre `log_security_event`.
- **Rollback:** Migration inversa: REVOKE EXECUTE das funções concedidas, de `authenticated`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E014. Devolver a permissão de execução das 18 consultas das telas de Auditoria do administrador

- **Rastreio:** EA-005, HK-028, DB-014, AP-039
- **Onda / ordem:** Onda 1 · depois de E003 · paralelizável com E011, E012, E013
- **Objetivo de negócio:** O administrador volta a abrir as telas de Auditoria: tarefas agendadas, limpeza, limites, banco e log de segurança.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** 18 consultas chamadas por `src/hooks/useCronJobs.ts`, `useCleanupDiagnostics.ts`, `useSecurityAuditLog.ts` e vizinhos terminam revogadas em `20260514211540_*.sql`, `20260514211556_*.sql` e `20260723153615_*.sql`. Nenhuma PR cobre. O item DB-014 tem um ponto a reconfirmar em privado.
- **Escopo, fazer:**
  1. Ler a E003. Listar as 18 funções com assinatura e conferir, uma a uma, que o corpo recusa quem não é admin.
  2. Antes de conceder a listagem de tarefas agendadas: reconfirmar com o dono o que ela devolve ao navegador (DB-014, em privado).
  3. Migration nova e idempotente: GRANT EXECUTE das aprovadas a `authenticated`. Função sem checagem interna fica de fora e é relatada.
  4. Validar em Postgres descartável e pedir a aprovação do dono. A aplicação em produção é a E015.
- **Escopo, NÃO fazer:** Não conceder a `anon`. Não reescrever as funções nesta etapa. Não conceder função que não cheque admin por dentro.
- **Arquivos/objetos esperados:** supabase/migrations/<nova>_grant_admin_audit_rpcs.sql; supabase/migrations/20260514211540_38d93f60-1eab-41aa-92a5-0269e0aed4a7.sql (só leitura); supabase/migrations/20260514211556_0f53f326-9a44-443a-b2e3-9b5d0219dbf3.sql (só leitura); supabase/migrations/20260723153615_5a195ae0-1962-436d-8021-77f71a33a4d6.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] Tabela na PR com 18 linhas: função × assinatura × linha da checagem de admin no corpo × concedida (sim ou não)
  - [ ] Descartável, `authenticated` sem papel admin: `SELECT * FROM public.get_db_storage_stats()` → erro `forbidden` da própria função
  - [ ] Dono confirma por escrito o tratamento do ponto privado do item DB-014 antes do merge
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E015
  - [ ] Inventário atualizado: EA-005, HK-028, DB-014, AP-039 → em andamento
- **Evidência a anexar:** Tabela das 18 funções, saída do descartável e a confirmação do dono.
- **Rollback:** Migration inversa: REVOKE EXECUTE das funções concedidas, de `authenticated`.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E015. Aplicar em produção as permissões aprovadas e conferir com usuário comum e com administrador

- **Rastreio:** EA-002, EA-003, EA-004, EA-005, DB-011, DB-013, DB-014, DB-016, VB-002, HK-027, HK-028, AP-039, CN-017
- **Onda / ordem:** Onda 1 · depois de E012, E013, E014
- **Objetivo de negócio:** Clima, notificações e Auditoria voltam a funcionar em produção para quem deve ter acesso.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** As migrations de E012, E013 e E014 só valem depois de aplicadas no banco oficial, o que o dono faz à mão (`docs/agentes/banco.md`). Esta etapa aplica as aprovadas, em ordem, e confere com dois perfis.
- **Escopo, fazer:**
  1. Registrar o estado anterior: o resultado da E003 para as funções envolvidas.
  2. Com aprovação registrada por migration, aplicar na ordem: E013 (regras de acesso), E012 (Clima e notificação), E014 (Auditoria).
  3. Repetir a consulta da E003 e abrir Clima e Auditoria com usuário comum e com administrador.
  4. Atualizar em `docs/estado/11-verificacao-banco.md` o número de funções sem permissão, com data.
- **Escopo, NÃO fazer:** Não aplicar migration sem aprovação registrada nem fora das 3 etapas. Não apagar dados (isso é a E016).
- **Arquivos/objetos esperados:** as migrations novas de E012, E013 e E014; docs/estado/11-verificacao-banco.md
- **Checklist de conclusão:**
  - [ ] Produção: `SELECT has_function_privilege('authenticated','public.has_role(uuid, app_role)','EXECUTE')` → true
  - [ ] Produção, usuário comum: abrir o Painel e Clima → sem erro de permissão no log de rede (evidência: captura e log de rede)
  - [ ] Produção, administrador: Configurações, aba Auditoria → as listas carregam; usuário comum não vê a aba (evidência: 2 capturas)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: EA-002, EA-003, EA-004, EA-005, DB-011, DB-013, DB-014, DB-016, VB-002, HK-027, HK-028, AP-039, CN-017 → resolvido (E015)
- **Evidência a anexar:** Aprovações por migration, saída da consulta repetida e capturas dos dois perfis.
- **Rollback:** Aplicar as migrations inversas de E014, E012 e E013, nessa ordem.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E016. Se o gatilho de dados fictícios já disparou em produção: remover as contas e os dados de demonstração

- **Rastreio:** DB-017
- **Onda / ordem:** Onda 1 · depois de E005, E015 · paralelizável com E017, E018, E019
- **Objetivo de negócio:** O sistema deixa de exibir pessoas e resultados fictícios misturados aos dados reais da empresa.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D17
- **Contexto mínimo:** `seed_first_user_data` (`20260418164747_*.sql`) cria duas contas de demonstração sem senha e feedbacks, objetivos e uma pesquisa com respostas simuladas quando há um único perfil (achado 5 de `docs/estado/07`). A E005 diz se o gatilho disparou em produção.
- **Escopo, fazer:**
  1. Condição: a E005 contou perfis marcados `(demo)` maior que zero. Se contou zero, fechar como não se aplica.
  2. Listar, só por tipo e contagem, o que será removido: contas de demonstração e os registros criados pelo gatilho.
  3. Obter a aprovação escrita do dono para a lista (D17) e registrar o backup feito antes.
  4. Remover em transação única, na ordem das dependências, e repetir as contagens.
- **Escopo, NÃO fazer:** Não remover registro que não venha do gatilho. Não executar sem backup registrado e sem a lista aprovada.
- **Arquivos/objetos esperados:** supabase/migrations/20260418164747_570f4ded-a057-40a4-800a-371ef9156620.sql (só leitura); roteiro SQL de remoção aprovado pelo dono (fora do repositório)
- **Checklist de conclusão:**
  - [ ] Antes: `SELECT count(*) FROM public.profiles WHERE full_name LIKE '%(demo)%'` → número igual ao da lista aprovada
  - [ ] Depois: a mesma consulta → 0, e a contagem dos demais perfis igual à de antes
  - [ ] Em produção: lista de colaboradores e resultados de Clima → nenhum nome com `(demo)` (evidência: captura de tela)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: DB-017 → resolvido (E016)
- **Evidência a anexar:** Lista aprovada, registro do backup e contagens de antes e depois.
- **Rollback:** Restaurar do backup registrado antes da remoção.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E017. Corrigir o papel inexistente usado nas regras do canal de opiniões

- **Rastreio:** RM-021
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E014, E016, E019
- **Objetivo de negócio:** As regras do canal de opiniões passam a citar só papéis que existem, e o canal pode ser criado e moderado sem erro.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D22
- **Contexto mínimo:** `supabase/migrations/20260728160000_5e9c1d74-3a82-4f6b-9c15-8d2e7a04b3cf.sql:93,136,146-147,158,167` usa o papel `manager`; o enum `app_role` só tem admin, gestor e colaborador (`20260418012306_*.sql:2`). Não foi executada em banco; não se sabe se produção a tem. Decisão D22.
- **Escopo, fazer:**
  1. Aplicar a migration do canal em Postgres descartável e registrar se falha; ler na E005 se produção tem as 3 tabelas do canal.
  2. Migration nova e idempotente: recria as policies e a função de conversão sem `manager` (D22: só admin, ou admin e gestor).
  3. Se a antiga falha inteira: a nova também cria tabelas e função de envio com IF NOT EXISTS (⚠ confirmar na execução).
  4. Validar no descartável e pedir a aprovação do dono. A aplicação em produção é a E031.
- **Escopo, NÃO fazer:** Não editar a migration antiga. Não criar o papel `manager` no enum. Não mudar a regra de anonimato do canal.
- **Arquivos/objetos esperados:** supabase/migrations/<nova>_opinion_channel_fix_role.sql; supabase/migrations/20260728160000_5e9c1d74-3a82-4f6b-9c15-8d2e7a04b3cf.sql (só leitura)
- **Checklist de conclusão:**
  - [ ] `rg -n "'manager'" supabase/migrations/<nova>.sql` → 0 ocorrências
  - [ ] Descartável: `SELECT count(*) FROM pg_policies WHERE tablename LIKE 'opinion_channel%' AND (qual LIKE '%manager%' OR with_check LIKE '%manager%')` → 0
  - [ ] Descartável, usuário moderador conforme D22: `SELECT count(*) FROM public.opinion_channel_messages` → número, sem erro de enum
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E031
  - [ ] Inventário atualizado: RM-021 → em andamento
- **Evidência a anexar:** Número da PR, resultado da migration antiga no descartável e saída da validação.
- **Rollback:** Migration inversa: remover as policies e a função recriadas (e as tabelas, se a nova as criou).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E018. Mostrar a aba Opiniões ao colaborador, que hoje não tem onde enviar

- **Rastreio:** RM-022
- **Onda / ordem:** Onda 1 · depois de E017 · paralelizável com E016, E019, E020
- **Objetivo de negócio:** O colaborador passa a ter onde enviar sua opinião anônima; hoje só o administrador vê a aba.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/pages/Clima.tsx:168` e `:279-283` mostram o gatilho e o conteúdo da aba Opiniões só para admin. O formulário de envio fica dentro dela, em `OpinionChannelTab.tsx`, que já separa envio de moderação na linha 39. O envio só funciona com a E017 aplicada (E031).
- **Escopo, fazer:**
  1. Remover a condição de admin do gatilho e do conteúdo da aba Opiniões em `Clima.tsx`.
  2. Ajustar `canModerate` em `OpinionChannelTab.tsx:39` à decisão D22 registrada na E017.
  3. Teste de renderização: colaborador vê a aba e o botão de enviar, e não vê controles de moderação.
- **Escopo, NÃO fazer:** Não abrir ao colaborador as outras abas restritas de Clima. Não alterar regras do banco nesta etapa.
- **Arquivos/objetos esperados:** src/pages/Clima.tsx; src/components/clima/OpinionChannelTab.tsx; src/pages/__tests__/ (⚠ confirmar o local do teste)
- **Checklist de conclusão:**
  - [ ] `rg -n 'isAdmin && <TabsTrigger value="opinions"' src/pages/Clima.tsx` → 0 ocorrências
  - [ ] `npx vitest run <teste novo>` → passa: papel colaborador encontra a aba Opiniões e não encontra controles de moderação
  - [ ] Em produção, colaborador: Clima → a aba Opiniões aparece e abre o formulário (evidência: captura). O envio é conferido na E032
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: RM-022 → resolvido (E018)
- **Evidência a anexar:** Captura da aba vista por um colaborador e saída do teste.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
