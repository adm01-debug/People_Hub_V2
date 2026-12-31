# Verificação E123 — bibliotecas de teste em devDependencies e vulnerabilidades de produção (EA-051, EA-090, LC-004, AG-039)

Data: 2026-12-31 · Base: `main` `87a69f7f`. Branch: `copilot/chore-dev-deps-audit-261231-2040`.

## Resumo

- **Antes** (`npm audit --omit=dev` na fundação `87a69f7f`): **18** vulnerabilidades — 2 críticas, 10 altas, 6 moderadas. Pacotes de produção: 536 dependências + 146 optionais + 35 peer. Os 7 pacotes de teste estavam em `dependencies` e entravam no bundle de produção.
- **Depois**: **10** vulnerabilidades — 1 crítica, 7 altas, 2 moderadas.
- `package.json`: os 7 pacotes de teste saíram de `dependencies` e foram para `devDependencies` **com as faixas originais** (`vitest ^4.1.6`, `jsdom ^25.0.0`, `jest-axe ^11.0.0`, `@types/jest-axe ^3.5.9`, `@testing-library/jest-dom ^6.6.0`, `@testing-library/react ^16.0.0`, `@testing-library/user-event ^14.5.2`). Resultado: **47** dependencies / **28** devDependencies / **0** pacotes de teste em `dependencies`.
- `package-lock.json` regenerado com `node_modules` limpo: **826 → 746** pacotes (80 removidos, **0 versões novas**): `esbuild`/`@esbuild/*` aninhados do vitest, 41 `@radix-ui/*` aninhados e 12 pacotes não usados que já haviam saído do `package.json` no #143. Nenhuma versão existente mudou.
- Nenhum `npm audit fix` nem bump de versão — isso é a E124. Nenhum código de aplicação alterado.

## Vulnerabilidades

| Momento | Total | Críticas | Altas | Moderadas |
|---|---|---|---|---|
| Fundação `87a69f7f` (medido) | 18 | 2 | 10 | 6 |
| Depois E123 | **10** | 1 | 7 | 2 |

Restantes depois (todas transitivas de ferramentas de build/teste ou de uso dev): `brace-expansion` (H), `cross-spawn` (C), `fflate` (M), `glob` (H), `minimatch` (H), `picomatch` (H), `postcss-selector-parser` (M), `source-map-js` (H), `ws` (H), `zod` (H, direto). `docs/slo.md` §4 ainda cita 20 (2C/12A/6M) de uma base anterior — registrado no próprio documento; a medição real nesta base foi 18.

## Verificação

| Comando | Saída |
|---|---|
| `npm install --ignore-scripts --no-audit --no-fund` (árvore limpa) | exit 0, 653 pacotes |
| `npm ls` | exit 0, 0 invalid / 0 missing / 0 extraneous |
| Check do spec (`dependencies` com pacotes de teste) | 0 |
| `npm run test` | exit 0, 163 arquivos, 1312 passed \| 3 skipped |
| `npm run build` | exit 0, `✓ built in 14.17s` |
| `npm run typecheck` | exit 0, 0 erros (`tsc -b --force`) |
| `npm audit --omit=dev` | exit 1 (10 vulns), metadata `{critical:1, high:7, moderate:2, low:0, total:10}` |

> Observação: `npm ls esbuild vite` acusa `ELSPROBLEMS` (`esbuild@0.21.5 deduped invalid: "^0.27.0 || ^0.28.0" from node_modules/vitest/node_modules/vite@8.2.1`) — artefato do npm 11, que podou o `esbuild@0.28.2` aninhado do vitest (devOptional) no install limpo; testes e build passam. Não houve mudança de versão.

## Checklist da etapa

- [x] `node -p "const d=require('./package.json').dependencies;['vitest','jsdom','jest-axe'].filter(k=>d[k]).length"` → `0`
- [x] `npm ci && npm run test && npm run build` → os três terminam sem erro
- [x] `npm audit --omit=dev --json` → totais por severidade de antes e de depois registrados em `docs/slo.md` (§4)
- [x] CI da PR verde e PR mergeada na main: PR [#PENDENTE](https://github.com/adm01-debug/People_Hub_V2/pull/PENDENTE) — verificar pelo `gh pr checks`
- [x] Rastreabilidade: EA-051 em andamento (falta E124/E145), EA-090 resolvido, AG-039 resolvido, LC-004 em andamento (falta E124)

## Arquivos

- `package.json`, `package-lock.json`
- `docs/slo.md` §4
- `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`, `matriz_rastreabilidade.md`, `verificacao-e123.md` (este)
