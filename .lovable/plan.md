
User wants E2E test of PDI module via browser. This is testing — needs browser tools. In plan mode, present the plan.

Quick check of what I know:
- `usePDIList` uses channel `pdi-list-rt-${user.id}` — NOT a personal channel pattern (`user-rt-<uid>` / `notif-rt-<uid>`). After Etapa 13 Realtime RLS hardening, this channel is likely **rejected**, breaking realtime updates. Same bug pattern we just fixed in `useFeedbacks`.
- Page is `/pdi`, uses `PDIPlanForm`, `PDIPlanCard`, `PDIActionForm`.

Likely outcome of test: create/toggle works (mutations succeed), but UI does NOT update without manual refetch because realtime channel is rejected. This is the bug we'll likely confirm.

# Plano — Etapa: validar PDI E2E

## Escopo
1. Criar plano de PDI via UI.
2. Adicionar ações ao plano.
3. Marcar ação como concluída.
4. Confirmar atualização de UI **em tempo real** (sem reload):
   - Card do plano aparece imediatamente após criação.
   - Ação aparece na timeline imediatamente.
   - Toggle de conclusão atualiza progresso e contador de stats.
5. Verificar console e network sem erros.

## Hipótese pré-teste
`usePDIList` assina canal `pdi-list-rt-${user.id}`, fora do padrão pessoal (`user-rt-*`, `notif-rt-*`) liberado pela Realtime RLS na Etapa 13. Provavelmente o subscribe vai falhar (`CHANNEL_ERROR`) e a UI ficará stale após cada mutação — usuário precisará navegar/refresh para ver mudanças.

## Execução (modo default, browser)
1. `navigate_to_sandbox` → `/pdi`.
2. Clicar "Novo PDI" → preencher título, foco, datas → salvar. Screenshot.
3. Verificar se o card aparece sem reload. Se não, é confirmação da hipótese.
4. Abrir o plano, clicar "Adicionar ação" → preencher → salvar. Verificar timeline.
5. Marcar checkbox da ação. Verificar barra de progresso e StatCards.
6. Coletar `read_console_logs` (errors/warnings) e `list_network_requests` (falhas em `realtime`/`pdi_*`).
7. Repetir o ciclo create → toggle 1× para detectar race conditions.

## Correção esperada (modo default, se hipótese confirmada)
Ajustar `src/hooks/usePDIList.ts`:
- Renomear canal para `user-pdi-${user.id}` (pessoal, compatível com RLS endurecida).
- Tratar status do `subscribe()` (`CHANNEL_ERROR`/`TIMED_OUT`/`CLOSED`) com `console.warn`, sem throw.
- Manter o filtro por tabela (`pdi_plans`, `pdi_actions`) — payload já é filtrado por RLS de cada tabela.

Aplicar o mesmo padrão preventivamente em outros hooks com canais não-pessoais (auditoria rápida via `code--search_files` por `supabase.channel(`).

## Entregável
- Relatório passo a passo com screenshots e veredito (passa/falha) em cada etapa.
- Lista de erros de console/network encontrados.
- Patch aplicado em `usePDIList.ts` (e outros hooks afetados) se a hipótese se confirmar.
- Confirmação final do fluxo PDI 100% reativo após o fix.

## Próximas etapas
- Auditar e padronizar canais realtime de todos os hooks (`useDashboard`, `useClimate`, `useTrainings`, `useEvaluations*`, `useObjectives*`, `useOneOnOne*`) para o padrão `user-<feature>-${userId}`.
- Etapa 11: re-rodar Notificações E2E.
- Etapa 10: smoke test cross-módulo final.
