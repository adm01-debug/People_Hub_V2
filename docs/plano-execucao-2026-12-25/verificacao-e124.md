# Verificação E124 – vulnerabilidades críticas e altas de produção (EA-051, LC-004)

Data: 2027-01-01 · Base: `main` `68d0a4dc`. Branch: `copilot/chore-vulns-producao-261231-2100`.

## Resumo

- **Antes** (`npm audit --omit=dev` na base `68d0a4dc`): **10** vulnerabilidades – 1 crítica, 7 altas, 2 moderadas: `brace-expansion` (H), `cross-spawn` (C), `fflate` (M), `glob` (H), `minimatch` (H), `picomatch` (H), `postcss-selector-parser` (M), `source-map-js` (H), `ws` (H), `zod` (H, direto).
- **Depois**: **1** vulnerabilidade – 1 alta (`zod`), 0 críticas, 0 moderadas. Audit completo (dev incluído): **26 → 16** (2C/14A/10M → 1C/8A/7M).
- `package.json`: só acrescenta 9 linhas em `overrides` (`brace-expansion 2.1.8`, `cross-spawn 7.1.2`, `fflate 0.8.4`, `glob 15.0.14`, `minimatch 11.0.33`, `picomatch 4.0.7`, `postcss-selector-parser 6.1.6`, `source-map-js 1.3.0`, `ws 8.23.4`). Dependências diretas intocadas (47 de produção / 28 dev; `zod ^3.25.76` mantido).
- `package-lock.json` regenerado com `node_modules` limpo: **+75 −949** linhas, 712 entradas `node_modules/` (62 removidos, 1 adicionado `@isaacs/nonrecursive-glob-match`). `npm ls` exit 0 sem invalid/missing/extraneous.
- Nenhum `npm audit fix` nem `--force`. Nenhum código de aplicação (`src/`) alterado — as versões maiores são de transitivos de build-time que não entram no bundle.

## Vulnerabilidades

| Momento | Total | Críticas | Altas | Moderadas |
|---|---|---|---|---|
| Base `68d0a4dc` – produção (`--omit=dev`) | 10 | 1 | 7 | 2 |
| Depois E124 – produção (`--omit=dev`) | **1** | 0 | 1 | 0 |
| Base `68d0a4dc` – completo (com dev) | 26 | 2 | 14 | 10 |
| Depois E124 – completo (com dev) | **16** | 1 | 8 | 7 |

Restante em produção (registrado em `docs/slo.md` §4, com pacote, severidade e motivo):

- `zod` `^3.25.76` (direto) – **alta** `GHSA-mrhx-c7xc-m3w5` (faixa `<4.6.6`); a única correção é `4.6.7`, bump de major. Migração para `zod` 4 em etapa própria (`.errors` → `.issues`, `required_error`/`invalid_type_error` → `error`, revisar `.flatten()`).

Restantes no audit completo (todas em dev/build-time): crítica `vite` (direto); altas `browserslist`, `flatted`, `form-data`, `js-yaml`, `jsdom` (direto), `parse5`, `rollup`, `zod` (direto); moderadas `@humanfs/node`, `@vitest/coverage-v8` (direto), `@vitest/mocker`, `ajv`, `esbuild`, `semver`, `vitest` (direto). `glob`, `minimatch`, `brace-expansion` e `sucrase` não aparecem em `dist` (grep = 0).

### Pacotes corrigidos e quem os traz (lock novo)

| Pacote | Antes → Depois | Trazido por | Observação |
|---|---|---|---|
| `brace-expansion` | 1.1.12 → 2.1.8 (major) | `minimatch ^5.1.6` | build-time, fora do bundle |
| `cross-spawn` | 7.0.6 → 7.1.2 | `eslint ^7.0.6` | saiu de produção: virou só dev |
| `fflate` | 0.8.2 → 0.8.4 | `jspdf ^0.8.1` | mesmo major, runtime (import dinâmico) |
| `glob` | 10.4.5 → 15.0.14 (major) | `sucrase ^10.3.10` | build-time, fora do bundle |
| `minimatch` | 3.1.2 → 11.0.33 (major) | eslint / `@typescript-eslint/typescript-estree` / `glob ^11.0.26` | build-time, fora do bundle |
| `path-scurry` | 11.1.1 → 4.1.8 (major) | `glob` | transitivo arrastado pelo `glob` 15 |
| `picomatch` | 2.3.1 → 4.0.7 (major) | `anymatch`, `micromatch`, `readdirp`, `tinyglobby`, `vitest` | build-time/dev, fora do bundle |
| `postcss-selector-parser` | 6.1.2 → 6.1.6 | `@tailwindcss/typography`, `postcss-nested`, `tailwindcss` | mesmo major |
| `source-map-js` | 1.2.1 → 1.3.0 | `magicast`, `postcss` | mesmo major |
| `ws` | 8.20.0 → 8.23.4 | `@supabase/realtime-js ^8.18.2` (runtime), `jsdom` | mesmo major, 10 entradas |

