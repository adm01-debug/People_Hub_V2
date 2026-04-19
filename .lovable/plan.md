
QA E2E do módulo PDI já validado parcialmente na Etapa 10 original. Re-teste focado no fluxo completo agora que /feedback foi corrigido e suite está verde.

# Plano — QA E2E /pdi (fluxo completo + realtime)

## Objetivo
Validar ponta a ponta criação de plano, ações, toggle de conclusão e propagação realtime via canal `pdi-list-rt-${userId}`.

## Sequência (6 passos)

1. **Carregar /pdi** — confirmar render: stats (4 cards), tabs (Meus/Liderados/Analytics), zero ErrorBoundary, zero erro console
2. **Criar plano** — clicar "Novo PDI" → preencher (título, foco, datas) → submeter → confirmar toast + plano aparece em "Meus planos" via realtime (sem reload manual)
3. **Adicionar ação** — abrir card do plano → clicar "Ação" → preencher (título, descrição, prazo) → submeter → confirmar ação na lista via realtime
4. **Marcar ação concluída** — toggle checkbox → confirmar visual (strike-through/check) + barra de progresso do plano atualiza + stat "Ações Concluídas" incrementa
5. **Validar Analytics** — tab Analytics → confirmar BarChart (progresso por plano) e PieChart (distribuição por foco) renderizam com novo dado
6. **Cleanup opcional** — se preferível, deletar o plano de teste para não poluir; senão reportar ID criado

## Validações cross-cutting
- Console: zero error, warns de realtime aceitáveis
- Network: INSERT em `pdi_plans` e `pdi_actions`, UPDATE em `pdi_actions` (toggle), SELECT realtime via WebSocket
- Stats reativos: cards atualizam sem reload
- ErrorBoundary: nenhum fallback disparado

## Critérios de aprovação
6/6 passos verdes, realtime confirmado ao vivo (não polling), zero regressão.

## Modo
Default mode (browser E2E + cleanup SQL via supabase--read_query se necessário inspecionar estado).
