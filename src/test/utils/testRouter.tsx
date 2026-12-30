import { ReactNode } from "react";
import { MemoryRouter, MemoryRouterProps } from "react-router-dom";

/**
 * Helper centralizado para montar `MemoryRouter` em testes com o mesmo
 * comportamento do `BrowserRouter` de produção (`AppRouter`).
 *
 * Use sempre este helper em vez de instanciar `<MemoryRouter>` direto:
 *  - garante paridade com produção (React Router v7: startTransition e
 *    relativeSplatPath já são o padrão, sem prop `future`);
 *  - centraliza o ponto de mudança quando surgir uma nova migração de router.
 *
 * Para suítes que precisam dos providers da app (QueryClient, Theme, Tooltip),
 * use `renderWithProviders` — ele já internaliza `TestMemoryRouter`.
 *
 * Para render "cru" sem providers, use `renderWithTestRouter` de
 * `./renderWithTestRouter`.
 */
interface TestMemoryRouterProps extends MemoryRouterProps {
  children: ReactNode;
}

export function TestMemoryRouter({
  children,
  initialEntries = ["/"],
  ...rest
}: TestMemoryRouterProps) {
  return (
    <MemoryRouter initialEntries={initialEntries} {...rest}>
      {children}
    </MemoryRouter>
  );
}
