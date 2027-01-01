# Onda 5: etapas E131 a E138

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 5: Fazer os testes automáticos reprovarem de verdade, testar permissão, reduzir vulnerabilidades e endurecer a publicação.

### E131. Testar a regra de acesso das tabelas mais sensíveis por papel

- **Rastreio:** TS-038, EA-077
- **Onda / ordem:** Onda 5 · depois de E130, E013 · paralelizável com E129, E132, E133
- **Objetivo de negócio:** O RH ganha prova automática de que um colaborador não lê nem altera avaliação, ponto, feedback ou PDI de outra pessoa.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D11
- **Contexto mínimo:** Só existe src/test/rls/feature_flags.test.ts (1 teste, leitura anônima). ESTADO_ATUAL.md:387-388 registra as regras de acesso como inventariadas e não testadas. As tabelas profiles, evaluations, time_entries, feedbacks e pdi_plans existem em types.ts; os papéis são admin, gestor e colaborador.
- **Escopo, fazer:**
  1. Em supabase/tests/, criar 1 arquivo SQL por tabela: profiles, evaluations, time_entries, feedbacks e pdi_plans.
  2. Em cada um, semear 2 colaboradores, 1 gestor e 1 admin fictícios e simular cada papel com SET ROLE e as claims de JWT (padrão da E130).
  3. Afirmar, para anônimo, colaborador, gestor e admin: leitura e escrita do dado alheio, com o resultado esperado lido da policy em vigor.
  4. Se um caso revelar acesso indevido: não corrigir aqui e não publicar o caso; avisar o dono em privado e registrar item novo.
- **Escopo, NÃO fazer:** Não alterar policy nem migration nesta etapa e não usar dado real de pessoa nos testes.
- **Arquivos/objetos esperados:** supabase/tests/rls_profiles.sql (novo); supabase/tests/rls_evaluations.sql (novo); supabase/tests/rls_time_entries.sql (novo); supabase/tests/rls_feedbacks.sql (novo); supabase/tests/rls_pdi_plans.sql (novo)
- **Checklist de conclusão:**
  - [ ] Job do banco descartável na PR → os 5 arquivos rls_*.sql passam; o log lista 40 casos (5 tabelas × 4 papéis × leitura e escrita)
  - [ ] Caso de controle em rls_evaluations.sql: colaborador A consulta avaliação do colaborador B → 0 linhas
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-038, EA-077 → resolvido (E131)
- **Evidência a anexar:** Log do job com os 40 casos e o resultado de cada um.
- **Rollback:** Reverter a PR (só arquivos de teste).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E132. Testar em banco descartável o envio de notificação e seus limites

- **Rastreio:** TS-013
- **Onda / ordem:** Onda 5 · depois de E130 · paralelizável com E131, E133, E134
- **Objetivo de negócio:** O envio de notificações passa a ter teste no banco: entrega, limite por minuto e bloqueio de repetição deixam de depender de sorte.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D11
- **Contexto mínimo:** A versão em vigor de notify_user está em supabase/migrations/20260421173634_....sql:1-72: valida tipo e tamanho, autoriza por vínculo, limita a 20 por minuto por destinatário e descarta repetição em 60 s. Não há teste de banco. A função não lê preferência do usuário (⚠ confirmar). A PR #89 aberta trata do GRANT.
- **Escopo, fazer:**
  1. Em supabase/tests/, criar notify_user.sql com usuários fictícios e chamadas simulando cada papel (padrão da E130).
  2. Cobrir: entrega por admin, pelo próprio usuário e por gestor; recusa para quem não tem vínculo; tipo inválido; título vazio.
  3. Cobrir os limites: 21ª chamada no mesmo minuto devolve NULL e grava em notification_rate_limit_hits; repetição idêntica em 60 s devolve NULL.
  4. Registrar no inventário que preferência por usuário não existe na função, se a leitura confirmar.
