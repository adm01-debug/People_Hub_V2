# Onda 8: etapas E177 a E183

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 8: Limpar resíduos do banco com aprovação e corrigir a documentação que afirma o que não existe.

### E177. Corrigir o dicionário de RPCs, que lista funções inexistentes e cobre uma fração

- **Rastreio:** EA-037, EA-038, BE-007, BE-037, AG-036, AG-011, EA-087
- **Onda / ordem:** Onda 8 · paralelizável com E178, E179, E180 · sequencial com E181, E182, E189 (mesmo arquivo)
- **Objetivo de negócio:** Quem consulta o dicionário de funções do banco deixa de encontrar funções que não existem e passa a ver a lista real.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** docs/rpcs.md lista 7 funções. As das linhas 14, 17 e 18 não existem em supabase/migrations nem em types.ts. As migrations de hoje criam 96 nomes de função. A linha 20 promete atualização manual a cada migration, o que nunca ocorreu. Dois guias de agentes avisam que o documento está errado.
- **Escopo, fazer:**
  1. Apagar as linhas 14, 17 e 18 de docs/rpcs.md.
  2. Regerar a lista a partir de supabase/migrations: nome e finalidade em 1 linha, por domínio, marcando as funções de trigger.
  3. Trocar a nota da linha 20 por: data da geração, comando usado e aviso de que a fonte é src/integrations/supabase/types.ts.
  4. Tirar de docs/agentes/banco.md:91 e de docs/agentes/mapa-repo.md:15 o aviso de que o dicionário lista funções inexistentes.
