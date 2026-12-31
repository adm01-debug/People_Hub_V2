# Onda 8: etapas E184 a E190

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 8: Limpar resíduos do banco com aprovação e corrigir a documentação que afirma o que não existe.

### E184. Rascunhar as regras de negócio do RH a partir do código para o dono validar

- **Rastreio:** AG-048
- **Onda / ordem:** Onda 8 · paralelizável com E182, E183, E185
- **Objetivo de negócio:** As regras de negócio do RH ficam escritas em rascunho para o dono validar, em vez de existirem só dentro do código.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D41
- **Contexto mínimo:** A pasta docs/contexto/regras/manual/ só tem o README e o modelo TEMPLATE-regras-de-negocio.md, com 9 seções em branco. O README da pasta diz que o arquivo regras.md entra no contexto dos agentes com prioridade máxima e nunca é sobrescrito.
- **Escopo, fazer:**
  1. Copiar o modelo para docs/contexto/regras/manual/regras.md e preencher as 9 seções a partir do código, citando arquivo e linha em cada regra.
  2. Cobrir pelo menos: papéis e o que cada um pode fazer, estados de pesquisa e de plano de ação, banco de horas e prazos de ausência.
  3. O que o código não diz vai para a seção 9 como pergunta e fica marcado A VALIDAR. Levar ao validador indicado na D41.
  4. Registrar no topo: rascunho gerado do código em <data>, ainda não validado.
