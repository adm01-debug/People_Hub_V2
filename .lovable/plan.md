
User wants browser testing of PDI flow. This is read-only mode — can't run browser tools. Need to plan it.

Plan:
1. Navigate to /pdi (logged-in session in preview)
2. If not logged in, ask user to log in first
3. Verify page renders with at least one PDI plan with an overdue action
4. Toggle view from List to Timeline, screenshot
5. Toggle back to List
6. Find an overdue action checkbox, capture initial progress %
7. Mark it complete
8. Verify progress bar updates (recalc_pdi_progress trigger should fire)
9. Report findings

If no PDI/overdue action exists for the test user, report that and suggest seeding one.

# Plano — Teste E2E do fluxo PDI

## 1. Navegação e estado inicial
- `navigate_to_sandbox` para `/pdi`
- Se aparecer tela de login: parar e pedir ao usuário para fazer login no preview
- Screenshot inicial: confirmar KPIs, abas (Meus planos / Liderados / Analytics) e ao menos um card de PDI

## 2. Verificar dados de teste
- Confirmar que existe um plano com ação atrasada (`due_date < hoje` e `completed = false`)
- Se não houver, reportar e sugerir seed

## 3. Alternar Lista ↔ Timeline
- Localizar `ToggleGroup` (List / GitBranch icons)
- Clicar em Timeline → screenshot do `PDITimeline`
- Clicar em List → screenshot voltando à lista de checkboxes

## 4. Marcar ação atrasada como concluída
- Anotar o % de progresso atual do plano (`Progress` bar + texto)
- Clicar no checkbox da ação atrasada
- Aguardar realtime/refetch
- Verificar:
  - Texto da ação fica riscado
  - % de progresso aumentou (trigger `recalc_pdi_progress` no banco)
  - KPIs do topo (Concluídas/Pendentes/Taxa) refletem a mudança

## 5. Reportar
- Screenshot final mostrando antes/depois
- Listar o que funcionou e qualquer bug encontrado

## Observação técnica
- O recálculo é automático via trigger SQL — não há lógica client-side
- `usePDI` tem realtime em `pdi_plans` + `pdi_actions`, então a UI deve atualizar sozinha após o `update`
- Se o progresso não atualizar visualmente, possíveis causas: trigger não criado, realtime não habilitado para `pdi_plans`, ou cache do hook
