/**
 * React Router v7 future flags used em todos os testes que montam um
 * `MemoryRouter` (ou `BrowserRouter`) diretamente.
 *
 * Garantir que esses flags estejam ligados nos testes evita divergência
 * entre o comportamento de testes e o de produção (App.tsx já habilita as
 * mesmas flags), além de silenciar os warnings do Router em CI.
 */
export const ROUTER_FUTURE_FLAGS = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;
