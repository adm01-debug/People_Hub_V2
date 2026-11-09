# GitHub (perímetro, CI, workflows) — referência para agentes

Ler quando mexer em branch protection, settings do repo, `.github/workflows/`, ou quando um merge ou um
workflow falhar de forma estranha.

## Escrita no GitHub

- Repo `adm01-debug/People_Hub_V2`, branch `main`, **privado** (`github_get_repo`: `"private": true`).
- **Escrita: MCP `GITHUB - MCP - FOREVER`** (`github_push_files`), que aceita `files` e `delete` no mesmo
  commit (1 commit atômico) e **sobrescreve** o arquivo — mande o conteúdo integral com apenas a mudança
  semântica e confira depois que o arquivo remoto bate com o que você testou. `git push` funciona quando o
  repositório está entre as fontes autorizadas da sessão; fora disso o proxy devolve 403 e o caminho é só o
  MCP.
- Commits: `<tipo>(<escopo>): <assunto>` com assunto ≥ 10 caracteres e sem ponto final; tipos aceitos pelo
  hook `commit-msg` (`scripts/ci/commit-msg-lint.mjs`): `feat fix docs style refactor perf test build ci
  chore security revert`. `infra` existe só como tipo de **branch** (`claude/infra-...`); no commit use
  `ci:` ou `chore:`. Via MCP o hook não roda — siga o padrão mesmo assim.
- Para listar PRs abertas com os arquivos que tocam numa chamada só, use `github_graphql`
  (`pullRequests(states:OPEN){ nodes { number headRefName files { nodes { path } } } }`);
  `github_list_pull_requests` devolve o repositório inteiro em cada nó e estoura o contexto.

## Perímetro do GitHub — estado canônico

**Regra:** qualquer mudança nos campos abaixo atualiza **esta tabela** no mesmo PR.

| Campo | Estado em 2026-11-08 | Lido por |
|---|---|---|
| Branch protection em `main` | **nenhuma regra** (`branchProtectionRules.nodes: []`) | `github_graphql` |
| Required status checks | **nenhum** — CI vermelha não bloqueia merge | `github_graphql` |
| Review obrigatório | nenhum | `github_graphql` |
| Merge | `allow_squash_merge=true` · `allow_merge_commit=true` · `allow_rebase_merge=true` · `allow_auto_merge=false` · `delete_branch_on_merge=false` | `github_get_repo` |
| Squash | `squash_merge_commit_title=COMMIT_OR_PR_TITLE` · `squash_merge_commit_message=COMMIT_MESSAGES` | `github_get_repo` |
| Homepage | `https://people-hub-v2.vercel.app` | `github_get_repo` |
| Issues abertas | 11 | `github_get_repo` |

Consequências práticas, porque nada disso é imposto pela plataforma:

- **Você é o gate.** Antes de mergear, leia o run do `CI`, do `Accessibility Tests` e do
  `Route + Smoke Regressions`. Nenhum deles é required check: um merge com CI vermelha passa calado.
- **Use squash e apague a branch à mão** (`delete_branch_on_merge` está `false`), senão o repo acumula
  branch morta.
- **Auto-merge não está disponível** (`allow_auto_merge=false`): não tente `enable_pr_auto_merge`.
- Ligar branch protection é mudança de perímetro → **chame o dono** (regra do `AGENTS.md`), não faça por
  conta própria.

## PRs abertas (fotografia de 2026-11-08 — reconfira antes de começar)

11 PRs abertas, todas de bot:

- **#15** `Bump actions/checkout from 4 to 7` → toca `.github/workflows/{ci,a11y,regressions}.yml`.
  **Qualquer mudança em workflow colide com ela**: pare e avise o dono.
- **#20, #21, #23, #24, #26, #27, #28, #29, #30, #31** (Dependabot npm) → todas tocam `package.json` e
  `package-lock.json`. **Não mexa nesses dois arquivos** sem combinar com o dono; #20 e #23 já estão
  `CONFLICTING`.