- **Escopo, NÃO fazer:** Não inventar regra que o código não mostra, não citar nome de pessoa e não publicar como regra validada antes da resposta do dono.
- **Arquivos/objetos esperados:** docs/contexto/regras/manual/regras.md (novo); docs/contexto/regras/manual/TEMPLATE-regras-de-negocio.md (leitura); docs/contexto/regras/manual/README.md (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c "^## [1-9]\. " docs/contexto/regras/manual/regras.md` → 9
  - [ ] `rg -c "A VALIDAR" docs/contexto/regras/manual/regras.md` → 1 ou mais
  - [ ] `rg -c "(src|supabase)/[^ ]+:[0-9]+" docs/contexto/regras/manual/regras.md` → 10 ou mais (regras com arquivo e linha)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AG-048 → resolvido (E184)
- **Evidência a anexar:** Arquivo regras.md, registro do envio ao validador e número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E185. Remover as regras de armazenamento de arquivos que protegem espaços sem uso

- **Rastreio:** EA-046, VB-001, LC-010, LC-035
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E183, E184, E186
- **Objetivo de negócio:** O banco deixa de carregar regras de acesso para espaços de arquivo que nenhuma tela usa. O que sobra reflete o produto real.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D16
- **Contexto mínimo:** supabase/migrations/20260717115558_...sql:3-24 cria 8 regras de Storage para os espaços organization-docs e candidate-resumes. Nenhuma migration cria esses espaços e nenhum código os usa (só avatars, em ProfileTab.tsx:47-55). docs/estado/07-banco-de-dados-declarado.md:245 chama os dois espaços pelo nome errado.
- **Escopo, fazer:**
  1. Condição: D16 respondida com não. Com sim, manter as regras e fechar os itens como decididos.
  2. Ler o resultado da E005: os 2 espaços existem em produção? Têm arquivo? Se tiverem, parar e levar a contagem ao dono.
  3. Migration nova com DROP POLICY IF EXISTS das 8 regras em storage.objects, pelos nomes exatos das linhas 3 a 24 da migration original.
  4. Nota de errata em docs/estado/07-banco-de-dados-declarado.md:245 com os nomes reais dos dois espaços.
- **Escopo, NÃO fazer:** Não apagar espaço nem arquivo nesta etapa e não tocar nas 4 regras do espaço avatars.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp>_<uuid>.sql (novo); supabase/migrations/20260717115558_3c9363f8-09d2-45c5-a04b-32d35b706b9e.sql (leitura); docs/estado/07-banco-de-dados-declarado.md; ⚠ confirmar: se a base descartável tem o schema storage
- **Checklist de conclusão:**
  - [ ] Na base descartável, após a migration: `SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND policyname ~ '^(orgdocs|resumes) '` → 0
  - [ ] Na base descartável: `SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND policyname ILIKE '%avatar%'` → 4
  - [ ] `rg -c "organization-docs" docs/estado/07-banco-de-dados-declarado.md` → 1 ou mais
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E189
  - [ ] Inventário atualizado: VB-001, LC-035 → resolvido (E185)
- **Evidência a anexar:** Resultado da E005 para os 2 espaços, saída das consultas, aprovação do dono e número da PR.
- **Rollback:** Migration inversa: recriar as 8 regras com o texto das linhas 3 a 24 da migration original.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E186. Remover as funções de banco comprovadamente sem uso e a sobrecarga órfã

- **Rastreio:** EA-079, VM-015, VM-016, DB-022
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E184, E185, E187
- **Objetivo de negócio:** O banco deixa de carregar funções que ninguém consegue chamar, sem risco de derrubar regra de acesso que ainda depende de alguma.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D36
- **Contexto mínimo:** O doc 10 (:671-674) lista 5 funções sem uso. Duas ganharam uso depois: generate_due_pulse_occurrences tem agendamento (migration 20261229184500...:104) e enqueue_webhook é usada pela PR #81. Candidatas reais: get_current_shift, get_user_email e a versão de 2 parâmetros de get_security_audit_log.
- **Escopo, fazer:**
  1. Para cada candidata: `rg -n <nome> supabase src` só pode mostrar CREATE, GRANT, REVOKE e types.ts. Achou outro uso: tirar da lista.
  2. Com a E005: confirmar em pg_proc que a função existe e que get_security_audit_log tem 2 versões (a de 2 e a de 9 parâmetros).
  3. get_current_shift só entra se a D36 disser que turnos e escalas estão fora do produto.
  4. Migration nova com 1 DROP FUNCTION IF EXISTS por função, com a assinatura completa. Após aplicar, pedir a regeração de types.ts.
- **Escopo, NÃO fazer:** Não remover start_employee_onboarding, generate_due_pulse_occurrences, enqueue_webhook nem nada da lista de 38 do doc 10.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp>_<uuid>.sql (novo); supabase/migrations/20260421114449_89b3d49f-62b4-45ce-b465-56926dd4d9a5.sql (leitura); supabase/migrations/20260422003038_b426dc67-0399-47c7-9ecf-56ccf13f05e2.sql (leitura); docs/estado/10-verificacao-codigo-morto.md (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -n "get_user_email|get_current_shift" src supabase/functions -g '!types.ts'` → 0 ocorrências antes de escrever o DROP
  - [ ] Na base descartável, após a migration: `SELECT count(*) FROM pg_proc WHERE proname IN ('get_user_email','get_current_shift')` → 0
  - [ ] Na base descartável: `SELECT count(*) FROM pg_proc WHERE proname = 'get_security_audit_log'` → 1
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E189
  - [ ] Inventário atualizado: EA-079, VM-015, VM-016, DB-022 → em andamento
- **Evidência a anexar:** Saída do rg por função, resultado de pg_proc da E005, aprovação do dono e número da PR.
- **Rollback:** Migration inversa: recriar cada função com o corpo e as permissões da última versão nas migrations.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E187. Restringir as leituras abertas a todo colaborador e a de vagas sem login, conforme a decisão

- **Rastreio:** DB-006, DB-007
- **Onda / ordem:** Onda 8 · depois de E005 · paralelizável com E185, E186, E188
- **Objetivo de negócio:** O colaborador deixa de ler listas inteiras que o dono considerar restritas, e as vagas deixam de ser legíveis sem login se não houver portal.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D18
- **Contexto mínimo:** As migrations têm 37 regras com USING (true). Exemplos: patrimônio (20260717115522...:22), extrato de pontos (20260726162858...:80) e reações a feedback (20260418013707...:464). vacancies dá SELECT a anônimo (20260717115336...:24,27). No app, o extrato já é lido só do próprio usuário e não há tela de vagas nem de patrimônio.
- **Escopo, fazer:**
  1. Condição: D18 respondida. Registrar, tabela por tabela, o que o dono mandou restringir. Catálogos (locais, cargos, feriados) ficam como estão.
  2. Para cada tabela restrita: migration nova troca a regra aberta por dono da linha, gestor ou admin (DROP POLICY IF EXISTS e CREATE POLICY).
  3. Vagas, se não houver portal público: REVOKE SELECT de anon e leitura só para usuário logado, na mesma migration.
  4. Antes de pedir aprovação: listar as telas que leem cada tabela (`rg -n 'from\("<tabela>"' src`) e dizer o que muda para cada uma.
- **Escopo, NÃO fazer:** Não restringir tabela que o dono não citou e não alterar regras de escrita.
- **Arquivos/objetos esperados:** supabase/migrations/<timestamp>_<uuid>.sql (novo); supabase/migrations/20260717115522_f0038963-4d8f-4a53-b253-1d8397cae319.sql (leitura); supabase/migrations/20260726162858_30aa2f8d-a771-4ffe-9cf7-169447f2321d.sql (leitura); supabase/migrations/20260717115336_e779bc2e-a7ef-4eb5-8a05-ab8a7c6ffaa1.sql (leitura)
- **Checklist de conclusão:**
  - [ ] Na base descartável: colaborador comum faz SELECT em cada tabela restrita → só as próprias linhas; admin → todas
  - [ ] Na base descartável, se a decisão for sem portal: `SELECT has_table_privilege('anon','public.vacancies','SELECT')` → f
  - [ ] `rg -c -i "using \(true\)" <migration nova>` → 0 ocorrências
  - [ ] Migration nova validada em Postgres descartável (saída anexada)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Aplicação em produção feita em E189
  - [ ] Inventário atualizado: DB-006, DB-007 → em andamento
- **Evidência a anexar:** Resposta da D18 por tabela, saída das consultas, lista de telas afetadas e número da PR.
- **Rollback:** Migration inversa: recriar cada regra aberta com o texto original e devolver o SELECT de vagas a anon.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E188. Limpar as fotos antigas acumuladas no armazenamento

- **Rastreio:** UI-026
- **Onda / ordem:** Onda 8 · depois de E086 · paralelizável com E185, E186, E187
- **Objetivo de negócio:** O armazenamento deixa de guardar fotos de perfil antigas que ninguém usa, com lista aprovada pelo dono antes de qualquer exclusão.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Até a E086, cada troca de foto criava um arquivo novo no espaço avatars e o anterior ficava (src/components/configuracoes/ProfileTab.tsx:45-60). A E086 passa a remover o anterior nas trocas novas. Falta limpar o que já acumulou. A quantidade em produção não foi medida.
- **Escopo, fazer:**
  1. Agente prepara consulta de leitura: arquivos do espaço avatars cujo caminho não fecha nenhum profiles.avatar_url em uso. ⚠ Confirmar a fórmula.
  2. Entregar ao dono a contagem e a lista de caminhos e pedir aprovação por escrito. Guardar cópia dos arquivos antes de apagar.
  3. Dono, ou agente autorizado, remove pela API de Storage, em lotes, só os caminhos da lista aprovada. Não usar DELETE em SQL.
  4. Repetir a consulta e registrar o resultado.
- **Escopo, NÃO fazer:** Não apagar arquivo fora da lista aprovada nem arquivo que ainda seja a foto atual de alguém.
- **Arquivos/objetos esperados:** Painel de Storage do Supabase (espaço avatars); os caminhos da lista aprovada pelo dono; src/components/configuracoes/ProfileTab.tsx (leitura)
- **Checklist de conclusão:**
  - [ ] Consulta de arquivos sem dono, depois da limpeza → 0 linhas, ou só arquivos criados depois da lista aprovada
  - [ ] `SELECT count(*) FROM profiles WHERE avatar_url IS NOT NULL` → mesmo número antes e depois
  - [ ] Em produção: abrir o perfil de 3 pessoas com foto → a foto carrega (evidência: captura de tela)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: UI-026 → resolvido (E188)
- **Evidência a anexar:** Lista aprovada, contagem de antes e depois e as 3 capturas.
- **Rollback:** Reenviar os arquivos da cópia feita antes da limpeza, nos mesmos caminhos.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E189. Aplicar em produção as migrations de limpeza aprovadas

- **Rastreio:** EA-046, EA-079, VM-015, VM-016, DB-022, DB-006, DB-007, LC-010
- **Onda / ordem:** Onda 8 · depois de E185, E186, E187 · sequencial com E177, E182 (mesmo arquivo)
- **Objetivo de negócio:** As limpezas aprovadas passam a valer em produção, em ordem segura e com conferência depois de cada uma.
- **Tipo:** operacional · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Não há ledger de migrations confiável: o SQL é aplicado à mão no banco oficial (docs/agentes/banco.md:50-57). A regra do repositório é merge na main, publicação do código e só então DDL. DROP e REVOKE nunca entram antes de o código correspondente estar publicado.
- **Escopo, fazer:**
  1. Agente monta o roteiro com as migrations aprovadas de E187, E185 e E186, nessa ordem, cada uma com a consulta de conferência e a inversa.
  2. Dono aplica uma por vez no banco de produção. Depois de cada uma, o agente roda a consulta de conferência e registra o resultado.
  3. Pedir a regeração de src/integrations/supabase/types.ts e conferir na PR que as funções removidas saíram.
  4. Erro ao aplicar: parar, não seguir para a próxima, aplicar a inversa do que ficou pela metade e avisar o dono.
- **Escopo, NÃO fazer:** Não aplicar migration sem aprovação registrada, nem migration que tenha sido pulada por decisão do dono.
- **Arquivos/objetos esperados:** supabase/migrations/ (as migrations criadas em E185, E186 e E187); src/integrations/supabase/types.ts (regerado, não editar à mão); docs/agentes/banco.md (regras, leitura)
- **Checklist de conclusão:**
  - [ ] Em produção: `SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND policyname ~ '^(orgdocs|resumes) '` → 0
  - [ ] Em produção: `SELECT count(*) FROM pg_proc WHERE proname IN (<funções removidas na E186>)` → 0
  - [ ] Em produção: colaborador comum abre Feedback, Treinamentos e Organização → carregam sem erro (evidência: captura e log de rede)
  - [ ] Aprovação humana registrada (quem/quando) antes de executar
  - [ ] Estado anterior ou backup registrado antes de alterar
  - [ ] Inventário atualizado: EA-046, EA-079, VM-015, VM-016, DB-022, DB-006, DB-007, LC-010 → resolvido (E189)
- **Evidência a anexar:** Roteiro com data e resultado de cada aplicação, saída das consultas e as capturas.
- **Rollback:** Aplicar a inversa de cada migration, na ordem contrária, conforme o roteiro.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E190. Verificação da Onda 8

- **Rastreio:** EA-079, EA-046, EA-037
- **Onda / ordem:** Onda 8 · depois de E189, E177, E178, E182 · sequencial com E181 (mesmo arquivo)
- **Objetivo de negócio:** O dono recebe a prova de que a limpeza do banco não quebrou nenhuma tela e de que os documentos corrigidos batem com o código.
- **Tipo:** verificacao · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a Onda 8. Ponto de partida de 31/12/2026: 8 regras de Storage sem uso, 3 funções candidatas a remoção, 37 regras de leitura aberta e docs/rpcs.md com 3 funções inexistentes.
- **Escopo, fazer:**
  1. Conferir o types.ts regerado: as funções removidas na E186 não aparecem mais.
  2. Abrir em produção, como colaborador comum e como gestor, as telas que leem as tabelas restritas na E187.
  3. Conferir os caminhos citados nos documentos corrigidos em E177, E178, E181 e E182.
  4. Fluxo: tela com erro → reabrir E187 e aplicar a inversa; caminho quebrado → reabrir a etapa do documento; tudo certo → seguir para a E191.
- **Escopo, NÃO fazer:** Não corrigir documento nem banco nesta etapa. Ela só mede e decide o fluxo.
- **Arquivos/objetos esperados:** src/integrations/supabase/types.ts (leitura); docs/rpcs.md (leitura); docs/architecture.md (leitura); docs/onboarding.md (leitura); docs/agentes/ (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c "get_user_email|get_current_shift" src/integrations/supabase/types.ts` → 0 ocorrências (para as funções de fato removidas)
  - [ ] `rg -o "^- .([a-z_0-9]+)." -r '$1' docs/rpcs.md | while read f; do rg -qi "FUNCTION (public\.)?$f\b" supabase/migrations || echo $f; done` → nenhuma saída
  - [ ] Cada caminho entre crases em docs/rpcs.md, docs/architecture.md e docs/onboarding.md iniciado por src/, supabase/, docs/ ou scripts/: `test -e` → nenhum faltando
  - [ ] Resultado registrado no plano e fluxo decidido (seguir para a etapa indicada ou fechar o item)
  - [ ] Inventário atualizado: EA-079, EA-046, EA-037 → em andamento
- **Evidência a anexar:** Saída dos comandos, capturas das telas com os dois perfis e lista de caminhos conferidos.
- **Rollback:** Não se aplica: etapa só de leitura.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
