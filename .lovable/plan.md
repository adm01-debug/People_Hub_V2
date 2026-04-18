
User confirmed Etapa 4 (já dito antes que estava feita, mas vou re-verificar o estado atual e completar). Vou checar useEvaluations e Avaliacao.tsx existem e estão completos. Se sim, sigo para Etapa 6 (PDI). Se não, completo.

Files já listados: `src/hooks/useEvaluations.ts`, `src/components/evaluation/EvaluationForm.tsx`, `src/components/evaluation/index.ts`, `src/pages/Avaliacao.tsx`. Existem.

Vou ler para confirmar que estão completos e conectados ao banco. Se OK, prossigo direto para Etapa 6 (PDI) sem pausa, conforme combinado.

# Plano

1. Verificar `useEvaluations.ts` + `Avaliacao.tsx` + `EvaluationForm.tsx` (leitura paralela)
2. Se completos: confirmar e iniciar Etapa 6 (PDI)
3. Se incompletos: completar antes de avançar

# Etapa 6 (já preparando) — Conectar PDI ao banco

## Hook `usePDI.ts`
- `plans`: planos do usuário (ou liderados, se gestor) com ações aninhadas
- `createPlan({ title, focus_area, start_date, end_date })`
- `updatePlan` / `deletePlan`
- `createAction({ plan_id, title, description, due_date })`
- `toggleAction(action_id, completed)` → trigger `recalc_pdi_progress` atualiza progresso do plano
- `deleteAction`
- Realtime em `pdi_plans`, `pdi_actions`

## Componentes
- `PDIPlanForm.tsx` — dialog: título, área de foco, datas (start/end)
- `PDIActionForm.tsx` — dialog dentro do plano: título, descrição, due_date
- `PDIPlanCard.tsx` — expansível, lista ações com checkbox, progresso

## Página `PDI.tsx`
- Tabs: Meus Planos / Liderados (se gestor)
- Stats: planos ativos, ações concluídas, prazo médio
- Gráficos:
  - Progresso por plano (barra horizontal)
  - Distribuição por foco (pie)
  - Timeline de ações (linha)
- Lista agrupada por status

## Próximas
7. 1:1 → 8. Clima → 9. Treinamentos → 10. Dashboard real → 11. Notificações → 12. Polish → 13. Segurança final.
