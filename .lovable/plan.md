
User wants Etapa 5 (OKRs/Metas) connected to DB. Looking at the context, `useObjectives` hook already exists, `ObjectiveForm`, `ObjectiveCard`, `KeyResultForm`, `KRProgressDialog` already exist, `objectives` and `key_results` tables exist with RLS, and the seed already inserted 2 objectives + 5 KRs for the test user. So the backend + components are largely done.

Need to verify: does `Metas.tsx` actually use the hook? Charts on the page real or mock? Let me plan based on what's likely missing without re-reading every file (token budget).

Most likely gaps:
1. `Metas.tsx` page may still render mock data instead of consuming `useObjectives`
2. `OKRProgressChart` is hardcoded mock — needs to derive from real objectives
3. Filters (scope: mine/team/company, period selector) may not be wired
4. Empty states / loading skeletons

Plan focused on these.

# Plano — Etapa 5: Metas/OKRs ao banco

## Estado atual (já pronto)
- Tabelas `objectives`, `key_results`, `key_result_updates` com RLS + triggers de progresso
- Hook `useObjectives` com CRUD + realtime + filtros
- Componentes `ObjectiveForm`, `ObjectiveCard`, `KeyResultForm`, `KRProgressDialog`
- Seed: 2 objetivos + 5 KRs já existem para a conta de teste

## O que falta conectar

### 1. Página `src/pages/Metas.tsx`
- Trocar dados mock pelo hook `useObjectives({ scope, period })`
- Header: botão "Novo objetivo" abrindo `ObjectiveForm`
- Filtros funcionais:
  - Tabs: **Meus / Equipe / Empresa / Todos**
  - Select de período (alimentado por `periods` do hook)
- Cards de stats reais:
  - Total de objetivos / Em andamento / Em risco / Concluídos
  - Progresso médio (média de `progress`)
  - KRs no prazo vs atrasados
- Lista renderizando `ObjectiveCard` para cada objetivo
- Loading com `Skeleton`, empty state amigável

### 2. `src/components/charts/OKRProgressChart.tsx`
- Receber `objectives` por prop em vez de constante hardcoded
- Agrupar por `period` (Q1/Q2/Q3/Q4) e contar por status
- Linha de meta = 85% (mantém)

### 3. Novo gráfico `OKRDistributionChart.tsx`
- Pie por escopo (individual/team/company) ou por status
- Usado no topo da página de Metas

### 4. `ObjectiveCard` — verificar ações
- Botões: editar, excluir, adicionar KR, atualizar progresso de cada KR
- Se faltar algo (ex: edit inline de status), adicionar dropdown de status

## Arquivos a editar/criar
- `src/pages/Metas.tsx` (reescrever consumindo hook)
- `src/components/charts/OKRProgressChart.tsx` (aceitar dados)
- `src/components/charts/OKRDistributionChart.tsx` (novo)
- `src/components/charts/index.ts` (export)
- `src/components/objectives/ObjectiveCard.tsx` (revisar ações se necessário)

## Validação
Após implementar, na conta `teste.qa@empresa.com`:
- `/metas` exibe os 2 objetivos seedados + 5 KRs com progresso real
- Criar novo objetivo → aparece na lista (realtime)
- Atualizar progresso de um KR → barra do objetivo recalcula automaticamente (trigger)
- Gráficos refletem os dados reais

## Próximas etapas
6 PDI → 7 1:1 → 8 Clima → 9 Treinamentos → 10 Dashboard real → 11 Notificações → 12 Polish → 13 Segurança final.
