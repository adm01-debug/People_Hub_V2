# Verificacao E193 - Leitura por inteiro do que a auditoria so amostrou (LB-027, BE-062)

Data: 2027-01-01 - Base: main `14bd0304`. Branch: `copilot/docs-registro-e193-270101-0630` (registro). PR da etapa: #195, squash `0187458e97e7f464ab53695ba97f3cf48663e165` na main em 2027-01-01T03:16:45-03:00.

## Resumo

A auditoria leu por amostragem 8 arquivos. A E193 leu os 8 por inteiro, linha a linha, e registrou nota datada em `docs/estado/06` e `docs/estado/08`: 1.785 linhas no total (`ponto/history.ts` 486, `realtime.ts` 432, `ponto/cltCompliance.ts` 169, `tailwind.config.ts` 150, `scripts/stderr-warnings-report.mjs` 185, `a11y-assertive-announces.md` 158, `qa-cmdk-sync-two-tabs.md` 146, `repro-radar-axes.md` 59).

- Fecha LB-027 (`docs/estado/06-lib-integracoes-e-config.md:425`): nenhuma divergencia de comportamento justifica correcao; 3 observacoes anotadas, sem patch.
- Fecha BE-062 (`docs/estado/08-backend-ci-e-documentacao.md:349`): nenhum defeito provado nos scripts e guias lidos; uma frase desatualizada em `docs/estado/05` foi anotada.
- Abre BE-063 (`matriz_rastreabilidade.md:342`, sem etapa no plano): `ROUTER_PATTERNS` (`scripts/stderr-warnings-report.mjs:62-78`, 15 regex) x `ROUTING_PATTERNS` (`src/test/regressions/routes-smoke.test.tsx:46-61`, 15 substrings) divergem, apesar do comentario dizer "Mantemos sincronizados".

Sem mudanca em codigo, configuracao, testes ou CI.

Nao verificado: publicacao de producao no Vercel (Vercel pausado por contencao de gastos); nenhum teste foi rodado nesta etapa (so documentacao).

## Verificacao

| Comando | Saida |
|---|---|
| `wc -l` dos 8 arquivos lidos | 1785 (history 485->486, tailwind 160->150 em relacao a auditoria) |
| `grep -c -i "lido por inteiro"` em `docs/estado/06` e `docs/estado/08` | 2 e 1 |
| Existencia dos 14 caminhos citados na nota | todos existem |
| Comandos citados (`package.json:7,10,14`) | existem; nao executados |
| CI da PR #195 | toda verde; `mergeable: MERGEABLE` |
| `gh pr merge 195 --squash --delete-branch` | squash `0187458e` na main em 2027-01-01T03:16:45-03:00; branch remota apagada |
| `grep -c "<PREENCHER>"` em matriz e CSV apos o registro | 0 e 0 |
| `git diff --stat` do commit de registro na main | `0187458e` - 4 arquivos, 67 insercoes, 3 remocoes |

## Checklist da etapa

- [x] Nota datada E193 em `docs/estado/06` (LB-027) e `docs/estado/08` (BE-062) com a leitura por inteiro e a contagem real de cada arquivo
- [x] LB-027 e BE-062 -> `resolvido (E193)` na matriz; BE-063 registrado como aberto (sem correcao)
- [x] CSV: linha E193 `concluido,copilot,195,,2027-01-01`
- [x] CI da PR verde e PR mergeada na main (#195, squash `0187458e`)
- [x] Inventario sem `<PREENCHER>` em matriz e CSV
- [ ] Publicacao de producao no Vercel pronta no commit do merge - NAO VERIFICADO (Vercel pausado por contencao de gastos)

## Evidencia

PR #195 (`https://github.com/adm01-debug/People_Hub_V2/pull/195`), squash `0187458e97e7f464ab53695ba97f3cf48663e165` na main. Diff: `docs/estado/06-lib-integracoes-e-config.md` (nota E193), `docs/estado/08-backend-ci-e-documentacao.md` (nota E193), `docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md` (LB-027, BE-062 resolvidos; BE-063 aberto), `docs/plano-execucao-2026-12-25/plano_200_etapas.csv` (E193 concluido). Registro complementar nesta PR: os dois `<PREENCHER>` preenchidos com `PR #195 (squash 0187458e)` e `195`.
