# Onda 5: etapas E124 a E130

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 5: Fazer os testes automáticos reprovarem de verdade, testar permissão, reduzir vulnerabilidades e endurecer a publicação.

### E124. Tratar as vulnerabilidades críticas e altas que sobrarem em produção

- **Rastreio:** EA-051, LC-004
- **Onda / ordem:** Onda 5 · depois de E123 · paralelizável com E121, E126, E127 · sequencial com E122, E140 (mesmo arquivo)
- **Objetivo de negócio:** As falhas de segurança graves nas bibliotecas que rodam em produção são corrigidas, ou ficam registradas com motivo.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O escopo depende da medição da E123. A auditoria registra que `npm audit fix` não resolve e que a correção pede versão major de alguns pacotes. Já existem `overrides` para `dompurify` e `lodash` em `package.json`. ⚠ A lista de pacotes afetados só existe depois de rodar o audit; não presumir.
- **Escopo, fazer:**
  1. Partir da saída de `npm audit --omit=dev --json` da E123 e listar só as críticas e altas, com o pacote direto que traz cada uma.
  2. Tratar um pacote por PR: atualização menor ou `overrides` quando resolver; versão major só com aviso na PR e leitura das notas de mudança.
  3. A cada PR, rodar `npm ci`, `npm run test` e `npm run build` e repetir o audit.
  4. O que não tiver correção disponível: registrar em `docs/slo.md` com pacote, severidade e motivo, e levar ao dono.
