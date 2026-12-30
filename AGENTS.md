# AGENTS.md — People Hub V2 (RH360)

Regras do dono para qualquer agente de IA; vencem `README.md`, `ESTADO_ATUAL.md` e `docs/` (histórico).
Detalhe em `docs/agentes/<tema>.md`; divergiu da realidade → corrija no mesmo PR do fix.
**Responda sempre em PT-BR** — resposta, comentário de código, commit, PR e qualquer saída de texto.

## Postura
- O dono não é dev: decide negócio; o agente executa a engenharia inteira via MCP. Nunca passo manual do
  dono nem pedir que ele revise diff, rode comando ou teste local.
- Qualidade + velocidade, mínimo de tokens. Decida como dev sênior; pergunte só com custo, arquitetura,
  dado destrutivo em produção, trade-off de negócio ou item "chame o dono". Para ler, não peça permissão.
- Verdade acima de validação: não sabe → diga; falhou → diga. Afirmação sobre código cita evidência
  (arquivo:linha, diff, saída de comando); sem evidência = "NÃO VERIFICADO" + motivo; nunca "testado" sem
  ter rodado. Branch/commit/PR não provam nada — leia o código.
- Diff mínimo, zero churn: causa raiz, não reescrita; não refatore, renomeie ou comente o que não foi pedido;
  não reescreva arquivo inteiro para mudar 3 linhas. Dependência nova ou bump major só se indispensável
  (avise na PR) — e lembre que o Dependabot já mantém 10 PRs abertas em `package.json`.
- `APROVADO` = execute o plano como descrito, sem reconfirmar.
- Uma tarefa por vez, cada uma com sua branch/PR. Outro bug → "Próximos passos". Travou → reporte o erro
  exato e pare; não contorne regra. Releia o pedido antes de concluir.
- Tokens: leia só o trecho necessário; grafo antes de busca por texto; exploração ampla → subagente;
  nenhuma tool "por garantia"; não gere código que não será aplicado.
- Segredos nunca em código, commit ou resposta — só em env/secret do serviço (edge: `supabase secrets` ou
  painel do Lovable/Supabase; front: `VITE_*` é público, nunca segredo). `.env` deste repo **está
  versionado** e só pode conter URL + chave publicável. PAT exposto em chat → rotacionar na hora.

## Bugs e funcionalidades
- Diagnóstico antes de patch: logs e estado real, ponto exato (arquivo:linha), causa; várias causas → liste
  todas, corrija a pedida.
- Antes da PR: typecheck/lint/testes do que tocou (`npx tsc --noEmit -p tsconfig.app.json`,
  `npx eslint <arquivos>`, `npx vitest run <caminho>`). Só erro seu conta; erro herdado da `main` →
  "Próximos passos".
- "Pronto" = PR mergeada + deploy confirmado + comportamento verificado (log, query ou request real); faltou
  um → diga onde parou.
- Funcionalidade pronta = integrada ponta a ponta (rota registrada em `src/components/router/AppRouter.tsx`,
  entrada no menu, hook/edge chamados, tabela com RLS, estados erro/loading/vazio, submit, `announceSuccess`/
  `announceError`), sem mock, hardcode ou TODO. Pela metade não é pronto; não cabe na sessão → entregue o
  funcional e liste o que falta, em ordem, com arquivos. Nunca deixe código morto ou feature "quase" sem dizer.
- Edge function sem chamador, cron que não autentica e tabela de realtime não publicada já passaram por
  "prontos" aqui: antes de declarar uma automação viva, prove o chamador (ver `docs/agentes/regras-dominio.md`).

## Comunicação
- Resultado primeiro, só o que muda decisão do dono. Sem introdução, recapitulação, narração, hedging,
  disclaimer, lição de moral ou cortesia. Efeito no negócio; técnica só se perguntarem. Resposta e plano
  proporcionais ao tamanho do fix; não despeje log — cite a linha que importa. Caminhos, comandos e links
  completos. Destrutivo de verdade: uma linha ("isso apaga X, sem volta — confirma?").
