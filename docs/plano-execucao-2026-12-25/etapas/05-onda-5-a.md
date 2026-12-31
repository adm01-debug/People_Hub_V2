# Onda 5: etapas E116 a E123

> Parte do [plano de 200 etapas](../PLANO_200_ETAPAS.md) do People Hub V2. Leia antes as regras globais de execução no plano. Objetivo da onda 5: Fazer os testes automáticos reprovarem de verdade, testar permissão, reduzir vulnerabilidades e endurecer a publicação.

### E116. Fazer a suíte de regressão reprovar o workflow quando um teste quebra

- **Rastreio:** EA-024, BE-005, AG-017
- **Onda / ordem:** Onda 5 · paralelizável com E120, E121, E122 · sequencial com E125, E127 (mesmo arquivo)
- **Objetivo de negócio:** Um teste de regressão quebrado passa a deixar o aviso vermelho na PR, em vez de passar sem ninguém ver.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em `.github/workflows/regressions.yml:84`, o passo da suíte termina em `| tee reports/vitest-stderr.log || true`: teste vermelho não reprova o workflow, e o comentário das linhas 75-77 diz o contrário. `docs/agentes/github-ci.md:67,70` e `regras-dominio.md:31-33` descrevem os workflows como eram antes das correções.
- **Escopo, fazer:**
  1. Rodar `npx vitest run src/test/regressions` na main e confirmar que passa; se falhar, parar e avisar o dono antes de ligar o bloqueio.
  2. Com aprovação do dono, remover `|| true` da linha 84 e corrigir o comentário das linhas 75-77.
  3. Atualizar os dois guias para o estado real: exclusões do guard de datas, `if: always()` nos passos seguintes e instalação do `ci.yml`.
- **Escopo, NÃO fazer:** Não alterar os outros passos do workflow, a matriz de Node nem os testes.
- **Arquivos/objetos esperados:** .github/workflows/regressions.yml; docs/agentes/github-ci.md; docs/agentes/regras-dominio.md
- **Checklist de conclusão:**
  - [ ] `rg -n "\|\| true" .github/workflows/regressions.yml` → só 1 ocorrência, a do guard de datas (linha 54)
  - [ ] Execução do workflow na PR → jobs de Node 22 e 24 verdes e artefato `regression-reports` publicado (evidência: link)
  - [ ] Em branch descartável, um teste de regressão forçado a falhar → job vermelho (evidência: link; branch apagada depois)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-024, BE-005 → resolvido (E116)
- **Evidência a anexar:** Links da execução verde e da execução vermelha de prova.
- **Rollback:** Reverter a PR (o `|| true` volta).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E117. Tirar o branch inexistente do gatilho e impedir pipelines concorrentes

- **Rastreio:** EA-025, BE-024, EA-026, BE-029
- **Onda / ordem:** Onda 5 · depois de E116 · paralelizável com E120, E121, E123 · sequencial com E122, E125, E126, E127 (mesmo arquivo)
- **Objetivo de negócio:** As verificações automáticas deixam de escutar um ramo que não existe e de gastar tempo com execuções já superadas.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `.github/workflows/ci.yml:5,7` escuta `main` e `master`, e `master` não existe. `ci.yml`, `a11y.yml` e `regressions.yml` não têm bloco `concurrency` (os outros três workflows têm): cada push novo na mesma branch deixa a execução antiga rodando até o fim.
- **Escopo, fazer:**
  1. Pedir aprovação do dono (mudança de workflow).
  2. Em `ci.yml`, deixar `branches: [main]` nas linhas 5 e 7.
  3. Nos 3 workflows, acrescentar `concurrency` com grupo por workflow e ref e `cancel-in-progress: true`, no molde de `ratchets.yml:28-30`.
  4. Atualizar a coluna Gatilho do `ci.yml` na tabela de `docs/agentes/github-ci.md:67`.
- **Escopo, NÃO fazer:** Não mudar passos, versões de Node nem as ações fixadas por hash; não tocar nos outros três workflows.
- **Arquivos/objetos esperados:** .github/workflows/ci.yml; .github/workflows/a11y.yml; .github/workflows/regressions.yml; docs/agentes/github-ci.md
- **Checklist de conclusão:**
  - [ ] `rg -n "master" .github/workflows` → 0 ocorrências
  - [ ] `rg -l "^concurrency:" .github/workflows` → a lista inclui `ci.yml`, `a11y.yml` e `regressions.yml`
  - [ ] Dois pushes seguidos na branch da PR → a execução antiga do CI aparece como cancelada (evidência: links das duas execuções)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-025, BE-024, EA-026, BE-029 → resolvido (E117)