- **Escopo, NÃO fazer:** Não alterar função, migration nem types.ts. É só documentação.
- **Arquivos/objetos esperados:** docs/rpcs.md; docs/agentes/banco.md; docs/agentes/mapa-repo.md; supabase/migrations/ (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -o "^- .([a-z_0-9]+)." -r '$1' docs/rpcs.md | while read f; do rg -qi "FUNCTION (public\.)?$f\b" supabase/migrations || echo $f; done` → nenhuma saída
  - [ ] `rg -oi "create (or replace )?function\s+(public\.)?(\w+)" -r '$3' -I supabase/migrations | sort -u | wc -l` → igual ao total de funções listadas no documento
  - [ ] `rg -c "3 das 7 RPCs" docs/agentes/mapa-repo.md` → 0 ocorrências
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-037, EA-038, BE-007, BE-037, AG-036, AG-011, EA-087 → resolvido (E177)
- **Evidência a anexar:** Saída dos dois comandos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E178. Corrigir o documento de arquitetura (índice, cron, funções, backend)

- **Rastreio:** EA-040, BE-038, BE-039, BE-040, BE-041, AG-035
- **Onda / ordem:** Onda 8 · depois de E072 · paralelizável com E177, E179, E181 · sequencial com E180, E182 (mesmo arquivo)
- **Objetivo de negócio:** Quem lê o documento de arquitetura encontra o sistema de hoje: funções de servidor, tempo real, índices com o nome certo e módulos novos.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** docs/architecture.md está igual ao da auditoria: :40 omite Edge Functions e Realtime, :41 cita 2 das 14 funções de servidor, :55 abrevia o nome do índice idx_survey_responses_survey_created, :59-62 traz medição sem data e :64 cita um agendamento que só existe se a E072 o criar.
- **Escopo, fazer:**
  1. Linha 40: alinhar ao README.md:3 (inclui Edge Functions e Realtime). Linha 41: listar as funções por finalidade, a partir de supabase/functions.
  2. Linha 55: escrever por extenso idx_survey_responses_survey_q e idx_survey_responses_survey_created.
  3. Linhas 59-62: com acesso de leitura ao banco, refazer e datar a medição; sem acesso, marcar como não reverificada desde 16/08/2026.
  4. Linha 64: escrever o resultado da E072. Acrescentar 1 linha por módulo novo: ponto, pilares de clima, planos de ação, canal de opiniões e IA.
- **Escopo, NÃO fazer:** Não redesenhar o diagrama nem descrever o mecanismo de função sensível. Só corrigir o que está errado e acrescentar as linhas pedidas.
- **Arquivos/objetos esperados:** docs/architecture.md; README.md (leitura); supabase/functions/ (leitura); supabase/migrations/20260712221952_7c1fdd7a-b249-42d2-9999-e7fcb85929ba.sql (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c "idx_survey_responses_survey_created" docs/architecture.md` → 1 ou mais
  - [ ] `rg -c "Postgres \+ Auth \+ Storage\)" docs/architecture.md` → 0 ocorrências
  - [ ] `rg -c "analyze-hot-tables-weekly" docs/architecture.md` bate com a E072: 1 se o agendamento foi criado, 0 se não foi
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-040, BE-038, BE-039, BE-040, BE-041, AG-035 → resolvido (E178)
- **Evidência a anexar:** Diff do documento, com a origem de cada número, e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E179. Alinhar as metas de serviço ao que é medido de verdade

- **Rastreio:** AG-037, BE-047, LC-005, EA-052
- **Onda / ordem:** Onda 8 · depois de E124, E122 · paralelizável com E177, E178, E180
- **Objetivo de negócio:** As metas de disponibilidade, rapidez, testes e segurança passam a dizer o que é medido de fato e o que é só intenção.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D39
- **Contexto mínimo:** docs/slo.md:5-17 fixa 99,5% de disponibilidade e limites de tempo de resposta, mas nada no repositório mede isso. A seção 4 (:30-34) cita 20 vulnerabilidades, número anterior ao ajuste da PR #74. ESTADO_ATUAL.md:47 e :445-446 ainda falam em 18 e em correção automática, contra o que diz :273-281.
- **Escopo, fazer:**
  1. Com a D39: se sim, anotar em docs/slo.md onde ler cada indicador (painéis do Supabase e do Vercel); se não, marcar as seções 1 e 2 como intenção.
  2. Seção 3: escrever o resultado da E122 (piso de cobertura travado no CI ou meta declarada como intenção).
  3. Seção 4 (:30-34): trocar pela contagem medida na E124 com `npm audit --omit=dev`, com a data. Atualizar a data do rodapé (:37).
  4. ESTADO_ATUAL.md: nota datada junto a :47 e :445-446 com o número medido, sem reescrever o texto da auditoria.
- **Escopo, NÃO fazer:** Não instalar ferramenta de monitoramento nem criar workflow. Isso depende da D39 e de etapa própria.
- **Arquivos/objetos esperados:** docs/slo.md; ESTADO_ATUAL.md; package.json (leitura)
- **Checklist de conclusão:**
  - [ ] `npm audit --omit=dev --json` → total de críticas e altas igual ao escrito na seção 4 de docs/slo.md
  - [ ] `rg -c -i "não medid|intenção|fonte:" docs/slo.md` → 2 ou mais (seções 1 e 2 marcadas ou com fonte)
  - [ ] `rg -c "01/01/2027" docs/slo.md` → 0 ocorrências (datas trocadas pela data real da edição)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AG-037, BE-047, LC-005, EA-052 → resolvido (E179)
- **Evidência a anexar:** Saída resumida do npm audit, resposta da D39 e número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E180. Corrigir o README (links, publicação) e registrar o histórico de mudanças

- **Rastreio:** EA-043, BE-042, AG-022, AG-033, AG-034, BE-044
- **Onda / ordem:** Onda 8 · paralelizável com E177, E179, E181 · sequencial com E178, E182 (mesmo arquivo)
- **Objetivo de negócio:** Quem abre o repositório encontra o endereço certo do projeto, a forma real de publicar e um histórico de mudanças que não parou em agosto.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D42, D47
- **Contexto mínimo:** README.md:10, :19 e :163 apontam para REPLACE_WITH_PROJECT_ID. README.md:161-171 diz que a publicação é pelo botão do Lovable, mas a produção sai do Vercel a cada merge na main. CHANGELOG.md só tem a seção [Unreleased] sobre o roteador (:7-69) e nada das PRs #41 a #88.
- **Escopo, fazer:**
  1. README :10, :19 e :163: com a D42 respondida, pôr o endereço real; sem resposta, remover os 3 trechos e dizer que o endereço não está registrado.
  2. README :161-171: trocar por 2 linhas dizendo que a produção é o Vercel e apontando para docs/agentes/vercel-deploy.md.
  3. CHANGELOG, com a D47: ou bloco de dezembro/2026 por tema com os números das PRs, ou aviso no topo de que o histórico oficial são as PRs.
  4. ⚠ Confirmar na execução se o aviso de pausa de docs/agentes/vercel-deploy.md:16 ainda vale. Se não valer, registrar item novo, sem corrigir aqui.
- **Escopo, NÃO fazer:** Não mexer na seção de rotas do README (:120-158) nem no texto do CHANGELOG sobre o roteador. Isso é da E182.
- **Arquivos/objetos esperados:** README.md; CHANGELOG.md; docs/agentes/vercel-deploy.md (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c REPLACE_WITH_PROJECT_ID README.md` → 0 ocorrências
  - [ ] `rg -c "Share -> Publish" README.md` → 0 ocorrências
  - [ ] `rg -c "#88|histórico oficial" CHANGELOG.md` → 1 ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-043, BE-042, AG-022, AG-033, AG-034, BE-044 → resolvido (E180)
- **Evidência a anexar:** Respostas da D42 e da D47, diff dos dois arquivos e número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E181. Corrigir o onboarding e o que ainda manda usar ferramentas removidas

- **Rastreio:** AG-040, AG-041, AG-042, BE-043, BE-049, BE-050, LB-016, AG-018, LC-023, LC-024
- **Onda / ordem:** Onda 8 · paralelizável com E179, E180, E183 · sequencial com E177, E182, E190 (mesmo arquivo)
- **Objetivo de negócio:** Quem chega ao projeto segue um passo a passo que funciona: comandos que existem, sem ferramenta removida nem promessa de automação que não roda.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** docs/onboarding.md manda usar Bun (:7, :14-16), cita tsconfig.strict.json, removido na PR #88 (:19), promete formatação automática no commit sem existir hook de pre-commit (:21) e cita uma barra de acessibilidade que não existe (:33). docs/runbook-restore.md:23, AGENTS.md e dois guias repetem restos disso.
- **Escopo, fazer:**
  1. docs/onboarding.md :7 e :14-16: trocar por Node e npm (`npm ci`, `npm run dev`, `npm run test`). Linha 33: `npx vitest run src/test/a11y`.
  2. Linha 19: o gate de tipos é `npm run typecheck`, com catraca em scripts/ci/typecheck-baseline.json. Linha 21: o que roda é commit-msg e pre-push.
  3. docs/runbook-restore.md:23: `npm run test`. docs/agentes/github-ci.md:71 e mapa-repo.md:59-61: dizer que o arquivo foi removido na PR #88.
  4. AGENTS.md :84, :111, :115 e :117: trocar os comandos bun por npm, sem encolher o arquivo (guard de integridade).
- **Escopo, NÃO fazer:** Não criar hook de pre-commit nem mudar script do package.json. Só corrigir o texto.
- **Arquivos/objetos esperados:** docs/onboarding.md; docs/runbook-restore.md; docs/agentes/github-ci.md; docs/agentes/mapa-repo.md; AGENTS.md
- **Checklist de conclusão:**
  - [ ] `rg -n "bun (install|dev|test|run)" docs/onboarding.md docs/runbook-restore.md AGENTS.md` → 0 ocorrências
  - [ ] `rg -n "tsconfig.strict" docs/onboarding.md docs/agentes | rg -v -i "removid"` → 0 ocorrências
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → termina sem erro
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AG-040, AG-041, AG-042, BE-043, BE-049, BE-050, LB-016, AG-018, LC-023, LC-024 → resolvido (E181)
- **Evidência a anexar:** Saída dos 3 comandos e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E182. Atualizar os guias de agentes e o AGENTS.md para o repositório de hoje

- **Rastreio:** AG-006, AG-007, AG-016, AG-017, AG-025, AG-026, AG-027, AG-031, VB-005, VB-006, VB-007, DB-002
- **Onda / ordem:** Onda 8 · depois de E074 · paralelizável com E179, E183, E184 · sequencial com E177, E178, E180, E181, E189 (mesmo arquivo)
- **Objetivo de negócio:** Os agentes que trabalham no sistema passam a ler guias que descrevem o repositório de hoje, e param de agir com base em defeitos já corrigidos.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** docs/agentes/banco.md (:54, :70-76, :94-99), regras-dominio.md (:31-33, :48-57, :83-85), github-ci.md (:46-61, :67) e mapa-repo.md (:24-35, :54) descrevem o estado anterior às PRs #43, #47, #67, #70 e #80. AGENTS.md:35 manda registrar rota no AppRouter (elas ficam em src/App.tsx) e :102, :108-122 citam contagens antigas.
- **Escopo, fazer:**
  1. banco.md: contagem de :54, agendamentos e armadilhas (:70-99) conforme a E074, e 1 parágrafo com as 3 regras de método do doc 11 (:171-177).
  2. github-ci.md :46-61 (PRs abertas no dia) e :67 (instalação real do ci.yml). regras-dominio.md :31-33, :48-57 (rotas em src/App.tsx) e :83-85.
  3. mapa-repo.md :24-35 e :54, e AGENTS.md :35, :102 e :108-122: números do dia e npm. README :120-158 e CHANGELOG: o projeto já usa o roteador v7.
  4. Conferir cada número com comando no dia da edição e rodar o guard de integridade antes do push. Editar, nunca encolher.
- **Escopo, NÃO fazer:** Não mudar regra de trabalho dos agentes, só fatos vencidos. Não detalhar falha de segurança além do que os guias já publicam.
- **Arquivos/objetos esperados:** docs/agentes/banco.md; docs/agentes/github-ci.md; docs/agentes/regras-dominio.md; docs/agentes/mapa-repo.md; AGENTS.md (mais README.md e CHANGELOG.md na parte do roteador)
- **Checklist de conclusão:**
  - [ ] `node scripts/ci/check-claude-md-integrity.mjs` → termina sem erro
  - [ ] `rg -n "13 edge functions|114 arquivos de teste|72 ocorrências|bun install" AGENTS.md` → 0 ocorrências
  - [ ] `ls supabase/migrations | wc -l` → igual ao número de migrations escrito em docs/agentes/banco.md e em docs/agentes/mapa-repo.md
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AG-006, AG-007, AG-016, AG-017, AG-025, AG-026, AG-027, AG-031, VB-005, VB-006, VB-007, DB-002 → resolvido (E182)
- **Evidência a anexar:** Saída dos comandos de contagem usados em cada número e o número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E183. Registrar o estado real de cada etapa do roteiro de Engajamento

- **Rastreio:** RM-036, CN-007, EA-096, RM-034, CN-008, CN-009
- **Onda / ordem:** Onda 8 · depois de E159 · paralelizável com E181, E182, E184
- **Objetivo de negócio:** O dono passa a ver, em um só lugar, o que do roteiro de Engajamento já foi entregue, o que está pela metade e o que falta.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D26
- **Contexto mínimo:** .lovable/plan.md ainda descreve como futuro o que entrou nas PRs #41, #49 a #62 e #71 (por exemplo :9 e :12-19) e não mudou desde a auditoria. O arquivo é escrito pelo Lovable (docs/agentes/lovable.md:13, :32) e não deve ser editado à mão. O plano fixa 150 linhas por componente (:60) e 13 componentes de clima passam disso.
- **Escopo, fazer:**
  1. Criar docs/estado/roteiro-engajamento-estado.md (nome sugerido) com 1 seção `## Etapa X` de A a H: feito, parcial ou falta, com PR e prova.
  2. Usar o resultado da E159 como prova das etapas verificadas em produção. Marcar o que falta das etapas C e D e a decisão que as destrava.
  3. Registrar que o limite de 150 linhas por componente é orientação: extrair só quando o arquivo for tocado por outro motivo.
  4. Com a D26: se o plano do Lovable ainda vale, pedir ao dono a atualização por lá; se não, dizer no documento novo que ele passa a ser a referência.
- **Escopo, NÃO fazer:** Não editar .lovable/plan.md à mão e não refatorar componente de clima nesta etapa.
- **Arquivos/objetos esperados:** docs/estado/roteiro-engajamento-estado.md (novo, nome sugerido); .lovable/plan.md (leitura); docs/agentes/lovable.md (leitura)
- **Checklist de conclusão:**
  - [ ] `rg -c "^## Etapa [A-H]" docs/estado/roteiro-engajamento-estado.md` → 8
  - [ ] `git diff --stat origin/main -- .lovable/plan.md` na branch da PR → vazio
  - [ ] Cada etapa marcada como feita cita ao menos 1 número de PR: `rg -c "#[0-9]+" docs/estado/roteiro-engajamento-estado.md` → 8 ou mais
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: RM-036, CN-007, EA-096, RM-034, CN-008, CN-009 → resolvido (E183)
- **Evidência a anexar:** Documento novo, resposta da D26 e número da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