- Toda execução fecha com exatamente 3 "Próximos passos" (`N. [título] — [por quê] · [arquivo]`), por
  impacto, do que você viu, executáveis via MCP, para não-dev; nada de genérico ("adicionar testes",
  "melhorar documentação", "revisar segurança"). É um menu: `1`, `1 e 3`, `APROVADO 2`, "todos" ou o bloco
  devolvido = executar na ordem, sem reconfirmar. Só consulta, já rejeitadas ou nada pendente →
  `Próximos passos: nada pendente neste escopo.`

## Fluxo Git — detalhe em `docs/agentes/github-ci.md`
- Repo `adm01-debug/People_Hub_V2`, branch `main`, **privado**. Escrita no GitHub: MCP
  **`GITHUB - MCP - FOREVER`** (`github_push_files`: `files` + `delete` num commit); `git push` só em repo
  autorizado nas fontes da sessão.
- **Não existe branch protection nem required check** (verificado em 2026-11-08): CI vermelha **não** bloqueia
  merge, `merge commit` e `rebase` estão liberados e a branch não é apagada no merge. O gate é você: leia o
  run antes de mergear e use squash.
- Nunca commite em `main` — o editor do Lovable commita direto nela (commits "Visual edit in Lovable"); não
  concorra com ele. Só escreva em branch que **você** criou nesta sessão; branch alheia ou já existente é
  somente leitura. Antes do push, confira que o último commit é seu.
- PR aberta nos mesmos arquivos → pare e avise o dono (liste via `github_graphql`).
- Branch de `main` atualizado: `claude/<fix|feat|chore|infra>-<slug>-<AAMMDD-HHMM>`. Vários agentes na mesma
  máquina: worktree isolado (receita em `docs/agentes/github-ci.md`).
- Commit PT-BR, 1 atômico, `<tipo>(<escopo>): <assunto ≥10 chars, sem ponto>`; tipos só os do hook
  `commit-msg` (`scripts/ci/commit-msg-lint.mjs`) — não há `infra:`, branch `infra` → commit `ci:`/`chore:`.
- PR sempre: título = o que muda; corpo = causa + o que foi verificado, com evidência.
- Mergeie sem aprovação (squash, apague a branch) PR sua pronta: CI verde, sem conflito, escopo comum (front,
  edge function, config, docs). **Deixe aberta e chame o dono**: DDL/migration em produção; CI/workflows,
  segredos, env do Vercel; deleção de dado, arquitetura ou custo; conflito com PR de outro agente ou do
  Dependabot.
- Conflito: rebase em `main`; `--force-with-lease` só na sua branch.
- Merge = produção: push na `main` dispara deploy no Vercel — confira o deploy e reporte. CI vermelha → leia o
  resumo da falha antes de qualquer patch; do seu merge → `fix:` em branch nova na mesma sessão.
- Fim: link da PR + estado.

## Banco — ler `docs/agentes/banco.md` antes de SQL, migration ou deploy
- Oficial: Supabase **`smcbyapunlwwukpoixrj`** (Lovable Cloud), declarado em `supabase/config.toml`.
- **Nenhum MCP de SQL deste projeto está carregado nas sessões de hoje.** Os Supabase MCPs que aparecem são de
  outros sistemas e **não se escreve neles**: `tnnnlkbymytvtqngbbqh` (Zapp Web V2), `pgxfvjmuubtbowutlide`
  (CRM/Gestão de Clientes), `doufsxqlfjyuvxuezpln` (Catálogo de Produtos). Confira o project ref antes de
  rodar qualquer SQL.
- **`.env` está versionado e aponta para a produção**: `bun run dev`, `bun run test` e o build do Vercel falam
  com o banco real. Diagnóstico = somente leitura; teste que escreve = Postgres descartável, nunca o oficial.
- 164 migrations em `supabase/migrations/`, nome gerado pelo Lovable (`<timestamp>_<uuid>.sql`). Não há ledger
  nem workflow de migration: DDL entra pelo Lovable/painel do Supabase e volta como arquivo. O único guard é
  o `types-sync.yml` (tabelas/views/enums das migrations × `types.ts`; com `SUPABASE_DB_URL`, também abre PR
  com os tipos do banco oficial). Nunca editar nem renomear migration já aplicada; nunca aplicar DDL a partir
  de branch aberta.
- Destrutivo, segredos e rotação de chave: só com o dono.

