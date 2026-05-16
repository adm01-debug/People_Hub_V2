import { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ROUTER_FUTURE_FLAGS } from "@/lib/routerFutureFlags";

interface AppRouterProps {
  children: ReactNode;
}

/**
 * Único ponto de criação do `BrowserRouter` da aplicação. Aplica as future
 * flags compartilhadas (`ROUTER_FUTURE_FLAGS`) para alinhar o comportamento
 * de produção com o de testes (que usam o mesmo conjunto via
 * `MemoryRouter future={ROUTER_FUTURE_FLAGS}`).
 *
 * Não adicione outros `<BrowserRouter>` na árvore — sempre reutilize este
 * componente para garantir consistência das flags.
 */
export const AppRouter = ({ children }: AppRouterProps) => (
  <BrowserRouter future={ROUTER_FUTURE_FLAGS}>
    <AnimatePresence mode="wait">
      {children}
    </AnimatePresence>
  </BrowserRouter>
);
