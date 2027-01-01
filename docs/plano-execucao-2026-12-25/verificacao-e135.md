# Verificacao E135 - Teste do aviso de falha de cron passa a exercitar o codigo real

Data: 2027-01-01 - Base: main `6e730220`. Branch: `copilot/fix-notify-cron-failures-logic-270101-0348` (mergeada via PR #186, squash `98886a2f`).

## Resumo

Antes: `src/test/regressions/cron-failure-notifications.test.ts` reimplementava a Edge Function `notify-cron-failures` numa funcao local `runFailureNotifier` (teste-espelho), usava `.eq()` no link enquanto `index.ts:110` usa `.like()`, citava o formato antigo `cron-failure://` e copiava a logica de deduplicacao. O teste podia passar com a funcao real quebrada e ficou divergente do codigo.

Depois: a logica pura saiu de `index.ts:86` e `:104-128` para `supabase/functions/notify-cron-failures/logic.ts` (novo, sem Deno/rede): lista unica de admins (`uniqueAdminIds`), link (`buildFailureLink`), padrao de busca de duplicado (`dedupePattern`), nome do job (`failureJobName`), titulo (`buildFailureTitle`), mensagem (`buildFailureMessage`) e o montador `buildFailureNotification`. `index.ts` importa esse modulo e mantem o mesmo comportamento (mesmo link `/configuracoes?tab=audit&runid={runid}&job={slug}`, mesmo filtro `.like`, mesmos limites 200/1900, mesmo `return_message` vazio "(sem mensagem de retorno)"). O cabecalho de `index.ts:3` foi corrigido. O teste importa `logic.ts` e cobre link, padrao `.like`, job sem nome, escape URL, mensagem sem retorno, corte em 1900, corte de titulo em 200 e admins repetidos.

Nao verificado: republicar a funcao e conferir POST sem credencial -> 401 (checklist item 4). Bloqueado por D01/E004 (refs Supabase divergentes); a auth de `index.ts` nao foi alterada e a proxima republicacao pelo caminho confirmado na E004 deve repetir a conferencia de 401.

## Verificacao

| Comando | Saida |
|---|---|
| `npx vitest run src/test/regressions/cron-failure-notifications.test.ts` | `Test Files 1 passed (1)`, `Tests 7 passed (7)` |
| `npx vitest run src/test/regressions/hardening-lote3-contracts.test.ts` | `Tests 9 passed (9)` (valida `catch`/`console.error`/`jsonResponse 500` de `index.ts`) |
| `npx eslint` (3 arquivos tocados) | exit 0 |
| `rg -n "runFailureNotifier|cron-failure://" src/test/regressions/cron-failure-notifications.test.ts supabase/functions/notify-cron-failures/` | `0 ocorrencias` |
| `node scripts/ci/typecheck-ratchet.mjs` | baseline=0, atual=0, novas=0 |
| `node scripts/ci/lint-ratchet.mjs` | baseline=30, atual=30, mantidas=30, novas=0 |
| CI da PR #186 | 6 checks, todos SUCCESS/SKIPPED/NEUTRAL; `mergeable: MERGEABLE` no head `cfed2834` |
| `gh pr merge 186 --squash --delete-branch` | squash `98886a2f` na main; branch remota apagada |

## Checklist da etapa

- [x] `rg -n "runFailureNotifier|cron-failure://"` -> 0 ocorrencias
- [x] `npx vitest run src/test/regressions/cron-failure-notifications.test.ts` -> 7/7 passando importando `logic.ts`
- [ ] Após republicar: POST sem credencial -> 401 - BLOQUEADO por D01/E004 (republicacao pendente)
- [x] CI da PR verde e PR mergeada na main (#186, squash `98886a2f`)
- [x] inventario atualizado: TS-005, EA-030, TS-033 -> resolvido (E135)
- [ ] Producao/Vercel: NAO VERIFICADO - Vercel pausado por contencao de gastos; funcao nao republicada (D01/E004)

## Evidencia

Saida do vitest (`Tests 7 passed (7)`) importando `../../../supabase/functions/notify-cron-failures/logic.ts`; `hardening-lote3-contracts.test.ts` 9/9; eslint exit 0; ratchets sem divida nova; CI da PR #186 com 6 checks verdes no head `cfed2834`.