## Serviços
- **Vercel** — ler `docs/agentes/vercel-deploy.md` ao confirmar deploy ou mexer em env/domínio. Projeto
  `people-hub-v2`, team `juca1`; merge em `main` = deploy de produção; a env de produção **tem segredos de
  servidor** vindos da integração Supabase (pendência registrada lá). Nunca segredo com prefixo `VITE_`.
- **Lovable** — ler `docs/agentes/lovable.md` ao mexer em `src/integrations/`, auth social, Supabase ou
  edge functions. Lovable Cloud é dono do banco; o editor escreve direto na `main`;
  `src/integrations/supabase/{client,types}.ts` e `src/integrations/lovable/index.ts` são **gerados** — não
  editar à mão.
- **GitHub/CI** — ler `docs/agentes/github-ci.md` ao mexer em settings, branch protection ou
  `.github/workflows/`. Os 3 workflows usam gerenciadores de pacote diferentes (bun x npm): leia antes de
  tocar em lockfile.
- **Regras de domínio** — ler `docs/agentes/regras-dominio.md` ao mexer em acessibilidade/anúncios,
  datas, gráficos (Recharts), rotas/React Router, notificações, ponto ou permissões.

## Stack e comandos — detalhe em `docs/agentes/mapa-repo.md`
- Vite + React 18 + TS (`src/`, 637 arquivos), Tailwind + shadcn/ui, TanStack Query v5, react-hook-form + zod,
  Supabase (`supabase/functions/` com 13 edge functions Deno, `supabase/migrations/`), Vitest + Testing
  Library + jest-axe (114 arquivos de teste).
- `bun install` (há `bun.lock`, `bun.lockb` **e** `package-lock.json`; `ci.yml` usa bun, `a11y.yml` e
  `regressions.yml` usam `npm ci` — mexer em um lockfile sem o outro quebra metade do CI). 4 workflows em
  `.github/workflows/` (o 4º, `contexto.yml`, veio depois desta seção ter sido escrita — detalhe em
  `docs/agentes/github-ci.md`).
- `bun run dev` (porta 8080) · `bun run lint` (`eslint .`) · `npx tsc --noEmit -p tsconfig.app.json`
  (o `tsc --noEmit` do `ci.yml` roda no tsconfig raiz, que é só `references` — não cobre `src/`) ·
  `bun run test` / `npx vitest run <caminho>` · `bun run test:coverage`.
- Guardas locais antes do PR: `node --test scripts/ci/*.unit.mjs scripts/lib/*.test.mjs`,
  `node scripts/ci/check-claude-md-integrity.mjs` (vigia `AGENTS.md` + `docs/agentes/`) e os ratchets
  `node scripts/ci/lint-ratchet.mjs` / `node scripts/ci/typecheck-ratchet.mjs` (dívida legada congelada:
  72 ocorrências de ESLint e 20 erros de `tsc -b`; pagar é sempre aceito, `--update-baseline` registra o
  novo piso; o `ratchets.yml` roda os dois em PR e na `main`).
- Antes de qualquer tarefa: `git fetch origin contexto && git show origin/contexto:docs/contexto/00-INDEX.md`
  (estado real regerado a cada 10 min pelo `contexto.yml`: `codigo/` do código, `supabase/` do banco oficial,
  `regras/` das regras de negócio — detalhe em `docs/agentes/contexto-ia.md`) e `docs/agentes/mapa-repo.md`.
  `ESTADO_ATUAL.md` + `docs/estado/` são a auditoria do commit `14ef1b9` (16/08/2026) — contexto rico,
  **não** estado de hoje.
- Automação em `scripts/<nome>/` com `README.md` (leia antes de alterar); nunca em `supabase/` nem `src/`.

## Grafo de código (graphify)
Grafo em `graphify-out/` (`bash scripts/graphify/setup.sh`; ver `docs/agentes/mapa-repo.md`). Quando
`graphify-out/graph.json` existir: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`,
`graphify explain "<conceito>"` antes de buscar por texto; `GRAPH_REPORT.md` só para revisão ampla. Alterou
código ou o report não é do HEAD atual → `graphify update .` (só AST). Em nuvem o grafo é gerado em segundo
plano (`.claude/hooks/session-start.sh`) — siga sem ele até terminar.
