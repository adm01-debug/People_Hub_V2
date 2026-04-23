/**
 * Future flags do React Router v7 usadas pela aplicação inteira (produção e
 * testes). Centralizadas aqui para garantir que `BrowserRouter` (em
 * `AppRouter`) e qualquer `MemoryRouter`/`BrowserRouter` montado em testes
 * compartilhem exatamente a mesma configuração.
 *
 * Manter um único ponto de verdade evita divergências de comportamento entre
 * testes e produção e silencia os warnings emitidos pelo Router em CI.
 */
export const ROUTER_FUTURE_FLAGS = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;
