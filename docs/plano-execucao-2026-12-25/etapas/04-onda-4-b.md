# Onda 4: etapas E101 a E108

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 4: Decidir cada peça construída e não ligada: ligar as baratas, remover as sem uso.

### E101. Resolver a camada de tradução sem uso: remover ou adotar

- **Rastreio:** EA-061, UI-010, HK-014, LC-019
- **Onda / ordem:** Onda 4 · paralelizável com E099, E100, E102
- **Objetivo de negócio:** O sistema deixa de fazer duas consultas inúteis a cada carregamento, ou o dono assume a tradução como trabalho planejado.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D07
- **Contexto mínimo:** Na main, `I18nProvider` (`src/App.tsx:12,87,132`) faz 2 consultas ao banco por carga e nenhum componente usa `useI18n` nem `useTranslation`. A PR #87 liga só o menu lateral e traz uma migration de seed. Recomendação: remover, salvo se a decisão D07 pedir outro idioma.
- **Escopo, fazer:**
  1. Se D07 = só português: tirar o import e o `<I18nProvider>` de `src/App.tsx`, apagar `src/hooks/useI18n.tsx` e pedir ao dono para fechar a PR #87.
  2. Se D07 = outro idioma: revisar o diff da PR #87, pedir aprovação (tem migration) e mergear se íntegra; registrar as telas ainda sem tradução.
  3. Nos dois casos, conferir com `rg -n "useI18n|I18nProvider" src` que o resultado bate com o caminho escolhido.
