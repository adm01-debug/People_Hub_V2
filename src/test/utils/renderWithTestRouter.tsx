import { ReactElement } from "react";
import { render, RenderOptions } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router-dom";
import { TestMemoryRouter } from "./testRouter";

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
