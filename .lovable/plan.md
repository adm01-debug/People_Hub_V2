
User wants browser E2E test of /one-on-one. Read-only mode — plan for default execution.

Note: Route is `/1-1` per `useOneOnOnes` (notification link `/1-1`), but user said `/one-on-one`. I should check the actual route — but in plan mode this is fine to verify on navigation. Likely `/1-1` based on notification link. Need to navigate and detect.

# Plano — Teste E2E do módulo 1:1

## 1. Estado inicial
- `navigate_to_sandbox` para `/1-1` (rota baseada no link de notificação no hook). Se 404, tentar `/one-on-one`.
- Se não logado, parar e pedir login no preview.
- Screenshot da página: confirmar StatCards (Agendadas/Realizadas no mês/Atrasadas/Reports) e lista de reuniões.

## 2. Verificar seed
- Confirmar 2 cards visíveis:
  - **Próxima com Carlos Mendes (demo)** — status `Agendada`
  - **Histórica com Ana Silva (demo)** — status `Realizada`
- Anotar contagens iniciais: tópicos e ações em cada card.

## 3. Expandir cards e validar conteúdo
- Clicar no chevron do card do Carlos → confirmar `TopicsList`, `ActionsList`, `MeetingNotesEditor` renderizados.
- Repetir no card da Ana → confirmar notas históricas visíveis.

## 4. Adicionar tópico (card do Carlos)
- Em `TopicsList`, digitar: "Revisar prioridades da sprint" → Enter.
- Confirmar:
  - Item aparece imediatamente na lista (realtime).
  - Contador de tópicos no header sobe +1 sem reload.

## 5. Adicionar ação
- Em `ActionsList`, digitar: "Atualizar roadmap até sexta", definir `due_date` = próxima sexta.
- Submit → confirmar item aparece e contador de ações atualiza.

## 6. Marcar como discutido / concluído
- Marcar checkbox do tópico recém-criado → confirmar `line-through` e persistência (refresh visual via realtime).
- Marcar checkbox da ação → mesmo comportamento; contador `X/Y ações` no header sobe.

## 7. Validar StatCards em tempo real
- Sem reload, conferir se KPIs do topo refletem mudanças (ex.: ações concluídas se houver KPI dessa métrica).

## 8. Aba Analytics
- Clicar em "Analytics" (se tab existir; verificar `Pages/OneOnOne.tsx` durante exploração).
- Confirmar `OneOnOneFrequencyChart` renderiza barras por semana com pelo menos a semana corrente.
- Screenshot final.

## 9. Reportar
- Antes/depois de tópicos, ações, KPIs e gráfico.
- Bugs encontrados (ex.: realtime não propagando, canal duplicado, RLS bloqueando insert).
- Confirmar 1 único canal `oneonone-rt-${user.id}` ativo.

## Riscos
- Rota pode ser diferente — confirmar em `App.tsx` durante execução.
- Aba "Analytics" pode não existir na página — se ausente, validar gráfico onde estiver renderizado.
- Se `useOneOnOnes` for chamado em filhos (`TopicsList`, `ActionsList`, `MeetingNotesEditor`), múltiplas subscriptions ainda existirão mesmo após nome estável — reportar para refatoração list/mutations.
