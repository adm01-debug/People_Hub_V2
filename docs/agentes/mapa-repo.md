# Mapa do repositório — referência para agentes

Ler quando precisar saber onde fica algo antes de buscar por texto.

## Onde olhar primeiro

| Precisa de | Leia |
|---|---|
| Regras de trabalho (banco, Git, PR, comunicação) | `AGENTS.md` + `docs/agentes/*.md` (esta pasta) |
| O que existe de verdade no sistema, por dimensão, com `arquivo:linha` | `ESTADO_ATUAL.md` + `docs/estado/01..12` — auditoria do commit `14ef1b9` (16/08/2026): **contexto, não estado de hoje** |
| Decisões de arquitetura já tomadas | `docs/adr/0001-feature-based-layout.md`, `0002-tanstack-query-as-data-layer.md`, `0003-supabase-rpc-vs-direct-query.md` |
| Contrato de acessibilidade (anúncios para leitor de tela) | `README.md` > "Accessibility — LiveAnnouncer contract" + `docs/a11y-assertive-announces.md` |
| Rotas e flags do React Router | `README.md` > "Routing — React Router v7 future flags" + `src/lib/routerFutureFlags.ts` |
| Diagrama ER, fluxos críticos e índices | `docs/architecture.md` |
| RPCs do banco | `docs/rpcs.md` — **desatualizado**: 3 das 7 RPCs listadas não existem (`docs/estado/08`); a verdade é `src/integrations/supabase/types.ts` |
| Plano de produto / backlog grande | `.lovable/plan.md` (plano do Lovable) e `CHANGELOG.md` |
| Restore / incidente de banco | `docs/runbook-restore.md`, `docs/slo.md` |
| Relatórios gerados pelo CI | `reports/` (`protected-routes-report.md`, `stderr-warnings-report.md`) — saída de script, não versionada; baixe o artefato `regression-reports` da execução mais recente do CI (job de Node 22) |

## Mapa rápido

| Onde | O que tem |
|---|---|
| `src/pages/` | 32 páginas de topo + subpastas por domínio (`avaliacao/`, `dashboard/`, `ponto/`, `notificacoes/`, `people-analytics/`, `status/`, `treinamentos/`…) |
| `src/components/` | UI por domínio: `agenda/`, `audit/`, `auth/`, `calibration/`, `charts/`, `clima/`, `dashboard/`, `evaluation/`, `feedback/`, `nine-box/`, `objectives/`, `oneonone/`, `pdi/`, `pim/`, `ponto/`, `recognition/`, `reports/`, `router/`, `succession/`, `trainings/` + `ui/` (shadcn) |
| `src/hooks/` | 72 hooks de dados/negócio (TanStack Query) + 4 arquivos de tipo (`*.types.ts`) + `pinned/`, `ponto/`, `__tests__/` |
| `src/lib/` | funções puras: `dates.ts` (parse de coluna `date`), `dashboard/`, `ponto/`, `routerFutureFlags.ts` |
| `src/schemas/` | schemas zod de formulário |
| `src/integrations/supabase/` | `client.ts` e `types.ts` — **gerados, não editar** |
| `src/integrations/lovable/` | `index.ts` (auth social do Lovable) — **gerado, não editar** |
| `src/test/` | `setup.ts`, `mocks/` (atenção: `mocks/auth.tsx` libera todo papel), `regressions/` (~70 specs), `a11y/`, `rls/`, `utils/` |
| `supabase/functions/` | 13 edge functions Deno (`analyze-sentiment`, `gdpr-*`, `migrate-helper`, `notify-*`, `ponto-insights`, `ponto-reminders`, `public-api`, `send-email`) + testes `*.test.ts` em Deno |
| `supabase/migrations/` | 164 `.sql` com nome gerado pelo Lovable (`<timestamp>_<uuid>.sql`) — fonte do schema declarado |
| `scripts/` | `protected-routes-report.mjs`, `stderr-warnings-report.mjs`, `qa-clima-end-date.sh` (soltos na raiz, legado), `ci/` (guardas), `graphify/` (grafo) |
| `.github/workflows/` | `ci.yml`, `a11y.yml`, `regressions.yml`, `contexto.yml` (ver `docs/agentes/github-ci.md`) |
| `docs/estado/` | auditoria em 12 documentos — leitura de contexto; o inventário vivo é o código |

