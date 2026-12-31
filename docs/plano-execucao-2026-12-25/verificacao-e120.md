# Verificação E120 — lint das funções de servidor como Deno (BE-036)

Data: 2026-12-31 (UTC) · Base: `main` `95a938e2` (merge da E080, PR #162).

## Resumo

- **Antes:** `./node_modules/.bin/eslint supabase/functions` → exit 0, **0 problemas**, mas por
  omissão: o bloco `**/*.{ts,tsx}` de `eslint.config.js:17-23` aplicava `globals.browser` aos 18
  arquivos de `supabase/functions/**`; `Deno` não era global conhecido e, sem reclamar, `Deno.env`,
  `Deno.serve` e `Deno.test` passavam sem análise do ambiente real (Deno).
- **Depois:** `eslint supabase/functions` → exit 1, **1 problema** em 18 arquivos:
  `supabase/functions/notify-training-deadlines/index.ts:29:10` — `isoDayOffset` definida e nunca usada
  (`@typescript-eslint/no-unused-vars`). O código das funções passou a ser analisado com o ambiente
  Deno real (`Deno.env` 50 usos, `Deno.test` 17, `Deno.serve` 13; os 2 `serve(...)` importados de
  `deno.land` continuam cobertos pelo import).
- **`globals@15.15.0` não exporta `deno`/`Deno`** (chaves conferidas: amd … vitest, webextensions,
  worker, wsh, yui — nenhuma chave `deno`). Por isso o bloco declara `Deno: "readonly"` à mão, e
  `...globals.es2023` + `...globals.node` para `Response`, `ReadableStream`, `process` etc.
- O bloco novo (`eslint.config.js`, linhas 92-114, `files: ["supabase/functions/**/*.{ts,tsx}"]` em :100)
  usa `js.configs.recommended` + `tseslint.configs.recommended`, `ecmaVersion: 2023`,
  `sourceType: "module"`, **sem** React (`react-hooks`, `react-refresh`) e **sem** `no-restricted-*`
  (regras de recharts/`data` são de UI). O bloco de navegador ganhou `ignores: ["supabase/functions/**"]`
  (`eslint.config.js:23`). `no-undef` fica `off` nesse bloco (TS cobre nomes; `no-undef` gera falso
  positivo em tipos como `Request`).
- **Nenhum código das funções foi alterado** (spec, "NÃO fazer"): o único achado
  (`isoDayOffset` não usada) **entrou no baseline** como dívida conhecida, não foi corrigido aqui.

## Contagem do ESLint

| Momento | Comando | Saída |
|---|---|---|
| Antes | `eslint supabase/functions` | exit 0, `0 problems` (config de navegador) |
| Depois | `eslint supabase/functions` | exit 1, `1 problem (1 error, 0 warnings)` — `notify-training-deadlines/index.ts:29:10 'isoDayOffset' is defined but never used` |
| Depois | `eslint . -f json` | 31 problemas em 27 arquivos (antes: 30 em 26) |
| Depois | `node scripts/ci/lint-ratchet.mjs` | `Lint ratchet: baseline=31, atual=31, mantidas=31, removidas=0, novas=0` → exit 0 |

Distribuição do baseline novo: `react-refresh/only-export-components` 11, `react-hooks/exhaustive-deps`
10, `@typescript-eslint/no-unused-vars` 1 (o novo), 9 sem `ruleId` (avisos do parser/config) — os 30
itens anteriores permanecem; o único item novo é o de `notify-training-deadlines/index.ts`.

## Baseline (`scripts/ci/eslint-baseline.json`)

- `eslintConfigSha256`: `96239f49988d17a6bcf916307e0bc230181b461b489f3210a5147a6218cb0c86` →
  **`6389ec7c30c62bc03139f1054185d8a57105cec4213cc89a5cb37aff6fd5b72a`** (= sha256 do `eslint.config.js` novo).
- `issues`: **30 → 31** (novo item: `supabase/functions/notify-training-deadlines/index.ts`, regra
  `@typescript-eslint/no-unused-vars`, linha 29). Regenerado com
  `node scripts/ci/lint-ratchet.mjs --update-baseline` (exit 0).

## Checklist da etapa

- [x] `rg -n "supabase/functions" eslint.config.js` → 3 ocorrências (linhas 18, 23, 100: comentário,
      `ignores` do bloco de navegador e `files` do bloco Deno) — critério ≥ 2
- [x] `node scripts/ci/lint-ratchet.mjs` → exit 0 (`baseline=31, atual=31, novas=0`)
- [x] Baseline regenerado; `eslintConfigSha256` novo; issues 30 → 31 registrado acima e na PR
- [ ] CI da PR verde e PR mergeada na main (nº registrado)
- [x] Inventário atualizado: BE-036 → resolvido (E120)

## Observações

- `.github/workflows/ratchets.yml` **não foi tocado** (regra 8). O comentário de cabeçalho da linha 14
  cita "72 ocorrencias (35 erros + 37 avisos)", número histórico defasado em relação ao baseline atual
  (31) — dívida anotada para etapa que autorize alterar `.github/**`.
- HTTP do GitHub: `gh pr list`/`gh pr create` no WSL. Vercel pausado: sem deploy/verificação de produção.
- Rollback: reverter este PR (config e baseline voltam juntos).
