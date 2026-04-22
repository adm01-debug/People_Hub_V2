

## Repro documentado do erro Recharts Radar no Dashboard

### Diagnóstico

O Radar do Dashboard é renderizado em `src/pages/Dashboard.tsx` (seção "Competências") e consome `competencies` de `useDashboard()`. O erro histórico do Recharts (`Invariant failed: Specifying a(n) angleAxisId requires a corresponding angleAxisId on the targeted graphical component Radar`) acontece quando a identidade de tipo de `PolarAngleAxis`/`PolarRadiusAxis` é quebrada (ex.: wrapping em `forwardRef`).

Estado atual:
- `PerformanceRadarChart` importa eixos direto de `recharts` ✅
- `recharts-fixes.tsx` só wrappa `CartesianGrid`/`PolarGrid` ✅
- ESLint bloqueia wrappers de eixos ✅
- Diagnóstico dev-only emite warn + trace se eixos sumirem ✅
- Teste `radar-axes.test.tsx` cobre `PerformanceRadarChart` standalone + `Avaliacao.tsx`

**Lacuna identificada:** não existe repro reproduzível e documentado da rota Dashboard. Se o bug reaparecer (ex.: mudança no `recharts-fixes` que escapa do ESLint via path relativo, ou regressão em minor version do Recharts), não há roteiro para validar a correção rapidamente.

### Solução

Adicionar repro em duas camadas:

**1. Documentação operacional** (`docs/repro-radar-axes.md`): roteiro passo-a-passo do repro manual via UI do Dashboard, incluindo:
- Rota exata: `/` (Dashboard) e `/avaliacao`
- Seção: card "Competências" no Dashboard, gráfico radar em Avaliacao
- Como forçar o bug em dev (instruções para temporariamente wrappear `PolarAngleAxis` em `forwardRef` no `recharts-fixes.tsx` e observar o invariant)
- Como confirmar a correção: ESLint deve bloquear, teste `radar-axes.test.tsx` deve falhar, console dev deve emitir o warn `[PerformanceRadarChart] Radar montado sem eixos esperados`
- Sinais visuais esperados: `EmptyState` "Sem dados suficientes" se `competencies.length < 3`, radar normal caso contrário

**2. Teste de regressão da rota Dashboard** (`src/test/regressions/dashboard-radar-axes.test.tsx`): novo teste que renderiza `Dashboard` completo via `renderWithProviders`, mocka `useDashboard` para retornar `competencies` válidas (≥3 itens) e falha se `console.error/warn` mencionar `angleAxisId`, `radiusAxisId` ou `Invariant failed`. Complementa o `radar-axes.test.tsx` existente (que cobre `PerformanceRadarChart` standalone e `Avaliacao.tsx`) cobrindo agora especificamente o caminho do Dashboard.

### Mudanças

**Novo: `docs/repro-radar-axes.md`**

Conteúdo:
- Histórico do bug (1 parágrafo: `forwardRef` em axis quebra identidade de tipo).
- Repro passo-a-passo (como forçar localmente, como reverter).
- Como confirmar correção (3 sinais: ESLint, teste, console dev).
- Onde os guards estão (links para `eslint.config.js`, `recharts-fixes.tsx`, `PerformanceRadarChart.tsx`, `radar-axes.test.tsx`).
- Critérios de "verde": todos os 4 guards ativos.

**Novo: `src/test/regressions/dashboard-radar-axes.test.tsx`**

Estrutura:
- Mock de `useDashboard` retornando shape mínimo válido com `competencies` de 3+ itens (subjects: Liderança, Comunicação, Técnico).
- Mock de `useAuth` (via `src/test/mocks/auth.tsx`).
- Mock de `supabase` (via `src/test/mocks/supabase.ts`) — necessário porque outros componentes do Dashboard (PinnedShortcuts) podem chamar.
- Espia `console.error` e `console.warn` antes do render.
- Renderiza `<Dashboard />` via `renderWithProviders`.
- Aguarda render do radar (`findByRole('article')` ou seletor SVG).
- Asserção: nenhuma chamada de `console.error/warn` contém `angleAxisId`, `radiusAxisId` ou `Invariant failed`.
- Cleanup dos spies.

### Critérios de sucesso

- `docs/repro-radar-axes.md` existe e é referenciado por `radar-axes.test.tsx` (comentário no topo) e por `recharts-fixes.tsx` (comentário existente que já fala do invariant pode linkar).
- `src/test/regressions/dashboard-radar-axes.test.tsx` passa no estado atual (sem warn/error de axis).
- Workflow `regressions.yml` continua verde.
- Teste novo aparece no output de `npm test` e cobre o caminho `Dashboard → PerformanceRadarChart`.
- Sem mudanças em código de produção; sem novo deps.
- Se alguém wrappear `PolarAngleAxis` futuramente burlando ESLint, o teste novo (Dashboard) E o teste existente (Avaliacao + standalone) falham — defesa em profundidade.

### Detalhes técnicos

- Usar `vi.mock` para `@/hooks/useDashboard` retornando shape estável (KPIs zerados, arrays vazios exceto `competencies`).
- Usar `renderWithProviders` (já existe em `src/test/utils/renderWithProviders.tsx`) para Router + Auth + QueryClient.
- Asserção segue padrão de `radar-axes.test.tsx`: regex `/(angleAxisId|radiusAxisId|Invariant failed)/i` aplicado ao primeiro arg de cada call do spy.
- `findByRole` com timeout default da RTL é suficiente — Recharts monta sincronamente em jsdom para esse caso.
- Não importa o conteúdo visual do SVG (jsdom não calcula layout) — o que importa é que o `<RadarChart>` foi montado sem invariant.

### Arquivos

**Novos:**
- `docs/repro-radar-axes.md` — roteiro de repro + critérios de "verde".
- `src/test/regressions/dashboard-radar-axes.test.tsx` — teste de regressão da rota Dashboard.

**Sem mudanças em:** `Dashboard.tsx`, `PerformanceRadarChart.tsx`, `useDashboard.ts`, `recharts-fixes.tsx`, `eslint.config.js`, `radar-axes.test.tsx` existente, `vitest.config.ts`, workflows CI.

### Fora de escopo

- Cobrir `Avaliacao.tsx` no teste novo — já coberto por `radar-axes.test.tsx`.
- Mock E2E (Playwright) abrindo o Dashboard real no browser — desnecessário; jsdom + spy de console é suficiente para detectar invariant.
- Documentação genérica de "como debugar Recharts" — escopo é o bug específico do Radar.
- Adicionar screenshot do bug em `docs/` — texto + steps são auto-contidos.
- Centralizar a regex `/(angleAxisId|radiusAxisId|Invariant failed)/i` em util compartilhado entre os 2 testes — duplicação trivial; refatorar quando aparecer 3º caso.

