import { ReactElement, ReactNode } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { MemoryRouter, MemoryRouterProps } from "react-router-dom";
import { ROUTER_FUTURE_FLAGS } from "@/lib/routerFutureFlags";

/**
 * Helper centralizado para montar `MemoryRouter` em testes com as mesmas
 * future flags do `BrowserRouter` de produção (`AppRouter`).
 *
 * Use sempre este helper em vez de instanciar `<MemoryRouter>` direto:
 *  - garante paridade com produção (v7_startTransition, v7_relativeSplatPath);
 *  - evita warnings de "React Router Future Flag" nos testes;
 *  - centraliza o ponto de mudança quando migrarmos para React Router v7.
 *
 * Para suítes que precisam dos providers da app (QueryClient, Theme, Tooltip),
 * use `renderWithProviders` — ele já internaliza `TestMemoryRouter`.
 */
interface TestMemoryRouterProps extends Omit<MemoryRouterProps, "future"> {
  children: ReactNode;
}

export function TestMemoryRouter({
  children,
  initialEntries = ["/"],
  ...rest
}: TestMemoryRouterProps) {
  return (
    <MemoryRouter
      initialEntries={initialEntries}
      future={ROUTER_FUTURE_FLAGS}
      {...rest}
    >
      {children}
    </MemoryRouter>
  );
}

interface RenderWithTestRouterOptions extends Omit<RenderOptions, "wrapper"> {
  /** Caminho inicial. Atalho para `initialEntries: [route]`. */
  route?: string;
  /** Sobrescreve `initialEntries` quando precisar de mais de uma entrada. */
  initialEntries?: MemoryRouterProps["initialEntries"];
}

/**
 * Render "cru" com `TestMemoryRouter` apenas — sem QueryClient/Theme/Tooltip.
 * Útil para testes de redirecionamento e rotas que não dependem dos providers
 * da aplicação (ex.: cenários de `ProtectedRoute` sem usuário).
 */
export function renderWithTestRouter(
  ui: ReactElement,
  { route, initialEntries, ...options }: RenderWithTestRouterOptions = {},
) {
  const entries = initialEntries ?? [route ?? "/"];
  return render(
    <TestMemoryRouter initialEntries={entries}>{ui}</TestMemoryRouter>,
    options,
  );
}

export { ROUTER_FUTURE_FLAGS };
