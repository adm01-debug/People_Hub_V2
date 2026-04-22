

## Teste de regressão: Radar não emite invariant `angleAxisId`

### Contexto

Já existe `src/test/regressions/radar-axes.test.tsx` que monta `PerformanceRadarChart` standalone e falha se `console.error/warn` mencionar `angleAxisId`, `radiusAxisId` ou `Invariant failed`. Falta cobrir o uso real do Radar dentro de `src/pages/Avaliacao.tsx` — se alguém wrappar `PolarAngleAxis`/`PolarRadiusAxis` em `forwardRef` no `recharts-fixes.tsx`, a regressão tem que pegar nos dois caminhos (componente isolado + página completa).

### Mudança

**Modificado: `src/test/regressions/radar-axes.test.tsx`**

Adicionar um segundo `it()` que renderiza `Avaliacao` (com providers via `renderWithProviders` de `src/test/utils/renderWithProviders.tsx`) e aplica o mesmo guard de `console.error/warn`:

1. Manter o teste existente (`PerformanceRadarChart` isolado).
2. Adicionar `it("renders Avaliacao page without axis-identity invariant")`:
   - Mockar `useAuth` via `src/test/mocks/auth.tsx` (padrão das outras regressões).
   - Mockar `@/integrations/supabase/client` via `src/test/mocks/supabase.ts` (retornos vazios — Radar usa fallback `FALLBACK` quando não há dados).
   - Renderizar `<Avaliacao />` com `renderWithProviders`.
   - `await screen.findBy...` em algum elemento estável da página (ex.: heading "Avaliações" ou similar) para garantir que o Radar foi montado, não só o skeleton.
   - Concatenar `errorSpy.mock.calls + warnSpy.mock.calls` e assertar `not.toMatch(/angleAxisId/i)`, `/radiusAxisId/i`, `/Invariant failed/i`.

3. Setup compartilhado: mover `errorSpy`/`warnSpy` para o `beforeEach` que já existe (já está). Reaproveitar.

4. Garantir que mocks não vazem entre testes: `vi.clearAllMocks()` no `afterEach` (já coberto pelo `mockRestore`).

### Decisões técnicas

- **Por que renderizar a página inteira e não só o `EvaluationForm`?** Avaliacao é onde o Radar vive em produção. Se algum dia alguém adicionar provider/wrapper que afete identidade de tipo (improvável mas possível), o teste pega.
- **Mock de Supabase sem dados**: o `PerformanceRadarChart` aceita `data` opcional e usa `FALLBACK` interno quando vazio — ideal para teste, sem precisar mockar competências reais.
- **`findBy` com timeout curto**: garantir que o componente que contém o Radar realmente montou. Se a página renderizar só skeletons, a regressão não exercita o Radar.
- **Não criar arquivo novo**: melhor consolidar no `radar-axes.test.tsx` existente — ambos os testes têm a mesma intenção e setup.

### Critérios de sucesso

- `radar-axes.test.tsx` passa com 2 testes.
- Se alguém wrappar `PolarAngleAxis`/`PolarRadiusAxis` em `forwardRef` em `recharts-fixes.tsx`, **ambos** os testes falham com mensagem clara mencionando `angleAxisId`.
- Sem mock de `recharts` — usa a lib real (queremos testar identidade de tipo verdadeira).
- Workflow `regressions.yml` continua passando (nenhuma config de Vitest muda).
- Sem mudanças em código de produção (`PerformanceRadarChart`, `Avaliacao`, `recharts-fixes`).

### Arquivos

**Modificados:**
- `src/test/regressions/radar-axes.test.tsx` — adicionar segundo `it()` cobrindo `Avaliacao.tsx`.

**Sem mudanças em:** componentes de produção, mocks, `vitest.config.ts`, workflows CI.

### Fora de escopo

- Snapshot test do SVG do Radar (frágil, não agrega ao guard).
- Cobrir outras páginas que usam Recharts (Dashboard, Clima) — esses não usam Radar; se aparecer regressão de `XAxis`/`YAxis` no futuro, criar teste análogo nesse momento.
- Refatorar `radar-axes.test.tsx` para `describe.each` — overkill para 2 casos.