- **Evidência a anexar:** Saída das buscas e links das duas execuções.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E118. Rodar no CI os testes das funções de servidor

- **Rastreio:** EA-027, BE-006, TS-031, AG-019
- **Onda / ordem:** Onda 5 · depois de E117 · paralelizável com E120, E121, E122 · sequencial com E119, E125, E126, E127 (mesmo arquivo)
- **Objetivo de negócio:** Os testes das funções de servidor deixam de ficar parados no repositório sem nunca rodar.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D44
- **Contexto mínimo:** Há 3 arquivos de teste Deno (615 linhas) em `supabase/functions/notify-training-deadlines/` e `notify-sensitive-action-bursts/`. Nenhum workflow roda `deno test` e o Vitest só inclui `src/`. Os 3 leem a chave mestra do ambiente e chamam a função publicada: sem segredo, hoje nenhum deles consegue rodar.
- **Escopo, fazer:**
  1. Condição: seguir a decisão D44. Recomendação: rodar no CI só o que não precisa de segredo; nunca apontar teste para produção.
  2. Fazer os testes que exigem a chave mestra serem pulados com aviso quando a variável faltar (`ignore` do `Deno.test`), sem mudar o que testam.
  3. Com aprovação do dono, criar job com `setup-deno` (ação fixada por hash) rodando `deno test supabase/functions`, sem segredo configurado.
  4. Atualizar o trecho Testes que nunca rodam em `docs/agentes/github-ci.md:79-81` com o que roda e o que fica pulado.
- **Escopo, NÃO fazer:** Não cadastrar a chave mestra de produção no GitHub nem deixar teste chamar função publicada em produção.
- **Arquivos/objetos esperados:** .github/workflows/ (job novo; ⚠ confirmar com o dono em qual arquivo); supabase/functions/notify-training-deadlines/index.test.ts; supabase/functions/notify-training-deadlines/_probe.test.ts; supabase/functions/notify-sensitive-action-bursts/index.test.ts; docs/agentes/github-ci.md
- **Checklist de conclusão:**
  - [ ] `rg -n "deno test" .github/workflows` → ao menos 1 ocorrência
  - [ ] `rg -n "SERVICE_ROLE" .github/workflows` → 0 ocorrências
  - [ ] Execução do job na PR → verde, com o log dizendo quantos testes rodaram e quantos foram pulados (evidência: link da execução)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-027, BE-006, TS-031, AG-019 → resolvido (E118)
- **Evidência a anexar:** Link da execução com a contagem de testes rodados e pulados.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E119. Ligar no CI o guard de integridade das instruções de agente

- **Rastreio:** AG-020
- **Onda / ordem:** Onda 5 · depois de E117 · paralelizável com E120, E121, E122 · sequencial com E118, E125, E126, E127 (mesmo arquivo)
- **Objetivo de negócio:** As instruções que orientam os agentes de IA ficam protegidas contra apagamento também nas PRs, e não só na máquina de quem envia.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `scripts/ci/check-claude-md-integrity.mjs` só roda no `pre-push` local (`.husky/pre-push:5`); nenhum workflow o chama. Em CI ele precisa da base em `CLAUDE_MD_BASE` (:104), senão compara o arquivo com ele mesmo. O `ratchets.yml` faz checkout com `fetch-depth: 1` e `persist-credentials: false`.
- **Escopo, fazer:**
  1. Pedir aprovação do dono (mudança de workflow).
  2. Em `ratchets.yml`, acrescentar passo só em `pull_request`: `git fetch origin main --depth=1` e rodar o guard com `CLAUDE_MD_BASE=FETCH_HEAD`.
  3. ⚠ confirmar na execução: se o repositório virar privado (E127), o `git fetch` sem credencial persistida precisa de token.
  4. Atualizar `docs/agentes/github-ci.md:86-91`, que hoje diz que o guard não está ligado em nenhum workflow.
- **Escopo, NÃO fazer:** Não mudar os limites do guard nem os outros passos do `ratchets.yml`.
- **Arquivos/objetos esperados:** .github/workflows/ratchets.yml; docs/agentes/github-ci.md
- **Checklist de conclusão:**
  - [ ] `rg -n "check-claude-md-integrity|CLAUDE_MD_BASE" .github/workflows/ratchets.yml` → as duas expressões aparecem no mesmo passo
  - [ ] Execução do Ratchets na PR → passo do guard verde (evidência: link da execução)
  - [ ] Em branch descartável, apagar uma seção obrigatória do `AGENTS.md` → passo vermelho (evidência: link; branch apagada depois)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: AG-020 → resolvido (E119)
