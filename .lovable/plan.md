

## Painel analítico — Treinamentos & PDI por período, departamento e responsável

Nova rota `/relatorios/desenvolvimento` com **filtros combinados** (período, departamento, responsável) e **gráficos cruzados** sobre treinamentos e ações de PDI, reaproveitando Recharts e os hooks já existentes.

### Layout

```text
[← Voltar]   📊 Painel de Desenvolvimento
─────────────────────────────────────────────────────────
Período: [últ. 30d ▾]  Departamento: [Todos ▾]  Responsável: [Todos ▾]   [Limpar]

┌─ KPIs ─────────────────────────────────────────────┐
│ 42 matrículas · 18 conclusões · 12 ações PDI feitas │
│ 7 ações PDI atrasadas · Taxa conclusão 64%          │
└─────────────────────────────────────────────────────┘

┌─ Conclusões por mês (Treino vs PDI) ───┐  ┌─ Top 5 responsáveis ──────┐
│ AreaChart sobreposto                    │  │ BarChart horizontal       │
└─────────────────────────────────────────┘  └───────────────────────────┘

┌─ Distribuição por departamento ────────┐  ┌─ Status das ações PDI ────┐
│ Stacked BarChart (concluído/pendente)  │  │ PieChart (4 estados)      │
└─────────────────────────────────────────┘  └───────────────────────────┘
```

### Filtros

- **Período** (`NativeSelect`): últimos 7d / 30d / 90d / ano corrente / customizado (date pickers).
- **Departamento** (`NativeSelect`): lista distinta de `profiles.department`.
- **Responsável** (`NativeSelect`): lista de `profiles` com pelo menos 1 matrícula ou 1 ação PDI.
- Estado dos filtros sincronizado com URL (`?from=…&to=…&dept=…&owner=…`) e persistido em `user_view_preferences` (`view_key='dev-dashboard'`).
- Botão **Limpar filtros** reaproveita `ClearFiltersAction`.
- Anúncio polite ao aplicar filtros: `"Filtro aplicado: {N} resultados"`.

### KPIs

Cards no padrão da página de Treinamentos:
- Matrículas no período · Conclusões · Taxa de conclusão · Ações PDI concluídas · Ações PDI atrasadas.

### Gráficos (Recharts)

1. **Conclusões por mês — Treinamento vs PDI**: `AreaChart` com duas séries (treinos concluídos via `training_enrollments.completed_at`; ações PDI concluídas via `pdi_actions.completed_at`). 6 meses fixos.
2. **Top 5 responsáveis**: `BarChart` horizontal — soma de (matrículas concluídas + ações PDI concluídas) por `profiles.full_name`.
3. **Distribuição por departamento**: `BarChart` empilhado — barras por departamento, segmentos "Concluído" vs "Pendente" agregando treinos+PDI.
4. **Status das ações PDI**: `PieChart` — Concluída / Pendente no prazo / Atrasada / Sem prazo.

Estados vazios usam `EmptyState` quando o filtro não retorna dados.

### Acesso

- Apenas **admin** ou usuários com pelo menos 1 subordinado direto (`is_manager_of`) — verificado via consulta a `user_roles` + `profiles.manager_id`.
- Item de menu lateral "Relatórios → Desenvolvimento" só renderiza para esses perfis.

### Componentes (novos)

- `src/pages/RelatorioDesenvolvimento.tsx` — orquestrador da rota.
- `src/components/reports/DevDashboardFilters.tsx` — barra de filtros com URL sync.
- `src/components/reports/DevDashboardKPIs.tsx` — cards de KPI.
- `src/components/reports/CompletionsTrendChart.tsx` — área Treino vs PDI.
- `src/components/reports/TopOwnersChart.tsx` — barras horizontais.
- `src/components/reports/DepartmentBreakdownChart.tsx` — barras empilhadas.
- `src/components/reports/PdiActionStatusPieChart.tsx` — pizza de status PDI.
- `src/components/reports/index.ts` — barrel exports.

### Hook de dados

`src/hooks/useDevelopmentReport.ts` — hook único que:
- Recebe filtros `{ from, to, departmentId?, ownerId? }`.
- Faz queries paralelas a `training_enrollments` (com join `trainings`, `profiles`), `pdi_actions` (com join `pdi_plans`, `profiles`).
- Filtra client-side por departamento/responsável (datasets pequenos; RLS já restringe ao escopo visível).
- Retorna `{ kpis, completionsByMonth, topOwners, byDepartment, pdiStatus, loading }` via `useMemo`.
- Sem realtime (relatório é snapshot; usuário recarrega manualmente com botão "Atualizar").

### Mudanças no código (edits)

- `src/App.tsx` — registrar rota `/relatorios/desenvolvimento` com `ProtectedRoute`.
- `src/components/layout/AppSidebar.tsx` — adicionar item "Relatórios" (ícone `BarChart3`) condicional ao papel.

### Acessibilidade

- Cada gráfico tem `aria-label` descritivo + tabela `sr-only` com os mesmos dados (padrão já usado em `FeedbackCharts`).
- Filtros com `<label>` explícito; alterações disparam `announce` polite.
- Foco visível mantido nos botões de período/limpar.

### Detalhes técnicos

- **Sem mudança de schema** — RLS atual em `training_enrollments` e `pdi_actions`/`pdi_plans` já cobre o que admin/gestor consegue ver.
- **Cálculo de "atrasada"**: `due_date < hoje AND completed = false` via `parseLocalDate`.
- **Departamento**: agregação por `profiles.department` (string); itens `null` aparecem como "Sem departamento".
- **Performance**: queries paralelas via `Promise.all`; `select` enxuto (apenas colunas usadas).
- **Sem novas dependências** — Recharts, date-fns e shadcn já no projeto.

### Fora do escopo

- Export CSV/PDF do relatório (iteração futura).
- Drill-down clicando no gráfico (mantém visão agregada nesta versão).
- Comparação ano-a-ano.

