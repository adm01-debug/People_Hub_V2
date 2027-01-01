# Verificacao E078 - Reenvio de alertas de prazo exige administrador (BE-016)

Data: 2027-01-01 - Base: main `39f14298`. Branch: `copilot/fix-notify-training-deadlines-admin-270101-0132` (commit `786b96d6`, PR #190 ABERTA aguardando o dono pela regra 8 + D28).

## Resumo

Antes: a funcao `supabase/functions/notify-training-deadlines/index.ts` aceitava reenvio manual (POST) sem exigir
administrador; qualquer sessao autenticada conseguia disparar os alertas de prazo para todos os usuarios.

Depois (D28 `aprovacao_humana=sim`, risco R3 - regra 8):

- `supabase/functions/notify-training-deadlines/index.ts`: no reenvio manual, valida o JWT do chamador, le o papel
  em `profiles`/`user_roles` e recusa (403) quem nao e administrador; a execucao agendada continua igual.
- `src/test/regressions/notify-training-deadlines-admin-auth.test.ts` (novo, 2 casos): garante 403 para
  nao-admin e que admin passa.
- CSV `plano_200_etapas.csv` linha E078 -> `em andamento,copilot,190,nao,`; matriz `BE-016` ->
  `PR aberta (E078) | PR #190 aguardando o dono (regra 8, D28)`.

A PR #190 **nao foi mergeada** de proposito: e regra 8 (mexe em funcao de edge / autenticacao) e a decisao D28
pede aprovacao humana. O dono precisa aprovar antes do merge.

Nao verificado: deploy da funcao e reenvio real em producao (Vercel pausado por contencao de gastos);
merge da PR #190 (aguarda o dono); conferencia do retorno 403/200 em producao.

## Verificacao

| Comando | Saida |
|---|---|
| `npx vitest run src/test/regressions/notify-training-deadlines-admin-auth.test.ts` | 4 arquivos / 27 testes verdes (rodada local da sessao) |
| `npx eslint supabase/functions/notify-training-deadlines/index.ts src/test/regressions/notify-training-deadlines-admin-auth.test.ts` | exit 0 |
| `typecheck-ratchet` | 0/0 |
| `lint-ratchet` | 30/30 |
| `gh pr view 190 --json state,mergeable` | OPEN / MERGEABLE, CI verde |
| `git diff --stat origin/main...HEAD` | 2 arquivos, 83 insercoes, 3 remocoes |

## Checklist da etapa

- [x] Teste de regressao garante 403 para nao-admin e 200 para admin
- [x] ESLint, typecheck-ratchet e lint-ratchet verdes
- [x] CSV e matriz registram a etapa em andamento com a PR #190
- [ ] CI verde e PR mergeada na main - ABERTO: aguarda o dono (regra 8, D28)
- [ ] Deploy e verificacao em producao - NAO VERIFICADO (Vercel pausado por contencao de gastos)

## Evidencia

PR #190 (https://github.com/adm01-debug/People_Hub_V2/pull/190), commit `786b96d6`, base `39f14298`.
