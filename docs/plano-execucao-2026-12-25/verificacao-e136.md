# Verificacao E136 - casos de fuso sob fuso forcado e restauracao correta do fuso

Data: 2027-01-01 - Base: main `c0a0ddd9`. Branch: `copilot/fix-dates-tz-tests-270101-0250` (mergeada via PR #184, squash `c0a0ddd9`).

## Resumo

Antes: `src/lib/__tests__/toLocalDateString-iso-utc.test.ts` tinha 7 casos com `it.skipIf` por fuso (em UTC so 1 rodava; em CI o cenario brasileiro UTC-3 nunca era exercitado), o comentario de :19-21 afirmava que `process.env.TZ` nao muda em execucao, e 4 arquivos restauravam o fuso com `process.env.TZ = ORIGINAL_TZ`, gravando a string literal `"undefined"` quando o valor original era indefinido.

Depois: os 5 arquivos de data usam o helper compartilhado `src/test/tz-emulation.ts` (novo), que guarda `ORIGINAL_TZ` e restaura com `delete process.env.TZ` quando o original era indefinido (`tz-emulation.ts:53-59`). Os 7 `it.skipIf` foram removidos; o arquivo tem 19 casos, todos executados em qualquer fuso. `src/lib/dates.ts` e `.github/workflows/**` nao foram alterados.

Nota honesta: como `vitest.config.ts` usa `pool: "threads"`, `process.env.TZ` em runtime nao troca o fuso do `Date` nativo dentro do worker; os blocos `withTimezone`/`applyTimezone` rodam no fuso efetivo do processo e a validacao de fusos extremos (UTC-3, UTC+14, UTC+9) vem do `Intl` do Bloco 4. Por isso a verificacao roda o vitest em varios `TZ`.

## Verificacao

| Comando | Saida |
|---|---|
| `rg -n "skipIf" src/lib/__tests__/toLocalDateString-iso-utc.test.ts` | `0 ocorrencias` |
| `rg -l "delete process\.env\.TZ" src` | `src/test/tz-emulation.ts` (helper importado pelos 5 arquivos) |
| `TZ=UTC npx vitest run` (5 arquivos de data) | `Test Files 5 passed (5)`, `Tests 344 passed (344)` |
| `TZ=America/Sao_Paulo npx vitest run` (5 arquivos) | `Test Files 5 passed (5)`, `Tests 344 passed (344)` |
| `TZ=Pacific/Kiritimati npx vitest run` (5 arquivos) | `Test Files 5 passed (5)`, `Tests 344 passed (344)` |
| `TZ=Asia/Tokyo npx vitest run` (5 arquivos) | `Test Files 5 passed (5)`, `Tests 344 passed (344)` |
| `TZ=UTC npx vitest run src/lib/__tests__/toLocalDateString-iso-utc.test.ts` | `Test Files 1 passed (1)`, `Tests 19 passed (19)` (0 pulados) |
| `TZ=America/Sao_Paulo npx vitest run src/lib/__tests__/toLocalDateString-iso-utc.test.ts` | `Test Files 1 passed (1)`, `Tests 19 passed (19)` (0 pulados) |
| `npx tsc -b --force` | exit 0 |
| `npx eslint` (6 arquivos tocados) | exit 0 |
| CI da PR #184 | workflow `CI` (run 53082693871, head `0072e26d`): `lint`, `typecheck`, `test` verdes; `a11y`, `Ratchets` e `Route + smoke regressions` tambem `pass` |
| `gh pr merge 184 --squash --delete-branch` | squash `c0a0ddd9` na main; branch remota apagada |

## Checklist da etapa

- [x] `rg -n "skipIf" src/lib/__tests__/toLocalDateString-iso-utc.test.ts` -> 0 ocorrencias
- [x] restauracao do fuso com `delete process.env.TZ` quando o original e indefinido (centralizada em `src/test/tz-emulation.ts`, usada pelos 5 arquivos)
- [x] `TZ=UTC` e `TZ=America/Sao_Paulo`: 344/344 nos 5 arquivos e 19/19 em `toLocalDateString-iso-utc`, 0 pulados
- [x] CI da PR verde e PR mergeada na main (#184, squash `c0a0ddd9`)
- [x] inventario atualizado: TS-006, TS-035 -> resolvido (E136)
- [ ] Producao/Vercel: NAO VERIFICADO - Vercel pausado por contencao de gastos

## Evidencia

Saida do vitest em 4 fusos (UTC, America/Sao_Paulo, Pacific/Kiritimati, Asia/Tokyo) com 344/344 em todos; `toLocalDateString-iso-utc.test.ts` com 19/19 em UTC e em Sao Paulo; `rg` de `skipIf` vazio; CI da PR #184 com `build` (lint/typecheck/test) verde no head `0072e26d`.
