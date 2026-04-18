
User says Etapa 2 but Etapas 1-4 already done. Schema is complete (all tables exist). Next is Etapa 5 (OKRs). I'll plan that.

# Etapa 5 — Conectar Metas/OKRs ao banco

Schema já existe (`objectives`, `key_results`, `key_result_updates`) com triggers de progresso automático. Vou conectar a UI.

## Hook `useObjectives` (`src/hooks/useObjectives.ts`)
- `objectives`: lista com KRs aninhados, filtrável por escopo (meus / time / empresa) e período
- `createObjective({ title, description, scope, period, team })`
- `updateObjective` / `deleteObjective`
- `createKeyResult({ objective_id, title, metric, start_value, target_value })`
- `updateKeyResultProgress({ kr_id, new_value, comment })` → insere em `key_result_updates` (trigger recalcula progresso do KR e do objetivo)
- `deleteKeyResult`
- Realtime em `objectives`, `key_results`, `key_result_updates`

## Componentes novos
- **`ObjectiveForm.tsx`** — dialog: título, descrição, escopo (individual/team/company), período (Q1 2026, etc.), team (se aplicável). Validação zod.
- **`KeyResultForm.tsx`** — dialog dentro do objetivo: título, métrica (%, R$, número), start/target/current.
- **`KRProgressDialog.tsx`** — atualizar progresso: novo valor + comentário, mostra histórico das últimas atualizações.
- **`ObjectiveCard.tsx`** — card expansível: header com progresso (Progress bar + %), KRs listados com mini-progress, botões de ação.

## Página `Metas.tsx` (refatorar)
- **Header**: filtros de período (select) e escopo (tabs: Meus / Time / Empresa)
- **Stats**: total de objetivos, % progresso médio, KRs no prazo, KRs em risco (progresso < esperado pelo tempo)
- **Lista**: cards de objetivos agrupados por status (Em andamento / Concluídos / Em risco / Não iniciados)
- **Gráficos** (Recharts):
  - Barra horizontal: progresso por objetivo
  - Linha: evolução do progresso médio ao longo do trimestre (de `key_result_updates`)
  - Donut: distribuição por status

## Próximas (sem pausa)
6. PDI → 7. 1:1 → 8. Clima → 9. Treinamentos → 10. Dashboard real → 11. Notificações → 12. Polish → 13. Segurança final.
