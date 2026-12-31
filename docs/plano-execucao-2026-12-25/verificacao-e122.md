# Verificação E122 — cobertura medida e meta declarada como intenção (D12)

Data: 2027-01-01 (UTC) · Base: `main` `1d186d20` (merge da E121, PR #166) — também contém a E149 (`b75bc6b2`).

## Resumo

- **Decisão D12:** sem resposta do dono à consulta da decisão, foi executada a opção **(B) intenção**:
  a meta de **> 70% de cobertura de linhas em `src/`** fica registrada como meta aspiracional,
  **sem bloqueio de CI** (não entra `thresholds` no `vitest.config.ts` e o CI não muda).
- **Mudança (somente documentação):** `docs/slo.md` — linhas 22–24 passam a declarar a meta como
  intenção e registram o estado medido em 01/01/2027. Nenhum arquivo de código, `vitest.config.ts`
  ou `.github/workflows/ci.yml` foi alterado.
- **Cobertura real medida na base (`npm run test:coverage`, 523 arquivos):**

| Métrica | Medido (base `1d186d20`, 523 arquivos) |
|---|---|
| Linhas | **45,8%** (45,77% aprox. — 7136/15592) |
| Statements | 43,2% (43,20% — 6736/15592) |
| Branches | 33,46% (33,47% — 4256/12716) |
| Functions | 36,6% (36,60% — 1608/4393) |

- **Gap para a meta:** 45,8% medidos vs. > 70% desejados — abaixo da meta; sem gate no CI por decisão (D12=B).
- Não há `coverage-summary.json` no relatório do vitest (o arquivo `coverage/coverage-final.json` foi a fonte
  dos totais; as linhas são estimadas pelos `statementMap.start.line` cobertos). A linha "All files" do log do
  vitest imprime `43,2 | 33,46 | 36,6 | 45,8`.

## Evidências

| Verificação | Saída |
|---|---|
| `git diff --stat` | `docs/slo.md | 3 ++-` (2 inserções, 1 deleção) |
| `grep -n "medid" docs/slo.md` | linhas 24 e 31 |
| `rg -c "thresholds" vitest.config.ts` | vazio (0 ocorrências — nenhum threshold de cobertura) |
| `npm run test:coverage` (base `1d186d20`) | exit 0 — tabela "All files": `43.2 \| 33.46 \| 36.6 \| 45.8`, 523 arquivos em `coverage-final.json` |
| Log completo da medição | `/tmp/e122_cov_antes.log` (linha 15863: `All files \| 43.2 \| 33.46 \| 36.6 \| 45.8`) |

## Checklist da etapa

- [x] Cobertura real medida e registrada com data (`docs/slo.md:24`)
- [x] Opção (B) aplicada: meta declarada intenção, sem bloqueio de CI
- [x] Não foi fixado piso de 70% (não há `thresholds` nem gate no CI)
- [x] Nenhum teste novo nem código de produto alterado
- [ ] Aprovação humana registrada antes de mergear (D12, `aprovacao_humana=sim`)
- [ ] CI verde e PR mergeada na main

## Observações

- A medição registra 45,8% de linhas (log) / 45,77% (cálculo aprox. sobre `coverage-final.json`); a E121
  registrou 45,85% em `b75bc6b2` — diferença de arredondamento/estimativa de linhas entre execuções, mesma faixa.
- Rollback: reverter este PR restaura o `docs/slo.md` anterior (a meta volta a ser frase sem estado medido).
- Produção: Vercel pausado por contenção de gastos — NÃO VERIFICADO.