- **Escopo, NÃO fazer:** Não alterar a função notify_user nem o GRANT (assunto da PR #89) e não criar regra de preferência.
- **Arquivos/objetos esperados:** supabase/tests/notify_user.sql (novo)
- **Checklist de conclusão:**
  - [ ] Job do banco descartável na PR → notify_user.sql passa com os casos de entrega, recusa, limite e repetição
  - [ ] No teste: após 21 chamadas válidas e distintas no mesmo minuto → `SELECT count(*) FROM notifications` do destinatário = 20 e 1 linha em notification_rate_limit_hits
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-013 → resolvido (E132)
- **Evidência a anexar:** Log do job com o resultado de cada caso de notify_user.sql.
- **Rollback:** Reverter a PR (só arquivo de teste).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E133. Fazer o mock de login dos testes respeitar o papel

- **Rastreio:** TS-001
- **Onda / ordem:** Onda 5 · paralelizável com E131, E132, E135
- **Objetivo de negócio:** Os testes passam a enxergar o papel do usuário; uma tela de admin aberta a colaborador deixa de passar despercebida.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/test/mocks/auth.tsx:25 declara o papel colaborador, mas :28 devolve hasRole sempre true e :38-40 troca o ProtectedRoute por passa-tudo. 37 arquivos importam esse mock. Nenhum teste que o usa consegue falhar por permissão.
- **Escopo, fazer:**
  1. Em src/test/mocks/auth.tsx, derivar hasRole da lista roles (padrão colaborador) e exportar uma função para o teste trocar o papel.
  2. Rodar a suíte e listar os testes que quebram por dependerem de admin ou gestor; em cada um, declarar o papel no próprio teste.
  3. Manter a troca do ProtectedRoute como está: a rota real é testada na E134.
- **Escopo, NÃO fazer:** Não mudar o caminho de importação nem o formato usado pelos 37 importadores e não mexer em código de produção.
- **Arquivos/objetos esperados:** src/test/mocks/auth.tsx; ⚠ confirmar na execução: testes que dependem de admin ou gestor
- **Checklist de conclusão:**
  - [ ] `rg -n "hasRole: \(\) => true" src/test/mocks/auth.tsx` → 0 ocorrências
  - [ ] `npm run test` → passa; a PR lista cada teste que passou a declarar papel
  - [ ] `git diff --name-only origin/main` → só src/test/mocks/auth.tsx e arquivos de teste
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-001 → resolvido (E133)
- **Evidência a anexar:** Lista dos testes ajustados e saída do `npm run test`.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E134. Testar a proteção de rota real contra a tabela de rotas com exigência de papel

- **Rastreio:** TS-002, EA-028, AG-028
- **Onda / ordem:** Onda 5 · depois de E133, E028 · paralelizável com E132, E135, E136
- **Objetivo de negócio:** A regra que separa colaborador, gestor e admin nas telas passa a ter alarme: se quebrar, o teste reprova.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** useAuth.test.tsx:23-31 tem 1 caso (carregando). O hasRole real (src/hooks/useAuth.tsx:84) e o redirecionamento por papel de ProtectedRoute.tsx:39-41 não têm teste. routes-smoke.test.tsx:300-311 usa uma cópia local do componente, sem papel. src/App.tsx tem 5 rotas com role="admin".
- **Escopo, fazer:**
  1. Criar teste que monta o ProtectedRoute real, sem mocks/auth: sem sessão vai para /auth; sem o papel vai para /; com o papel mostra o conteúdo.
  2. No teste, ler src/App.tsx, extrair as rotas com role e afirmar para cada uma o bloqueio do colaborador; afirmar que toda rota /admin exige papel.
  3. Acrescentar caso do hasRole do useAuth real com papéis carregados e trocar a cópia de routes-smoke.test.tsx:300-311 pelo componente real.
- **Escopo, NÃO fazer:** Não mudar ProtectedRoute, useAuth nem App; rota sem proteção encontrada vira item novo, sem correção aqui.
- **Arquivos/objetos esperados:** src/test/regressions/protected-route-roles.test.tsx (novo); src/hooks/__tests__/useAuth.test.tsx; src/test/regressions/routes-smoke.test.tsx
- **Checklist de conclusão:**
  - [x] `npx vitest run src/test/regressions/protected-route-roles.test.tsx` → passa, com 1 caso por rota com role em src/App.tsx (5 hoje)
  - [x] `rg -n "makeProtectedRoute" src/test/regressions/routes-smoke.test.tsx` → 0 ocorrências
  - [x] Mutação local: trocar por `false` a condição de papel do ProtectedRoute (hoje em :39) → o teste novo falha (registrar a saída e desfazer)
  - [x] CI da PR verde e PR mergeada na main (nº registrado)
  - [x] Inventário atualizado: TS-002, EA-028, AG-028 → resolvido (E134)
- **Evidência a anexar:** Saída do teste novo e da mutação que o faz falhar.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E135. Trocar o teste que reimplementa o aviso de falha de cron por teste do código real

- **Rastreio:** TS-005, EA-030, TS-033
- **Onda / ordem:** Onda 5 · depois de E118 · paralelizável com E133, E134, E136
- **Objetivo de negócio:** O aviso de falha de tarefa agendada passa a ser testado no código que roda de verdade, e não numa cópia que já ficou diferente.
- **Tipo:** testes · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** cron-failure-notifications.test.ts:28-113 define runFailureNotifier local em vez de usar a função. Em :94 usa .eq no link, e supabase/functions/notify-cron-failures/index.ts:110 usa .like. O nome do teste (:10, :120) e o cabeçalho da função (:3) citam o formato antigo cron-failure://.
- **Escopo, fazer:**
  1. Extrair de index.ts:86 e :104-128 para um módulo puro na pasta da função: lista única de admins, link, padrão de busca de duplicado e mensagem.
  2. Fazer index.ts usar o módulo e reescrever o teste para importar o mesmo módulo, sem cópia local da lógica.
  3. Cobrir link e padrão do .like, mensagem sem retorno, corte em 1900 caracteres e admins repetidos. Corrigir os textos de :10, :120 e index.ts:3.
  4. ⚠ index.ts muda: republicar a função pelo caminho confirmado na E004 e conferir que chamada sem credencial segue em 401.
- **Escopo, NÃO fazer:** Não mudar o comportamento da função (mesmo link, mesmo filtro, mesmos limites) e não agendar o cron aqui.
- **Arquivos/objetos esperados:** supabase/functions/notify-cron-failures/index.ts; supabase/functions/notify-cron-failures/logic.ts (novo; ⚠ confirmar nome); src/test/regressions/cron-failure-notifications.test.ts
- **Checklist de conclusão:**
  - [x] `rg -n "runFailureNotifier|cron-failure://" src/test/regressions/cron-failure-notifications.test.ts supabase/functions/notify-cron-failures/` → 0 ocorrências
  - [x] `npx vitest run src/test/regressions/cron-failure-notifications.test.ts` → passa importando o módulo da função
  - [ ] **BLOQUEADO (D01/E004)** - Após republicar: POST na função sem credencial → 401
  - [x] CI da PR verde e PR mergeada na main (nº registrado)
  - [x] Inventário atualizado: TS-005, EA-030, TS-033 → resolvido (E135)
- **Evidência a anexar:** Saída do teste e resposta 401 da função republicada.
- **Rollback:** Reverter a PR e republicar a versão anterior da função.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E136. Rodar os casos de fuso sob fuso forçado e restaurar o fuso corretamente

- **Rastreio:** TS-006, TS-035
- **Onda / ordem:** Onda 5 · paralelizável com E134, E135, E137
- **Objetivo de negócio:** Erros de data que só aparecem no fuso do Brasil passam a ser verificados a cada mudança, em vez de pulados em silêncio.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** toLocalDateString-iso-utc.test.ts tem 7 it.skipIf (:132, :142, :158, :167, :182, :188, :196); em UTC só 1 roda. O comentário de :19-21 diz que o fuso não muda em execução, mas dates-timezone-shift.test.ts:31-44 já faz isso. Quatro arquivos restauram o fuso gravando o texto 'undefined'.
- **Escopo, fazer:**
  1. Reescrever os 7 casos com skipIf para rodar sob fuso forçado, como o withTimezone de dates-timezone-shift.test.ts, e corrigir o comentário de :19-21.
  2. Nos 4 arquivos com `process.env.TZ = ORIGINAL_TZ`, restaurar com `delete process.env.TZ` quando o valor original for undefined.
  3. Rodar os 5 arquivos juntos com TZ=UTC e com TZ=America/Sao_Paulo para confirmar que nenhum caso é pulado nem contamina o outro.
- **Escopo, NÃO fazer:** Não alterar src/lib/dates.ts nem definir TZ nos workflows; a etapa é só nos testes.
- **Arquivos/objetos esperados:** src/lib/__tests__/toLocalDateString-iso-utc.test.ts; src/lib/__tests__/dates-roundtrip-day22.test.ts; src/lib/__tests__/dates-db-bridge.test.ts; src/test/regressions/dates-timezone-shift.test.ts; src/test/regressions/training-due-date-no-shift.test.tsx
- **Checklist de conclusão:**
  - [x] `rg -n "skipIf" src/lib/__tests__/toLocalDateString-iso-utc.test.ts` → 0 ocorrências
  - [x] `rg -l "delete process\.env\.TZ" src` → os 4 arquivos que restauram o fuso
  - [x] `TZ=UTC npx vitest run src/lib/__tests__/toLocalDateString-iso-utc.test.ts` → 0 testes pulados
  - [x] CI da PR verde e PR mergeada na main (nº registrado)
  - [x] Inventário atualizado: TS-006, TS-035 → resolvido (E136)
- **Evidência a anexar:** Saída do vitest nos dois fusos, com 0 pulados.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
- **Status 2027-01-01 (E135):** PR #186 mergeada (squash `98886a2f`). Escopo 1-3 feito e coberto por teste (7/7). Item 4 (republicar e conferir 401) **BLOQUEADO por D01/E004** (refs Supabase divergentes) - NAO VERIFICADO; repetir quando a republicacao for desbloqueada. Detalhes em `verificacao-e135.md`.

### E137. Derivar do próprio App a lista de rotas do teste de rotas relativas

- **Rastreio:** TS-034
- **Onda / ordem:** Onda 5 · paralelizável com E135, E136, E138
- **Objetivo de negócio:** O teste de navegação entre telas passa a acompanhar as rotas reais do sistema, em vez de uma lista copiada que já está errada.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** routes-splat-relative.test.tsx:84-93 lista 8 módulos à mão, incluindo pdi. Em src/App.tsx há 7 rotas terminadas em /* (entre :100 e :114) e /pdi não é uma delas (:105). A lista do teste já diverge do App.
- **Escopo, fazer:**
  1. No teste, ler src/App.tsx (como hardening-bypass-mocks.test.tsx:94 já faz) e extrair os caminhos terminados em /*.
  2. Usar essa lista no describe.each no lugar de SPLAT_MODULES e afirmar que ela não está vazia.
  3. Tirar /pdi/* do comentário de :32-33.
- **Escopo, NÃO fazer:** Não alterar as rotas do App nem transformar /pdi em rota com /*.
- **Arquivos/objetos esperados:** src/test/regressions/routes-splat-relative.test.tsx
- **Checklist de conclusão:**
  - [ ] `rg -n '"pdi"' src/test/regressions/routes-splat-relative.test.tsx` → 0 ocorrências
  - [ ] `npx vitest run src/test/regressions/routes-splat-relative.test.tsx` → passa, com 1 bloco por rota /* de src/App.tsx (7 hoje)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-034 → resolvido (E137)
- **Evidência a anexar:** Saída do vitest com a lista de rotas derivada.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E138. Enviar a política de segurança por cabeçalho no host

- **Rastreio:** LC-003, EA-063
- **Onda / ordem:** Onda 5 · paralelizável com E136, E137, E140 · sequencial com E128, E142 (mesmo arquivo)
- **Objetivo de negócio:** O sistema deixa de poder ser embutido em páginas de terceiros, o que protege o colaborador contra telas falsas por cima da real.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D37
- **Contexto mínimo:** ESTADO_ATUAL.md:302 e docs/estado/12 registram: a política de segurança de conteúdo está só no <meta> de index.html:27, onde a diretiva frame-ancestors não tem efeito. Não existe vercel.json nem public/_headers. Depende de o sistema seguir no Vercel (decisão D37).
- **Escopo, fazer:**
  1. Com a D37 confirmada, criar vercel.json só com o bloco de cabeçalhos para todas as rotas, com a mesma política do <meta> de index.html:27.
  2. Manter o <meta> como está nesta etapa, para não haver intervalo sem política.
  3. ⚠ confirmar na pré-visualização do Vercel que o arquivo novo não muda build nem abertura direta de rota (ex.: /clima).
  4. Pedir aprovação do dono na PR (muda a resposta de produção) e conferir o cabeçalho logo após a publicação.
- **Escopo, NÃO fazer:** Não retirar 'unsafe-inline' aqui (é a E139) e não pôr regra de build, redirecionamento ou reescrita no arquivo.
- **Arquivos/objetos esperados:** vercel.json (novo); docs/agentes/vercel-deploy.md
- **Checklist de conclusão:**
  - [ ] `curl -sI <endereço de produção>` → cabeçalho content-security-policy presente, com frame-ancestors 'none'
  - [ ] Abrir <endereço de produção>/clima direto no navegador → o app carrega e o console tem 0 erro de política (captura)
  - [ ] Aprovação humana registrada (quem/quando) antes de alterar
  - [ ] PR mergeada na main, quando houver arquivo alterado (nº registrado)
  - [ ] Inventário atualizado: LC-003, EA-063 → resolvido (E138)
- **Evidência a anexar:** Saída do curl -sI e captura do console sem violação.
- **Rollback:** Reverter a PR (remove vercel.json) e confirmar a nova publicação.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
