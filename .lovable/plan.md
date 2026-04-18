
User wants browser end-to-end test of OKR flow. Test account exists (teste.qa@empresa.com / QATester2024!). Need to verify login state first, then run the full flow.

# Plano — Teste E2E de Metas/OKRs

## Fluxo
1. Navegar para `/metas` no preview
2. Se cair em login: usar `teste.qa@empresa.com` / `QATester2024!`
3. **Criar objetivo:** clicar "Novo Objetivo" → preencher (título "Teste E2E OKR", período "Q1 2026", escopo individual) → salvar
4. **Adicionar 2 KRs:** abrir o card do novo objetivo → adicionar KR "Concluir 10 tarefas" (start 0, target 10) → adicionar KR "Atingir 80% satisfação" (start 0, target 80)
5. **Atualizar progresso:** atualizar 1º KR para 5 (50%) → atualizar 2º KR para 40 (50%)
6. **Verificar recálculo automático:**
   - Card do objetivo: barra de progresso ~50% (média dos 2 KRs)
   - Stats no topo: "Progresso médio" reflete novo valor
   - Gráfico "Progresso por objetivo": novo objetivo aparece com 50%
7. **Confirmar persistência via DB:** SELECT progress dos KRs e do objective

## Limpeza
Após confirmar, deletar o objetivo de teste (cascata remove KRs e updates) para não poluir os dados.

## Reporte final
- Print da tela após cada etapa crítica (criação, KRs, atualização)
- Confirmação do trigger `recalc_kr_progress` + `recalc_objective_progress` funcionando
- Eventuais bugs encontrados e fixes aplicados (se houver, paro e aviso antes)
