import { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";

interface AppRouterProps {
  children: ReactNode;
}

/**
 * Único ponto de criação do `BrowserRouter` da aplicação.
 *
 * Em React Router v7 as flags `v7_startTransition` e `v7_relativeSplatPath`
 * são o comportamento padrão e a prop `future` foi removida dos tipos — não
 * repasse `ROUTER_FUTURE_FLAGS` aqui. Ver `@/lib/routerFutureFlags`.
 *
 * Não adicione outros `<BrowserRouter>` na árvore — sempre reutilize este
 * componente para garantir um único router na aplicação.
 */
export const AppRouter = ({ children }: AppRouterProps) => (
  <BrowserRouter>{children}</BrowserRouter>
);
