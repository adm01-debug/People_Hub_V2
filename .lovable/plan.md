

## Área de PDI por colaborador — visão dedicada com progresso acessível

Adicionar uma **subrota `/pdi/:employeeId`** que concentra todos os planos PDI de um colaborador específico, com barra de progresso agregada, anúncios assertivos das mudanças (criação/conclusão/atraso) e acesso direto pela lista atual de PDIs.

### Entrega

**1. Nova rota `/pdi/:employeeId`**
Página dedicada que mostra todos os planos de um colaborador em um único lugar, com cabeçalho de identidade (avatar, nome, cargo) e métricas agregadas.

```text
[← Voltar]   👤 Maria Silva — Tech Lead
─────────────────────────────────────────
Progresso geral: ████████░░ 78%   3 planos · 12 ações concluídas / 16

[ Ativos (2) | Concluídos (1) | Cancelados (0) | Todos ]

┌─ Plano: Liderança Técnica 2025 ────────────┐
│ Progresso 65% · 5/8 ações · 2 atrasadas    │
│ [Ações expandidas inline com checkboxes]   │
└────────────────────────────────────────────┘
```

**2. Cabeçalho com métricas agregadas**
- **Progresso geral**: média ponderada do progresso de todos os planos ativos.
- **Resumo numérico**: total de planos, ações concluídas/pendentes, ações atrasadas (com badge destrutivo se > 0).
- **Avatar + nome + cargo** do colaborador (consulta a `profiles`).

**3. Filtro por status (tabs)**
Tabs com contagem por status: Ativos / Concluídos / Cancelados / Todos. Persistido em `user_view_preferences` com `view_key='pdi-employee-tab'`.

**4. Reuso dos componentes existentes**
Cada plano é renderizado com o `PDIPlanCard` já existente (sem duplicação de código). O botão "Novo PDI" no cabeçalho pré-preenche `employee_id` com o colaborador da rota.

**5. Anúncios acessíveis de mudanças**
Os mutadores em `usePDIMutations` já anunciam "Plano PDI criado", "Ação do PDI concluída" etc. via `useAnnounceSuccess` (assertive, 120 ms). Esta página adiciona dois anúncios novos:
- **Ao entrar na página**: `announce("Carregando plano PDI de {nome}")` (polite).
- **Ações atrasadas detectadas**: badge `role="status"` com `aria-live="polite"` informando "{N} ações atrasadas neste colaborador".

**6. Acesso a partir da listagem atual**
Adicionar botão "Ver perfil PDI" no `PDIPlanCard` (dropdown de ações), que navega para `/pdi/:employeeId`.

### Mudanças no código

**Novos arquivos**
- `src/pages/PDIEmployee.tsx` — página da rota `/pdi/:employeeId`.
- `src/components/pdi/PDIEmployeeHeader.tsx` — cabeçalho com avatar, nome, cargo e métricas agregadas.
- `src/components/pdi/PDIProgressSummary.tsx` — card com progresso geral + contagens (ativos / concluídos / atrasados).
- `src/hooks/usePDIByEmployee.ts` — hook derivado de `usePDIList` que filtra por `employee_id` da URL e expõe métricas agregadas via `useMemo`.

**Arquivos editados**
- `src/App.tsx` — registrar rota `/pdi/:employeeId` com `ProtectedRoute`.
- `src/components/pdi/PDIPlanForm.tsx` — aceitar prop opcional `defaultEmployeeId` e passar para `createPlan`.
- `src/components/pdi/PDIPlanCard.tsx` — adicionar item "Ver perfil PDI" no dropdown que navega para `/pdi/{employee_id}`.
- `src/components/pdi/index.ts` — exportar novos componentes.
- `src/pages/PDI.tsx` — adicionar link "Ver perfil" em cada cabeçalho de plano (atalho rápido).

### Detalhes técnicos

- **Sem mudança de schema**: usa `pdi_plans` e `pdi_actions` existentes; RLS atual (`employee_id = auth.uid() OR is_manager_of(...) OR admin`) já cobre o acesso.
- **Realtime**: o `usePDIList` já mantém canal de realtime para `pdi_plans`/`pdi_actions`; o hook derivado herda isso automaticamente.
- **Cálculo de "ações atrasadas"**: ação não concluída com `due_date < hoje` (via `parseLocalDate` do `lib/dates`).
- **Acessibilidade**:
  - Cabeçalho usa `<h1>` com `nome do colaborador + "— Plano de Desenvolvimento"`.
  - Tabs nativas do `@/components/ui/tabs` (já acessíveis com setas).
  - Métricas usam `<dl>` semântico para pares chave/valor.
  - Anúncios de progresso seguem o contrato do `LiveAnnouncer` (documentado em `docs/a11y-assertive-announces.md`): mutações usam assertive 120 ms; carregamento usa polite 0 ms.
- **Empty state**: se o colaborador não tiver planos, renderiza `EmptyState` com CTA "Criar primeiro PDI" pré-preenchendo `employee_id`.
- **Permissão de criação**: o botão "Novo PDI" só aparece se `auth.uid() === employeeId`, é admin ou é o `manager_id` (verificado via consulta ao `profiles` do alvo).

### Fora do escopo

- Edição inline de prazos das ações (mantém-se o fluxo atual via `PDIActionForm`).
- Comparação histórica de progresso ao longo do tempo (gráfico de evolução pode entrar em iteração futura).
- Export PDF do plano individual.

