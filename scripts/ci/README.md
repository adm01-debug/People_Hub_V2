# scripts/ci — gates incrementais e guards

Automação de CI deste repo. Nada aqui depende de rede, banco ou credencial.

| Script | O que faz | Como rodar |
|---|---|---|
| `lint-ratchet.mjs` | congela a dívida de ESLint no `eslint-baseline.json` e falha só em ocorrência **nova**, em troca de severidade, ou se a versão do ESLint / o `eslint.config.js` mudarem (fail-closed) | `node scripts/ci/lint-ratchet.mjs` |
| `typecheck-ratchet.mjs` | o mesmo para `tsc -b --force`, com o `typecheck-baseline.json`. Pina a versão do TypeScript e o sha256 dos 3 `tsconfig*.json`: afrouxar o escopo invalida o baseline em vez de passar verde | `node scripts/ci/typecheck-ratchet.mjs` |
| `check-claude-md-integrity.mjs` | exige as 8 seções do `AGENTS.md`, barra encolhimento do conjunto `AGENTS.md` + `CLAUDE.md` + `docs/agentes/` e recusa o bloco `ai-context-sync` injetado pelo `generate.py` sem `--no-pointer` | `node scripts/ci/check-claude-md-integrity.mjs` |
| `commit-msg-lint.mjs` | Conventional Commits em PT-BR, sem dependência nova (chamado pelo `.husky/commit-msg`) | `sh .husky/commit-msg <arquivo>` |
| `types-drift.mjs` | compara tabelas, views, enums (nomes **e** valores) e funções RPC das migrations com `src/integrations/supabase/types.ts` | ver `.github/workflows/types-sync.yml` |
| `*.unit.mjs` | testes de tudo acima + adaptadores que trazem as suítes dos produtores de contexto para dentro do `node --test` | `node --test scripts/ci/*.unit.mjs scripts/lib/*.test.mjs` |

## Pagar dívida é sempre aceito

Os dois ratchets **passam** quando a dívida diminui — só imprimem um AVISO pedindo que o piso
seja rebaixado. Depois de corrigir ocorrências:

```sh
node scripts/ci/lint-ratchet.mjs --update-baseline
node scripts/ci/typecheck-ratchet.mjs --update-baseline
git diff -- scripts/ci/eslint-baseline.json scripts/ci/typecheck-baseline.json
```

Subir o piso (registrar dívida nova) exige decisão explícita do dono — não faça junto com um fix.

## Quando o baseline é recusado (exit 2)

É o comportamento desejado, não um bug: algo que define **o que** é checado mudou.

- `O ESLint ou eslint.config.js mudou…` — bump do ESLint (o Dependabot provoca isso) ou edição da
  config. Revise a diferença e regenere.
- `Mudou o escopo do typecheck (<arquivo>)…` — `tsconfig*.json` editado. Se a mudança for legítima,
  regenere; se tirou arquivos do escopo, isso é dívida escondida.
- `O TypeScript mudou de X para Y…` — bump do `typescript`. Regenere.

## Onde isso roda

`.github/workflows/ratchets.yml` em `pull_request` e `push` na `main`: `npm ci`, os testes dos
guards e os dois ratchets. Os 3 workflows pré-existentes (`ci.yml`, `a11y.yml`, `regressions.yml`)
não foram tocados.
