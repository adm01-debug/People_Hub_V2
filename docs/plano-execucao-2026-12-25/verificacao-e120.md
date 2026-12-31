# Verificação E120 — lint das funções de servidor como Deno (BE-036)

Data: 2026-12-31 (UTC) · Base: `main` `95a938e2` (merge da E080, PR #162).

## Resumo

- **Antes:** `./node_modules/.bin/eslint supabase/functions` → exit 0, **0 problemas**, mas por
  omissão: o bloco `**/*.{ts,tsx}` de `eslint.config.js:17-23` aplicava `globals.browser` aos 18
  arquivos de `supabase/functions/**`; `Deno` não era global conhecido e, sem reclamar, `Deno.env`,
  `Deno.serve` e `Deno.test` passavam sem análise do ambiente real (Deno).
- **Depois** (com a análise Deno ativa): apareceu **1 problema** em 18 arquivos —
  `supabase/functions/notify-training-deadlines/index.ts`, `isoDayOffset` definida e nunca usada
  (`@typescript-eslint/no-unused-vars`). Ela foi removida no mesmo PR (`fix(eslint)`): 12 linhas
  mortas, zero chamadas no repositório. Com a remoção: `eslint supabase/functions` → **exit 0, 0 problemas**
  em 18 arquivos. O código das funções passou a ser analisado com o ambiente Deno real (`Deno.env` 50 usos,
  `Deno.test` 17, `Deno.serve` 13; os 2 `serve(...)` importados de `deno.land` continuam cobertos pelo import).
- **`globals@15.15.0` não exporta `deno`/`Deno`** (chaves conferidas: amd … vitest, webextensions,
  worker, wsh, yui — nenhuma chave `deno`). Por isso o bloco declara `Deno: "readonly"` à mão, e
  `...globals.es2023` + `...globals.node` para `Response`, `ReadableStream`, `process` etc.
- O bloco novo (`eslint.config.js`, linhas 92-114, `files: ["supabase/functions/**/*.{ts,tsx}"]` em :100)
  usa `js.configs.recommended` + `tseslint.configs.recommended`, `ecmaVersion: 2023`,
  `sourceType: "module"`, **sem** React (`react-hooks`, `react-refresh`) e **sem** `no-restricted-*`
  (regras de recharts/`data` são de UI). O bloco de navegador ganhou `ignores: ["supabase/functions/**"]`
  (`eslint.config.js:23`). `no-undef` fica `off` nesse bloco (TS cobre nomes; `no-undef` gera falso
  positivo em tipos como `Request`).
- **Achado real corrigido:** o único achado (`isoDayOffset` não usada, linhas 29-38) foi removido;
  a spec pedia não alterar regra de negócio das funções, e a remoção de código morto não altera
  comportamento (função sem nenhuma chamada). O baseline voltou a **30** ocorrências, as mesmas de antes.

## Contagem do ESLint

| Momento | Comando | Saída |
|---|---|---|
| Antes | `eslint supabase/functions` | exit 0, `0 problems` (config de navegador) |
| Depois (análise Deno) | `eslint supabase/functions` | exit 1, `1 problem (1 error, 0 warnings)` — `notify-training-deadlines/index.ts:29:10 'isoDayOffset' is defined but never used` |
| Depois (com remoção) | `eslint supabase/functions` | exit 0, `0 problems` |
| Depois (com remoção) | `eslint . -f json` | 30 problemas em 26 arquivos, 0 erros (igual ao antes) |
| Depois (com remoção) | `./node_modules/.bin/eslint .` (o que o `npm run lint` do CI roda) | exit 0 |
| Depois (com remoção) | `node scripts/ci/lint-ratchet.mjs` | `Lint ratchet: baseline=30, atual=30, mantidas=30, removidas=0, novas=0` → exit 0 |

Distribuição do baseline: `react-refresh/only-export-components` 11, `react-hooks/exhaustive-deps`
10, 9 sem `ruleId` (avisos do parser/config) = 30, os mesmos de antes; nenhum item de `supabase/functions`.

## Baseline (`scripts/ci/eslint-baseline.json`)

- `eslintConfigSha256`: `96239f49988d17a6bcf916307e0bc230181b461b489f3210a5147a6218cb0c86` →
  **`27109f45acd81cb5c29b194f16e77d9f8733d5a9611489930fae7b2ee822ad8d`** (= sha256 de `eslint.config.js` novo).
- `issues`: **30 → 30** (mesmos itens de antes; nenhum de `supabase/functions`). Regenerado com
  `node scripts/ci/lint-ratchet.mjs --update-baseline` (exit 0).

## Checklist da etapa

- [x] `rg -n "supabase/functions" eslint.config.js` → 3 ocorrências (linhas 18, 23, 100: comentário,
      `ignores` do bloco de navegador e `files` do bloco Deno) — critério ≥ 2
- [x] `node scripts/ci/lint-ratchet.mjs` → exit 0 (`baseline=30, atual=30, novas=0`)
- [x] Baseline regenerado; `eslintConfigSha256` novo; issues 30 → 30 registrado acima e na PR
- [x] CI da PR verde e PR mergeada na main: PR [#164](https://github.com/adm01-debug/People_Hub_V2/pull/164) — checks `build`, `Sem divida nova de lint ou de tipo`, `a11y`, `Route + smoke regressions (Node 22)` e `(Node 24)`, `Devin Review` todos `SUCCESS` no head `9780960d41b6c76eb9bca9e823c016728ea83fee`
- [x] Inventário atualizado: BE-036 → resolvido (E120)

## Observações

- `.github/workflows/ratchets.yml` **não foi tocado** (regra 8). O comentário de cabeçalho da linha 14
  cita "72 ocorrencias (35 erros + 37 avisos)", número histórico defasado em relação ao baseline atual
  (30) — dívida anotada para etapa que autorize alterar `.github/**`.
- HTTP do GitHub: `gh pr list`/`gh pr create` no WSL. Vercel pausado: sem deploy/verificação de produção.
- Rollback: reverter este PR (config e baseline voltam juntos).