- **Escopo, NÃO fazer:** Não apagar as tabelas de tradução do banco nem escrever na branch da PR #87.
- **Arquivos/objetos esperados:** src/App.tsx; src/hooks/useI18n.tsx; src/components/layout/AppSidebar.tsx (só pela PR #87)
- **Checklist de conclusão:**
  - [ ] Caminho remover: `rg -n "useI18n|I18nProvider|useTranslation" src` → 0 ocorrências
  - [ ] Caminho remover, em produção: recarregar a página inicial → nenhuma requisição a `i18n_languages` ou `i18n_translations` (evidência: captura do painel de rede)
  - [ ] Caminho adotar: PR #87 mergeada e seed aplicado em produção com aprovação registrada
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: EA-061, UI-010, HK-014, LC-019 → resolvido (E101)
- **Evidência a anexar:** Decisão D07 registrada e captura do painel de rede ou número da PR #87.
- **Rollback:** Reverter a PR; no caminho adotar, a migration inversa apaga as linhas semeadas.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E102. Remover o script de QA manual que nada chama

- **Rastreio:** BE-054
- **Onda / ordem:** Onda 4 · paralelizável com E100, E101, E104 · sequencial com E093, E098, E103, E105 (mesmo arquivo)
- **Objetivo de negócio:** Sai do repositório um roteiro manual de conferência que ninguém segue e que exigia acesso direto ao banco.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `scripts/qa-clima-end-date.sh` é um roteiro manual que precisa de acesso direto ao banco. Nada o chama: fora do próprio arquivo e dos documentos de estado, a única referência é `docs/agentes/mapa-repo.md:34`, que já o trata como legado.
- **Escopo, fazer:**
  1. Repetir `rg -n "qa-clima-end-date" scripts docs/agentes .github package.json` e confirmar que só o próprio arquivo e o `mapa-repo.md` aparecem.
  2. Apagar `scripts/qa-clima-end-date.sh`.
  3. Tirar a menção ao script da linha 34 de `docs/agentes/mapa-repo.md`.
- **Escopo, NÃO fazer:** Não remover os outros scripts da pasta nem os testes de data da pesquisa de clima.
- **Arquivos/objetos esperados:** scripts/qa-clima-end-date.sh; docs/agentes/mapa-repo.md
- **Checklist de conclusão:**
  - [ ] `rg -n "qa-clima-end-date" scripts docs/agentes .github package.json` → 0 ocorrências
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: BE-054 → resolvido (E102)
- **Evidência a anexar:** Saída da busca e link da PR.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E103. Parar de versionar os relatórios gerados pelo CI

- **Rastreio:** EA-064, BE-056, LC-022, AG-049
- **Onda / ordem:** Onda 4 · paralelizável com E100, E101, E104 · sequencial com E093, E098, E102, E105 (mesmo arquivo)
- **Objetivo de negócio:** Quem consulta os relatórios de rotas e de avisos passa a ver o resultado da última execução, e não uma cópia parada desde agosto.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `reports/` tem 5 arquivos versionados; o último commit da pasta é de 11/08/2026 e o relatório declara 22 rotas, contra 32 protegidas no `src/App.tsx` de hoje. O `regressions.yml:107-113` já publica a pasta como artefato. `docs/agentes/regras-dominio.md:57-58` e `mapa-repo.md:18` apontam para os arquivos versionados.
- **Escopo, fazer:**
  1. Rodar `git rm -r --cached reports` e acrescentar `reports/` ao `.gitignore`.
  2. Nos dois guias, dizer que os relatórios são o artefato `regression-reports` de cada execução do CI.
  3. Conferir na execução do CI da PR que o artefato foi publicado (ele sobe só no job de Node 22).
- **Escopo, NÃO fazer:** Não mexer em `.github/workflows/regressions.yml` nem nos scripts que geram os relatórios.
- **Arquivos/objetos esperados:** reports/; .gitignore; docs/agentes/regras-dominio.md; docs/agentes/mapa-repo.md
- **Checklist de conclusão:**
  - [ ] `git ls-files reports` → vazio
  - [ ] `git check-ignore reports/x.json` → imprime o caminho (está ignorado)
  - [ ] Execução do Route + Smoke Regressions na PR → artefato `regression-reports` presente (evidência: link da execução)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-064, BE-056, LC-022, AG-049 → resolvido (E103)
- **Evidência a anexar:** Saída dos dois comandos e link da execução com o artefato.
- **Rollback:** Reverter a PR (os 5 arquivos voltam ao git).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E104. Fazer o relatório de rotas protegidas enxergar as rotas com exigência de papel

- **Rastreio:** BE-055
- **Onda / ordem:** Onda 4 · paralelizável com E102, E103, E105
- **Objetivo de negócio:** O relatório de rotas protegidas passa a incluir as telas de administrador, que são as mais sensíveis e hoje ficam de fora.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `scripts/protected-routes-report.mjs:34-35` só reconhece `<Protected>` sem atributos. O `src/App.tsx` de hoje tem 27 rotas assim e 5 com `role="admin"`, que não entram no relatório. O script tem ocorrências registradas em `scripts/ci/eslint-baseline.json`.
- **Escopo, fazer:**
  1. Alterar a expressão regular para aceitar atributos em `<Protected ...>` e capturar o valor de `role` quando existir.
  2. Incluir o papel exigido em cada rota do JSON (campo `role`) e uma coluna na tabela do Markdown.
  3. Rodar o script e conferir o total; rodar `node scripts/ci/lint-ratchet.mjs` e confirmar que não surgiu ocorrência nova.
- **Escopo, NÃO fazer:** Não alterar `src/App.tsx`, o teste de smoke nem o workflow; não commitar a saída gerada em `reports/`.
- **Arquivos/objetos esperados:** scripts/protected-routes-report.mjs
- **Checklist de conclusão:**
  - [ ] `node scripts/protected-routes-report.mjs && node -p "require('./reports/protected-routes-report.json').summary.totalRoutes"` → 32 (recontar se o `App.tsx` tiver mudado)
  - [ ] `rg -c '"role": "admin"' reports/protected-routes-report.json` → 5
  - [ ] `node scripts/ci/lint-ratchet.mjs` → código de saída 0
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: BE-055 → resolvido (E104)
- **Evidência a anexar:** Saída dos três comandos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E105. Tirar da configuração de TypeScript e de Tailwind o que não vale para o código

- **Rastreio:** LB-015, LB-018
- **Onda / ordem:** Onda 4 · paralelizável com E104, E106, E107 · sequencial com E093, E094, E098, E102, E103 (mesmo arquivo)
- **Objetivo de negócio:** A configuração deixa de sugerir que o código roda com checagem frouxa e de procurar estilos em pastas que não existem.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O `tsconfig.json` da raiz declara `noImplicitAny`, `noUnusedLocals`, `noUnusedParameters` e `strictNullChecks` como `false`, mas tem `files: []`: quem rege `src` é `tsconfig.app.json`, com `strict: true`. `tailwind.config.ts:6` varre `./pages`, `./components` e `./app`, que não existem na raiz.
- **Escopo, fazer:**
  1. Tirar do `tsconfig.json` da raiz as 4 opções que não regem nada; manter `allowJs`, `paths`, `skipLibCheck`, `files` e `references`.
  2. Em `tailwind.config.ts`, deixar em `content` só `./src/**/*.{ts,tsx}`.
  3. Corrigir `docs/agentes/mapa-repo.md:59-60`, que cita `strictNullChecks: false` na raiz e o `tsconfig.strict.json` removido na PR #88.
  4. Rodar `npm run typecheck` e `npm run build`, antes e depois, e comparar o tamanho do CSS gerado.
- **Escopo, NÃO fazer:** Não alterar `tsconfig.app.json` nem `tsconfig.node.json`; não mexer em tema ou animações do Tailwind.
- **Arquivos/objetos esperados:** tsconfig.json; tailwind.config.ts; docs/agentes/mapa-repo.md
- **Checklist de conclusão:**
  - [ ] `rg -n "strictNullChecks|noImplicitAny|noUnused" tsconfig.json` → 0 ocorrências
  - [ ] `rg -n "\./(pages|components|app)/" tailwind.config.ts` → 0 ocorrências
  - [ ] `npm run typecheck && npm run build` → 0 erros; CSS em `dist/assets` com tamanho igual ao de antes (diferença menor que 1%)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: LB-015, LB-018 → resolvido (E105)
- **Evidência a anexar:** Saída das buscas e tamanho do CSS antes e depois.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E106. Validar as variáveis de ambiente na entrada do app

- **Rastreio:** LB-012
- **Onda / ordem:** Onda 4 · paralelizável com E104, E105, E107
- **Objetivo de negócio:** Se a configuração de publicação vier incompleta, a tela mostra um aviso claro em vez de uma página em branco.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/integrations/supabase/client.ts:5-6,11` lê as duas variáveis e cria o cliente sem checar; o arquivo é gerado e não deve ser editado. `src/main.tsx` (5 linhas) importa `App` de forma estática, então o cliente é criado antes de qualquer código de `main.tsx` rodar.
- **Escopo, fazer:**
  1. Criar em `src/lib/` uma função pura que recebe o ambiente e devolve os nomes das variáveis obrigatórias ausentes, com teste.
  2. Em `src/main.tsx`, chamar a função antes de carregar o app e trocar o import estático de `App` por `import()` depois da checagem.
  3. Se faltar variável, escrever no `#root` uma mensagem em português com o nome da variável ausente (nunca o valor) e não montar o app.
- **Escopo, NÃO fazer:** Não editar `src/integrations/supabase/client.ts` nem mostrar valor de variável em tela ou log.
- **Arquivos/objetos esperados:** src/main.tsx; src/lib/env.ts (novo; ⚠ confirmar que o nome está livre); src/lib/__tests__/env.test.ts (novo)
- **Checklist de conclusão:**
  - [ ] `git diff --stat origin/main -- src/integrations/supabase/client.ts` → vazio
  - [ ] `npx vitest run src/lib/__tests__/env.test.ts` → passa (casos: tudo presente, URL ausente, chave ausente)
  - [ ] `VITE_SUPABASE_URL= npm run build && npm run preview` → a página mostra o aviso com o nome da variável (evidência: captura de tela)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: LB-012 → resolvido (E106)
- **Evidência a anexar:** Saída do teste e captura do aviso no preview local.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E107. Criar o modelo de variáveis de ambiente só com nomes

- **Rastreio:** LB-010, LB-011
- **Onda / ordem:** Onda 4 · paralelizável com E105, E106, E108
- **Objetivo de negócio:** Quem instala o sistema passa a ter uma lista das configurações necessárias, só com nomes e sem nenhum valor.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Não existe `.env.example` (`git ls-files '.env*'` devolve só `.env`). O código lê `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e, opcional, `VITE_LOG_LEVEL` (`src/lib/logger.ts:47`). `VITE_SUPABASE_PROJECT_ID` está no `.env`, mas nenhum código o lê.
- **Escopo, fazer:**
  1. Criar `.env.example` só com nomes e comentários, sem valor: as duas variáveis obrigatórias e `VITE_LOG_LEVEL` como opcional.
  2. Anotar `VITE_SUPABASE_PROJECT_ID` como não lida pelo código (⚠ confirmar na execução se a plataforma de publicação a usa).
  3. Citar o arquivo na parte de instalação do `README.md`.
- **Escopo, NÃO fazer:** Não alterar nem remover o `.env` versionado (é a E128) e não copiar valor nenhum para o modelo.
- **Arquivos/objetos esperados:** .env.example (novo); README.md
- **Checklist de conclusão:**
  - [ ] `grep -vE '^(#|$)' .env.example | grep -cE '=.+'` → 0 (nenhum valor preenchido)
  - [ ] `rg -c "VITE_SUPABASE_URL|VITE_SUPABASE_PUBLISHABLE_KEY|VITE_LOG_LEVEL" .env.example` → 3 ou mais
  - [ ] `rg -n "\.env\.example" README.md` → ao menos 1 ocorrência
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: LB-010, LB-011 → resolvido (E107)
- **Evidência a anexar:** Conteúdo do `.env.example` (só nomes) e saída dos comandos.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E108. Tirar o atalho que desliga a checagem de tipos na consulta de headcount

- **Rastreio:** HK-013
- **Onda / ordem:** Onda 4 · paralelizável com E106, E107, E109
- **Objetivo de negócio:** Um erro de nome ou de coluna na consulta de headcount passa a ser pego antes da publicação, e não na tela do gestor.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useHeadcount.ts:14` consulta a view com `as never`, o que desliga a checagem de tipos. A view já está tipada em `src/integrations/supabase/types.ts:7021-7026`, com as duas colunas anuláveis; `HeadcountRow` (:4-7) as declara obrigatórias. Único consumidor: `HeadcountWidget.tsx:20`.
- **Escopo, fazer:**
  1. Remover `as never` e o `as HeadcountRow[]` final, deixando o tipo vir do schema gerado.
  2. Converter cada linha para `HeadcountRow` tratando nulo de forma explícita: descartar linha sem departamento e usar 0 para total nulo.
  3. Conferir que `HeadcountWidget.tsx` compila sem mudança.
- **Escopo, NÃO fazer:** Não editar `types.ts` (gerado) nem mudar a view no banco.
- **Arquivos/objetos esperados:** src/hooks/useHeadcount.ts
- **Checklist de conclusão:**
  - [ ] `rg -n "as never" src/hooks/useHeadcount.ts` → 0 ocorrências
  - [ ] `npm run typecheck` → 0 erros
  - [ ] Em produção: o cartão de headcount do Dashboard mostra os mesmos departamentos e totais de antes (evidência: capturas antes e depois)
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: HK-013 → resolvido (E108)
- **Evidência a anexar:** Saída do typecheck e capturas do Dashboard antes e depois.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