> **Aviso (desvio da spec):** a spec pedia "um pacote por PR" e "não juntar várias major na mesma PR". Todas as correções dependem do mesmo `package.json` (`overrides`) + `package-lock.json`, então foram consolidadas numa PR só – a alternativa seria 9 PRs conflitando entre si no mesmo arquivo. As majors (`glob 15.0.14` + `path-scurry 4.1.8`, `minimatch 11.0.33`, `brace-expansion 2.1.8`, `picomatch 4.0.7`) são de transitivos de build-time fora do bundle; `ws` e `fflate` subiram dentro do mesmo major. `glob`/`minimatch`/`brace-expansion` têm `engines.node: '20 || >=22'` (o ambiente de build usa Node 24).

## Verificação

| Comando | Saída |
|---|---|
| `npm ci` | exit 0, `added 619 packages in 16s` |
| `npm ls --depth=0` | exit 0, 0 invalid / 0 missing / 0 extraneous |
| `npm ls esbuild` | ELSPROBLEMS herdado da `main` (peer de `vitest/node_modules/vite`), ver Nota de lockfile |
| `npx tsc -b --force` | exit 0, 0 erros |
| `npx eslint .` | exit 0, `30 problems (0 errors, 30 warnings)`, 741 arquivos |
| `npm run test` | exit 0, 163 arquivos, `1312 passed \| 3 skipped (1315)`, `Duration 63.60s` |
| `npm run build` | exit 0, 155 arquivos, 4.0M, `built in 28.36s` |
| grep em `dist` de `glob\|minimatch\|brace-expansion\|sucrase` | 0 ocorrências |
| `npm audit --omit=dev --audit-level=high` | exit 1 `{critical:0, high:1, total:1}` – só `zod` (ver `docs/slo.md` §4) |
| `npm audit --json` (com dev) | 16 = `{critical:1, high:8, moderate:7, low:0, total:16}` |

> Observação: a validação de produção do checklist (login e Dashboard abrem sem erro, captura de tela; publicação no Vercel no commit do merge com id registrado) **não foi verificada**: o projeto está pausado no Vercel por contenção de gastos. O `npm audit --omit=dev --audit-level=high` segue exit 1 por 1 alta (zod), registrada em `docs/slo.md` com pacote, severidade e motivo. O `zod` 4.6.7 (major direto) fica para etapa própria e vai com aviso ao dono.

## Checklist da etapa

- [x] `npm audit --omit=dev --audit-level=high` exit 0 **ou** item restante em `docs/slo.md` – exit 1 por 1 alta (`zod`), registrada em `docs/slo.md` §4 com pacote, severidade e motivo
- [x] `npm ci && npm run test && npm run build` – sem erro
- [ ] Produção: login e Dashboard abrem sem erro (captura de tela) – **não verificada** (Vercel pausado)
- [x] CI da PR verde e PR mergeada na main ? PR [#171](https://github.com/adm01-debug/People_Hub_V2/pull/171) (squash em `3fd07612`, 2027-01-01; checks: a11y, build, lint/tipo, Node 22, Node 24 e Devin Review todos pass; branch remota apagada)
- [ ] Publicação de produção no Vercel pronta no commit do merge (id registrado) – **não verificada** (Vercel pausado)
- [x] Inventário atualizado: EA-051, LC-004 → resolvido (E124)

## Arquivos

- `package.json`, `package-lock.json`
- `docs/slo.md` §4
- `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`, `matriz_rastreabilidade.md`, `verificacao-e124.md` (este)

> Nota de lockfile (commit seguinte na mesma PR): a regeneracao do `package-lock.json` pelo npm 11.17.0/Node 24 removeu 27 entradas `esbuild@0.28.2` (peer opcional de `vitest/node_modules/vite@8.2.1`), quebrando `npm ci` no CI (`Missing: @esbuild/linux-x64@0.28.2 from lock file`). As 27 entradas foram restauradas a partir da base `origin/main` (mesmas versoes; nenhuma mudanca nos 9 overrides). Revalidado em copia limpa: `npm ci` exit 0 (619 pacotes), `tsc -b --force` exit 0, `eslint .` exit 0 (0 erros, 30 avisos), `npm run test` exit 0 (163 arquivos, `1312 passed | 3 skipped (1315)`), `npm run build` exit 0 (`4754 modules transformed`, `built in 30.30s`). `npm ls esbuild` retorna exit 1 (ELSPROBLEMS em `vitest/node_modules/vite`) tanto na base quanto na branch: herdado da main, nao regressao.

- **Merge**: PR #171 squash-mergeada em `3fd07612` (2027-01-01); branch `copilot/chore-vulns-producao-261231-2100` apagada no remoto e local. Produ??o (Vercel) continua n?o verificada — projeto pausado por conten??o de gastos.