- **Escopo, NÃO fazer:** Não usar `npm audit fix --force` nem juntar várias atualizações major na mesma PR.
- **Arquivos/objetos esperados:** package.json; package-lock.json; docs/slo.md; ⚠ confirmar: arquivos de `src` afetados por mudança de API em versão major
- **Checklist de conclusão:**
  - [ ] `npm audit --omit=dev --audit-level=high` → código de saída 0, ou cada item restante listado em `docs/slo.md` com pacote e motivo
  - [ ] `npm ci && npm run test && npm run build` → sem erro em cada PR
  - [ ] Em produção, após cada PR com versão major: login e Dashboard abrem sem erro no console (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: EA-051, LC-004 → resolvido (E124)
- **Evidência a anexar:** Saída final do audit e lista de PRs, uma por pacote.
- **Rollback:** Reverter a PR do pacote que causou problema.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E125. Verificar vulnerabilidades toda semana no CI

- **Rastreio:** EA-042, BE-046
- **Onda / ordem:** Onda 5 · depois de E124 · paralelizável com E121, E128, E129 · sequencial com E116, E117, E118, E119, E122, E126, E127, E140, E145 (mesmo arquivo)
- **Objetivo de negócio:** O dono passa a receber toda semana a contagem de falhas de segurança das bibliotecas, sem depender de alguém lembrar de medir.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D13
- **Contexto mínimo:** Nenhum workflow roda `npm audit`: todos instalam com `--no-audit`. `docs/slo.md:29` declara janela semanal para a meta de zero críticas e altas em produção. Só o Dependabot roda toda semana, e ele não reprova nada.
- **Escopo, fazer:**
  1. Com aprovação do dono, seguir a D13. Recomendação: começar informativo e tornar bloqueante depois de zerar críticas e altas.
  2. Criar workflow semanal (`schedule` e `workflow_dispatch`) com `npm ci` e `npm audit --omit=dev --audit-level=high`, ações fixadas por hash.
  3. No modo informativo, escrever o total por severidade no resumo da execução sem reprovar; no bloqueante, deixar valer o código de saída.
  4. Atualizar a seção 4 de `docs/slo.md` e a tabela de workflows de `docs/agentes/github-ci.md`.
- **Escopo, NÃO fazer:** Não acrescentar audit aos workflows de PR antes da decisão D13 nem abrir issue ou PR automática.
- **Arquivos/objetos esperados:** .github/workflows/audit.yml (novo; ⚠ confirmar o nome com o dono); docs/slo.md; docs/agentes/github-ci.md
- **Checklist de conclusão:**
  - [ ] `rg -l "npm audit --omit=dev" .github/workflows` → 1 arquivo, que também contém `schedule`
  - [ ] Disparo manual do workflow → execução concluída com o total por severidade no resumo (evidência: link da execução)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-042, BE-046 → resolvido (E125)
- **Evidência a anexar:** Decisão D13 registrada e link da primeira execução.
- **Rollback:** Reverter a PR (o workflow novo deixa de existir).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E126. Impedir merge na main com testes falhando

- **Rastreio:** AG-015
- **Onda / ordem:** Onda 5 · depois de E116 · paralelizável com E123, E124, E128 · sequencial com E117, E118, E119, E125, E127 (mesmo arquivo)
- **Objetivo de negócio:** Uma mudança com teste falhando deixa de poder entrar na versão oficial do sistema por descuido.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D14
- **Contexto mínimo:** `docs/agentes/github-ci.md:26-44` registra que a `main` não tem regra de proteção nem check obrigatório: PR com CI vermelha pode ser mergeada. A configuração real do GitHub não foi lida na revalidação. Só faz sentido depois da E116, quando a suíte de regressão volta a reprovar.
- **Escopo, fazer:**
  1. Condição: D14 = sim. O agente lê as regras atuais da `main` na API do GitHub e registra o estado anterior.
  2. O agente prepara o roteiro: exigir PR e os checks estáveis (CI e Ratchets; ⚠ confirmar os nomes exatos na última execução verde).
  3. O dono aplica a regra em Settings do repositório (Branches ou Rulesets) e confirma por escrito.
  4. O agente relê a configuração e atualiza a tabela Perímetro do GitHub em `docs/agentes/github-ci.md:26-34`.
- **Escopo, NÃO fazer:** O agente não altera configuração do GitHub; não exigir check instável ou que não roda em toda PR.
- **Arquivos/objetos esperados:** docs/agentes/github-ci.md; configuração do repositório no GitHub (ação do dono)
- **Checklist de conclusão:**
  - [ ] Leitura das regras da `main` na API do GitHub → ao menos 1 regra, com os checks obrigatórios listados (evidência: saída da consulta)
  - [ ] PR de teste com um teste forçado a falhar → merge bloqueado (evidência: captura de tela; PR fechada sem merge)
  - [ ] Confirmação escrita do dono registrada na etapa
  - [ ] Aprovação humana registrada (quem/quando) antes de alterar
  - [ ] PR mergeada na main, quando houver arquivo alterado (nº registrado)
  - [ ] Inventário atualizado: AG-015 → resolvido (E126)
- **Evidência a anexar:** Saída da consulta antes e depois e captura do merge bloqueado.
- **Rollback:** O dono remove a regra; o estado anterior fica registrado na etapa.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E127. Decidir a visibilidade do repositório e corrigir os guias que dizem que é privado

- **Rastreio:** AG-013
- **Onda / ordem:** Onda 5 · depois de E009 · paralelizável com E124, E129, E130 · sequencial com E116, E117, E118, E119, E125, E126, E128 (mesmo arquivo)
- **Objetivo de negócio:** O dono decide se o código do sistema fica aberto ao público, e os guias passam a dizer o que é verdade.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D15
- **Contexto mínimo:** O repositório é público hoje (lido na API do GitHub em 31/12/2026). Três guias dizem que é privado: `AGENTS.md:54`, `docs/agentes/github-ci.md:8` e `docs/agentes/contexto-ia.md:22`. Pela ordem do plano, a decisão vem depois da E009.
- **Escopo, fazer:**
  1. O agente relê a visibilidade na API do GitHub e registra o estado anterior.
  2. O dono responde a D15. Se privado: o agente lista antes o que passa a exigir token (leitura da branch `contexto`, links) e o dono muda em Settings.
  3. ⚠ confirmar na execução: se privado, verificar se o plano do GitHub mantém a proteção de branch da E126.
  4. O agente corrige as três frases dos guias para o estado decidido.
- **Escopo, NÃO fazer:** O agente não muda a visibilidade nem reescreve histórico do git nesta etapa.
- **Arquivos/objetos esperados:** AGENTS.md; docs/agentes/github-ci.md; docs/agentes/contexto-ia.md; configuração do repositório no GitHub (ação do dono)
- **Checklist de conclusão:**
  - [ ] Consulta do repositório na API do GitHub → campo `private` igual ao decidido em D15 (evidência: saída da consulta)
  - [ ] `rg -n "privado|público" AGENTS.md docs/agentes/github-ci.md docs/agentes/contexto-ia.md` → as 3 frases batem com o campo `private`
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → código de saída 0
  - [ ] Aprovação humana registrada (quem/quando) antes de alterar
  - [ ] PR mergeada na main, quando houver arquivo alterado (nº registrado)
  - [ ] Inventário atualizado: AG-013 → resolvido (E127)
- **Evidência a anexar:** Decisão D15 registrada e saída da consulta antes e depois.
- **Rollback:** O dono volta a visibilidade anterior; reverter a PR dos guias.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E128. Decidir o destino do arquivo de ambiente versionado

- **Rastreio:** EA-053, LB-001, BE-023, AG-003, EA-089
- **Onda / ordem:** Onda 5 · depois de E107 · paralelizável com E125, E126, E129 · sequencial com E127, E130, E138, E142 (mesmo arquivo)
- **Objetivo de negócio:** O dono decide se o endereço do banco continua guardado junto do código, sem risco de derrubar a publicação do sistema.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D10
- **Contexto mínimo:** O `.env` está versionado e o `.gitignore` não o cobre. Hoje ele tem só três nomes `VITE_*`, públicos por natureza. `docs/agentes/vercel-deploy.md:37-39` diz que o build do Vercel lê a URL e a chave desse arquivo. A auditoria diz que o Lovable regrava o arquivo (⚠ confirmar). Tirar sem cadastrar as variáveis quebra a publicação.
- **Escopo, fazer:**
  1. Condição: seguir a D10. Recomendação: manter enquanto a publicação ler o arquivo; nesse caso, registrar a decisão em `AGENTS.md` e fechar.
  2. Se D10 = tirar: o dono cadastra as variáveis `VITE_*` no Vercel (Production e Preview) e confirma como o Lovable passa a recebê-las.
  3. Só depois da confirmação: `git rm --cached .env`, incluir `.env` no `.gitignore` e atualizar `AGENTS.md`, `banco.md:39-42` e `vercel-deploy.md:37-39`.
  4. Antes do merge, conferir no preview da PR que o login abre e carrega dados.
- **Escopo, NÃO fazer:** Não remover o arquivo antes de as variáveis existirem no provedor; nunca pôr segredo de servidor em variável `VITE_*`.
- **Arquivos/objetos esperados:** .env; .gitignore; AGENTS.md; docs/agentes/banco.md; docs/agentes/vercel-deploy.md
- **Checklist de conclusão:**
  - [ ] Decisão D10 registrada na etapa, com data
  - [ ] Se D10 = tirar: `git ls-files .env` → vazio e `git check-ignore .env` → imprime `.env`
  - [ ] Se D10 = tirar: preview da PR no Vercel abre o login e entra com usuário de teste (evidência: captura de tela e link do deploy)
  - [ ] Aprovação humana registrada (quem/quando) antes de alterar
  - [ ] PR mergeada na main, quando houver arquivo alterado (nº registrado)
  - [ ] Inventário atualizado: EA-053, LB-001, BE-023, AG-003, EA-089 → resolvido (E128)
- **Evidência a anexar:** Decisão D10 registrada; se tirar, captura do preview funcionando.
- **Rollback:** Reverter a PR (o `.env` volta ao git); as variáveis do provedor podem ficar.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E129. Fazer o teste de permissão parar de falar com produção e de passar por acidente

- **Rastreio:** EA-029, TS-003, TS-004
- **Onda / ordem:** Onda 5 · paralelizável com E127, E128, E130
- **Objetivo de negócio:** Os testes automáticos param de tocar o banco real, e o teste de permissão deixa de dar verde quando não provou nada.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/test/rls/feature_flags.test.ts` usa o cliente real (:2), que lê o `.env` versionado apontado para produção, chama `signOut` (:11) e aceita `data` nulo como sucesso (:13-18): passa também com rede fora ou com erro. Roda em todo push e PR pelo `npm run test` do `ci.yml:27`.
- **Escopo, fazer:**
  1. Envolver o teste em `describe.skipIf` ligado a uma variável explícita de banco de teste (nome a alinhar com a E130); sem ela, fica pulado.
  2. Com a variável, criar um cliente próprio do teste apontado para o banco descartável, em vez de importar `@/integrations/supabase/client`.
  3. Capturar `error` e exigir desfecho explícito: lista vazia sem erro, ou o código de permissão esperado; erro de rede reprova.
- **Escopo, NÃO fazer:** Não apontar o teste para produção em nenhuma condição nem cadastrar credencial de produção no CI.
- **Arquivos/objetos esperados:** src/test/rls/feature_flags.test.ts
- **Checklist de conclusão:**
  - [ ] `rg -n "integrations/supabase/client|data\?\.length \|\| 0" src/test/rls/feature_flags.test.ts` → 0 ocorrências
  - [ ] `npx vitest run src/test/rls` sem a variável definida → resumo mostra 1 teste pulado e 0 falhas
  - [ ] Log do passo Test do CI na PR → o arquivo `feature_flags.test.ts` consta como pulado (evidência: link da execução)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-029, TS-003, TS-004 → resolvido (E129)
- **Evidência a anexar:** Saída local do teste pulado e link da execução do CI.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E130. Montar o banco descartável de teste no CI

- **Rastreio:** AG-002, TS-013, TS-038
- **Onda / ordem:** Onda 5 · depois de E117 · paralelizável com E127, E129, E133 · sequencial com E128 (mesmo arquivo)
- **Objetivo de negócio:** A empresa passa a ter um banco de teste que nasce e some a cada execução, para provar regras de acesso sem tocar em dado real.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D11
- **Contexto mínimo:** docs/agentes/banco.md:28 e :36 mandam usar `pg-descartavel`, que não existe em scripts/ nem no package.json. Não há teste de banco: src/test/rls/ tem 1 arquivo e supabase/config.toml só traz o projeto e 1 função. Das 174 migrations, 6 usam cron, 2 storage e 5 a publicação de tempo real.
- **Escopo, fazer:**
  1. Criar scripts/pg-descartavel/ (script e README): sobe Postgres vazio, cria os papéis anon, authenticated e service_role e aplica as migrations.
  2. Criar workflow novo com serviço Postgres que roda o script e depois cada supabase/tests/*.sql com psql e ON_ERROR_STOP.
  3. ⚠ confirmar na execução quais migrations exigem objetos do Supabase (auth, storage, cron, publicação) e criar no script só os substitutos mínimos.
  4. Corrigir docs/agentes/banco.md:28 e :36 para o caminho real do script. Pedir aprovação do dono antes do merge (mexe em workflow).
- **Escopo, NÃO fazer:** Não criar projeto Supabase novo, não usar a conexão de produção e não editar migration antiga para fazê-la passar.
- **Arquivos/objetos esperados:** scripts/pg-descartavel/ (novo); .github/workflows/ (workflow novo; ⚠ confirmar nome); supabase/tests/ (novo); docs/agentes/banco.md
- **Checklist de conclusão:**
  - [ ] Job do workflow novo na PR → todas as migrations de supabase/migrations aplicadas em Postgres vazio, 0 erro (log anexado)
  - [ ] `rg -n "secrets\." <workflow novo>` → 0 ocorrências (o job não usa credencial nenhuma)
  - [ ] `ls scripts/pg-descartavel` → script e README presentes; docs/agentes/banco.md cita esse caminho
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AG-002 → resolvido (E130)
- **Evidência a anexar:** Link da execução do workflow com a lista de migrations aplicadas e o tempo total.
- **Rollback:** Reverter a PR (remove workflow, script e pasta de testes; nada muda em produção).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