## Workflows (4 arquivos em `.github/workflows/`)

| Workflow | Gatilho | O que roda | Pegadinha |
|---|---|---|---|
| `ci.yml` (`CI`) | push/PR em `main` e `master` | `bun install` → `bun run lint` → `bunx tsc --noEmit` → `bun run test` | o `tsc --noEmit` roda no `tsconfig.json` raiz (`files: []` + `references`): **não checa `src/`**. Typecheck real = `tsc --noEmit -p tsconfig.app.json` |
| `contexto.yml` | push em `main`, agendado (10 min), `workflow_dispatch` | publica estado gerado do repo na branch `contexto` (código/banco/regras) | adicionado pela PR #35 (depois desta auditoria original); detalhe em `docs/agentes/contexto-ia.md` — arquivo de outra sessão, não desta |
| `a11y.yml` (`Accessibility Tests`) | push/PR em `main` | `npm ci` → `npx vitest run src/test/a11y` | usa **npm**, não bun: depende de `package-lock.json` |
| `regressions.yml` (`Route + Smoke Regressions`) | push/PR em `main` + `workflow_dispatch` | matriz Node 18/20, `npm ci`, guard inline de `new Date(start_date\|end_date\|due_date)`, suíte `src/test/regressions` com cobertura, `scripts/protected-routes-report.mjs`, `scripts/stderr-warnings-report.mjs`, artifacts (só no Node 20) | o guard inline é `grep` em `src/` com lista de exclusão fixa; já deu **falso positivo em comentário** (`docs/estado/08`). Os passos seguintes não têm `if: always()` no gate inicial — um falso positivo impede a suíte de rodar |

Não há workflow de deploy (front e edge functions saem por fora — ver `vercel-deploy.md` e `lovable.md`),
nem de banco, nem de CodeQL, nem lint dos próprios workflows. `dependabot.yml` acompanha `npm` e
`github-actions`, semanal, limite de 10 PRs.

**Testes que nunca rodam:** os testes Deno em `supabase/functions/**/*.test.ts` estão fora do `include` do
Vitest (`vitest.config.ts`) e não há passo `deno test` em nenhum workflow (`docs/estado/08`). Mexeu numa edge
function → rode o teste à mão (`deno test`) e diga na PR que rodou.

## Guards que você pode rodar antes do PR

- `node --test scripts/ci/*.unit.mjs` — testes dos próprios guards;
- `node scripts/ci/check-claude-md-integrity.mjs` — exige as 8 seções do `AGENTS.md` e barra o conjunto
  `AGENTS.md` + `CLAUDE.md` + `docs/agentes/*.md` encolher mais de 30% (ou qualquer arquivo vigiado encolher
  mais de 50%) em relação à base; em CI a base seria a `main` buscada (`CLAUDE_MD_BASE=FETCH_HEAD`).
  **Hoje ele não está ligado em nenhum workflow** porque `ci.yml` está travado pela PR #15 — roda no
  `pre-push` e à mão;
- `npx tsc --noEmit -p tsconfig.app.json`, `npx eslint <arquivos>`, `npx vitest run <caminho>`.

## Vários agentes na mesma máquina — worktree isolado

Branch é recurso compartilhado: dois agentes no mesmo clone colidem. Localmente, trabalhe em worktree:

```bash
BRANCH="claude/fix-<slug>-$(date +%y%m%d-%H%M)"
WORKSPACE="$HOME/worktrees/${BRANCH//\//-}"
git fetch origin main
git worktree add "$WORKSPACE" -b "$BRANCH" origin/main && cd "$WORKSPACE"
[ "$(git branch --show-current)" = "$BRANCH" ] || exit 1
# ... trabalhar, commit, push, PR ...
git worktree remove "$WORKSPACE" --force && git worktree prune
```

Em sessão de nuvem (um clone por sessão) o worktree é desnecessário: a branch da sessão já é isolada.