- **Evidência a anexar:** Links da execução verde e da execução vermelha de prova.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E120. Fazer o lint tratar o código das funções de servidor como Deno

- **Rastreio:** BE-036
- **Onda / ordem:** Onda 5 · paralelizável com E118, E119, E121
- **Objetivo de negócio:** A checagem de estilo de código passa a analisar as funções de servidor com as regras do ambiente em que elas realmente rodam.
- **Tipo:** ci · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `eslint.config.js:8` só ignora `dist`, e o bloco de `**/*.{ts,tsx}` (:17-23) aplica `globals.browser` a tudo, inclusive `supabase/functions/**`. O `lint-ratchet` recusa rodar se o `eslint.config.js` mudar sem regenerar o baseline (`scripts/ci/lint-ratchet.mjs:354-360`).
- **Escopo, fazer:**
  1. Tirar `supabase/functions/**` do bloco de navegador (`ignores` do bloco) e criar bloco próprio para esses arquivos com o global `Deno`.
  2. No bloco novo, manter as regras recomendadas de TypeScript e não aplicar as de React.
  3. Rodar `npx eslint supabase/functions` antes e depois e anotar a contagem.
  4. Regenerar o baseline com `node scripts/ci/lint-ratchet.mjs --update-baseline` e explicar na PR qualquer diferença de contagem.
- **Escopo, NÃO fazer:** Não corrigir código das funções nesta etapa nem afrouxar regra para arquivos de `src`.
- **Arquivos/objetos esperados:** eslint.config.js; scripts/ci/eslint-baseline.json
- **Checklist de conclusão:**
  - [ ] `rg -n "supabase/functions" eslint.config.js` → ao menos 2 ocorrências (exclusão do bloco de navegador e bloco próprio com `Deno`)
  - [ ] `node scripts/ci/lint-ratchet.mjs` → código de saída 0
  - [ ] Diff de `scripts/ci/eslint-baseline.json` → `eslintConfigSha256` novo; número de itens em `issues` antes e depois registrado na PR
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: BE-036 → resolvido (E120)
- **Evidência a anexar:** Contagem do ESLint antes e depois e diff do baseline.
- **Rollback:** Reverter a PR (config e baseline voltam juntos).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E121. Corrigir o cálculo de cobertura que conta arquivos de teste

- **Rastreio:** TS-037
- **Onda / ordem:** Onda 5 · paralelizável com E119, E120, E123
- **Objetivo de negócio:** O percentual de cobertura de testes passa a medir só o código do produto, sem ser inflado pelos próprios arquivos de teste.
- **Tipo:** testes · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `vitest.config.ts:32` exclui da cobertura só `src/test/**`, `src/**/*.test.tsx` e `src/integrations/**`. Os 52 arquivos `*.test.ts` de `src` e os que ficam em pastas `__tests__` entram na conta como se fossem código do produto.
- **Escopo, fazer:**
  1. Em `vitest.config.ts:32`, trocar `src/**/*.test.tsx` por `src/**/*.{test,spec}.{ts,tsx}` e acrescentar `src/**/__tests__/**`.
  2. Rodar `npm run test:coverage` antes e depois e registrar o percentual de linhas dos dois.
  3. Anotar o número de depois no inventário: ele é a base da E122.
- **Escopo, NÃO fazer:** Não criar `thresholds` (é a E122) nem mexer no `include` dos testes.
- **Arquivos/objetos esperados:** vitest.config.ts
- **Checklist de conclusão:**
  - [ ] `rg -c "\{test,spec\}\.\{ts,tsx\}" vitest.config.ts` → 2 (include dos testes e exclude da cobertura)
  - [ ] `npm run test:coverage` → a tabela de cobertura não lista nenhum arquivo `*.test.ts` nem de `__tests__`
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: TS-037 → resolvido (E121)
- **Evidência a anexar:** Percentual de linhas antes e depois, com a saída do comando.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E122. Medir a cobertura real e travar o piso, ou declarar a meta como intenção

