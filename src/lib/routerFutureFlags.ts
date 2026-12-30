/**
 * Ponto único de referência do comportamento do React Router.
 *
 * O projeto roda em `react-router-dom` v7, onde `v7_startTransition` e
 * `v7_relativeSplatPath` já são o comportamento padrão e foram REMOVIDAS da
 * prop `future` de `BrowserRouter`/`MemoryRouter` — passá-las ali é erro de
 * tipo desde a v7. O objeto é mantido apenas como registro do que está ativo
 * (e como referência única das asserções de teste).
 *
 * Se surgirem flags de migração (v8), adicione-as aqui e aplique em
 * `AppRouter` (produção) e `TestMemoryRouter` (testes).
 */
export const ROUTER_FUTURE_FLAGS = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;
