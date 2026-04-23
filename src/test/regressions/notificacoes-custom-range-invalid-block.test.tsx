import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
const STORAGE_KEY = "notificacoes:filters:v1";

function renderPage(initialEntry = "/notificacoes") {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={[initialEntry]} future={ROUTER_FUTURE_FLAGS}>
            <LiveAnnouncer>
              <Notificacoes />
            </LiveAnnouncer>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

/**
 * Quando o intervalo personalizado fica inválido em runtime (De > Até via URL
 * ou pickers), o filtro NÃO é aplicado: exibimos uma mensagem de erro
 * persistente, marcamos `aria-invalid` nos campos e bloqueamos a propagação
 * para URL/storage. O caso de localStorage corrompido na carga é coberto em
 * notificacoes-corrupted-storage.test.tsx — a sanitização ocorre antes do
 * mount, então não chega a este caminho.
 */
describe("Notificacoes — intervalo personalizado inválido em runtime", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it("exibe mensagem de erro persistente quando a URL traz De > Até", async () => {
    renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
    const error = await screen.findByTestId("custom-range-error");
    expect(error.textContent).toMatch(/intervalo inválido/i);
    await new Promise((r) => setTimeout(r, 400));
    expect(screen.getByTestId("custom-range-error")).toBeInTheDocument();
  });

  it("anuncia o erro para leitores de tela", async () => {
    renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
    const politeRegion = await screen.findByRole("status");
    await waitFor(
      () => expect(politeRegion).toHaveTextContent(/intervalo de datas inválido/i),
      { timeout: 1500 },
    );
  });

  it("não persiste from/to inválidos no localStorage (gravados como null)", async () => {
    renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
    await screen.findByTestId("custom-range-error");
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(persisted.customFrom).toBeNull();
      expect(persisted.customTo).toBeNull();
    });
  });

  it("limpar as datas remove a mensagem de erro", async () => {
    const user = userEvent.setup();
    renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
    await screen.findByTestId("custom-range-error");
    // Há um "Limpar filtros" global e um "Limpar" inline do range; pegamos
    // o segundo (inline) para resetar apenas as datas custom.
    const limparBtns = screen.getAllByRole("button", { name: /^Limpar$/i });
    await user.click(limparBtns[limparBtns.length - 1]);
    await waitFor(() =>
      expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument(),
    );
  });
});