## Automações (`scripts/`)

Automação nova vive em `scripts/<nome>/`, um subdiretório por automação, cada um com `README.md` dizendo o
que faz, como rodar e que secrets usa. Os três scripts soltos na raiz de `scripts/` são legado do CI de
regressão. Scripts em `scripts/`; a saída deles em `reports/` (ignorada pelo git, publicada como artefato `regression-reports` do CI) ou em `docs/` quando curada à mão — nunca misturar os dois. Não use
`supabase/scripts` (o CLI do Supabase é dono de `supabase/`) nem `src/scripts` (entra no bundle).
**Leia o README da automação antes de alterar.**

## Comandos

O repo tem **um** lockfile: `package-lock.json`. Os `bun.lock` e `bun.lockb` foram removidos na PR #67,
quando todos os 6 workflows passaram a usar `npm ci --ignore-scripts` (o `--ignore-scripts` existe porque o
`prepare: husky` do `package.json` não tem o que fazer no runner). Mexer só em `package-lock.json` é
suficiente; não há gerenciador paralelo para sincronizar.

- dev: `npm ci --ignore-scripts` e `npm run dev` (porta 8080, `vite.config.ts`);
- testes só do que você tocou: `npx vitest run <caminho>` (a suíte inteira tem 123 arquivos; em CI roda com
  `retry: 2`, `maxWorkers: 8` — `vitest.config.ts`);
- typecheck: `npm run typecheck` (que é `tsc -b --force`). O `-b` resolve as `references` do
  `tsconfig.json` raiz (`files: []` + `references`), então cobre `src/`; um `tsc --noEmit` puro no raiz **não
  cobre nada**. Até a PR #67 o `ci.yml` rodava exatamente esse no-op; hoje roda `npm run typecheck`. Para
  checar só um projeto: `npx tsc --noEmit -p tsconfig.app.json`. O `tsconfig.json` raiz só tem `files: []` +
  `references` (não existe `tsconfig.strict.json`); o `strict: true` está em `tsconfig.app.json` e
  `tsconfig.node.json`. Quem roda no CI é o `typecheck-ratchet`, que executa `tsc -b --force` e compara com o
  baseline em `scripts/ci/typecheck-baseline.json` (0 erros);
- lint dos arquivos tocados: `npx eslint <arquivos>` (regras `no-restricted-syntax`/`no-restricted-imports`
  em `eslint.config.js` barram armadilhas reais de Recharts e de datas — ver `regras-dominio.md`);
- guardas locais antes do PR: `node --test scripts/ci/*.unit.mjs` e
  `node scripts/ci/check-claude-md-integrity.mjs`;
- hooks do husky: `commit-msg` (`scripts/ci/commit-msg-lint.mjs`) e `pre-push` (integridade das instruções
  de agente). Instalados por `npm install` local (`prepare: husky`) — no CI o `npm ci` usa
  `--ignore-scripts` e o `prepare` é pulado de propósito.

## Grafo de código (graphify) — detalhes

`bash scripts/graphify/setup.sh` (precisa de `uv` ou `pipx`); `graphify-out/` fica no `.gitignore` — cada
clone gera o seu. Frescura: compare `git rev-parse --short HEAD` com a linha "Built from commit" de
`graphify-out/GRAPH_REPORT.md`; se divergir, `graphify update .` (só AST, sem custo de API). Os hooks
`PreToolUse` em `.claude/settings.json` chamam `graphify hook-guard` e não fazem nada onde o graphify não
estiver instalado. Em sessão de nuvem, `.claude/hooks/session-start.sh` instala o graphify e gera o grafo em
segundo plano (log em `graphify-out/.session-start.log`; pula se o grafo já é do commit atual).
