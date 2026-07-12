import { ReactNode } from "react";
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
 *
 * Para render "cru" sem providers, use `renderWithTestRouter` de
 * `./renderWithTestRouter`.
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