- **Rastreio:** EA-041, BE-045, AG-038
- **Onda / ordem:** Onda 5 · depois de E121 · paralelizável com E118, E119, E120 · sequencial com E117, E123, E124, E125, E140 (mesmo arquivo)
- **Objetivo de negócio:** A meta de cobertura de testes passa a ser um número real e conferido, ou fica declarada como intenção, sem promessa vazia.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D12
- **Contexto mínimo:** `docs/slo.md:22` promete mais de 70% de cobertura de linhas em `src/`, mas `vitest.config.ts:28-33` não tem `thresholds` e nenhum workflow reprova por cobertura. O `regressions.yml` mede só `src/test/regressions`. O percentual real da suíte inteira não está registrado.
- **Escopo, fazer:**
  1. Depois da E121, medir com `npm run test:coverage` na main e registrar o percentual de linhas em `docs/slo.md`, com data.
  2. Se D12 = regra: com aprovação do dono, gravar `thresholds.lines` no piso medido (arredondado para baixo) e fazer o `ci.yml` rodar com cobertura.
  3. Se D12 = intenção: escrever em `docs/slo.md:22` que 70% é meta desejada, sem bloqueio, ao lado do número medido.
- **Escopo, NÃO fazer:** Não fixar 70% como piso se a medição der menos; não escrever teste novo só para subir o número.
- **Arquivos/objetos esperados:** docs/slo.md; vitest.config.ts (só se D12 = regra); .github/workflows/ci.yml (só se D12 = regra)
- **Checklist de conclusão:**
  - [ ] `rg -n "medid" docs/slo.md` → a seção 3 (Qualidade) traz o percentual medido e a data
  - [ ] Se D12 = regra: `rg -c "thresholds" vitest.config.ts` → 1 e `npm run test:coverage` → código de saída 0
  - [ ] Se D12 = regra: execução do CI na PR com o passo de cobertura verde (evidência: link da execução)
  - [ ] Aprovação humana registrada (quem/quando) antes de mergear
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Inventário atualizado: EA-041, BE-045, AG-038 → resolvido (E122)
- **Evidência a anexar:** Decisão D12 registrada, percentual medido e link da execução.
- **Rollback:** Reverter a PR.
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.

### E123. Mover as bibliotecas de teste para dependências de desenvolvimento e medir as vulnerabilidades de produção

- **Rastreio:** EA-051, EA-090, LC-004, AG-039
- **Onda / ordem:** Onda 5 · depois de E095 · paralelizável com E120, E121, E126 · sequencial com E122, E140 (mesmo arquivo)
- **Objetivo de negócio:** A contagem de falhas de segurança do que vai para produção deixa de incluir ferramentas que só servem para testar.
- **Tipo:** codigo-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Em `package.json`, `vitest`, `jsdom`, `jest-axe`, `@types/jest-axe` e três `@testing-library/*` estão em `dependencies`; `npm audit --omit=dev` os conta como produção. `docs/slo.md:27-34` registra 20 vulnerabilidades (2 críticas, 12 altas). O número de hoje não foi medido na revalidação (sem rede).
- **Escopo, fazer:**
  1. Rodar `npm audit --omit=dev` na main e registrar o total por severidade (medição de antes).
  2. Mover os 7 pacotes de teste para `devDependencies` com `npm install --save-dev`, nas mesmas versões; o lock é atualizado junto.
  3. Rodar `npm ci`, `npm run test` e `npm run build`; repetir o audit e registrar o total de depois.
  4. Atualizar `docs/slo.md:30-34` com os dois números e a data; avisar na PR que ela mexe em dependências.
- **Escopo, NÃO fazer:** Não rodar `npm audit fix` nem subir versão de pacote aqui (é a E124).
- **Arquivos/objetos esperados:** package.json; package-lock.json; docs/slo.md
- **Checklist de conclusão:**
  - [ ] `node -p "const d=require('./package.json').dependencies;['vitest','jsdom','jest-axe'].filter(k=>d[k]).length"` → 0
  - [ ] `npm ci && npm run test && npm run build` → os três terminam sem erro
  - [ ] `npm audit --omit=dev --json` → totais por severidade de antes e de depois registrados em `docs/slo.md`
  - [ ] CI da PR verde e PR mergeada na main (nº registrado)
  - [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado)
  - [ ] Inventário atualizado: EA-090, AG-039 → resolvido (E123)
- **Evidência a anexar:** Saída do audit antes e depois e diff do `package.json`.
- **Rollback:** Reverter a PR (restaura `package.json` e o lock).
- **Se travar:** registrar o bloqueio nesta etapa e parar; não pular nem ampliar escopo.
