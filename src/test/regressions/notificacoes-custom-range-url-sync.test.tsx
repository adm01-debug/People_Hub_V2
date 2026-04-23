import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-search" data-search={location.search} />;
}

function renderPage(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={[initialEntry]} future={ROUTER_FUTURE_FLAGS}>
            <LiveAnnouncer>
              <Notificacoes />
              <LocationProbe />
            </LiveAnnouncer>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

const getSearch = () =>
  screen.getByTestId("location-search").getAttribute("data-search") ?? "";

/**
 * URL ⇄ estado para o intervalo personalizado:
 *
 * 1. Com `range=custom` e `from`/`to` válidos, a URL reflete os três params.
 * 2. Com `from > to` (intervalo inválido), a página NÃO faz auto-swap —
 *    bloqueia o filtro e remove `from`/`to` da URL (apenas `range=custom`
 *    sobrevive). O usuário corrige manualmente ou via botão "Inverter datas".
 * 3. Após clicar em "Inverter datas", o par válido volta a ser persistido
 *    na URL imediatamente.
 */
describe("Notificacoes — sincronização URL ⇄ intervalo personalizado", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it("range=custom + from + to válidos: os três params permanecem na URL", async () => {
    renderPage("/notificacoes?range=custom&from=2025-04-01&to=2025-04-30");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/range=custom/);
      expect(s).toMatch(/from=2025-04-01/);
      expect(s).toMatch(/to=2025-04-30/);
    });
  });

  it("range=custom com De > Até: from/to são REMOVIDOS da URL (sem auto-swap)", async () => {
    renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
    // Erro persistente confirma que o estado é "inválido", não "swapped".
    await screen.findByTestId("custom-range-error");
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/range=custom/);
      expect(s).not.toMatch(/from=/);
      expect(s).not.toMatch(/to=/);
    });
  });

  it("clicar em 'Inverter datas' troca De↔Até e propaga o par válido para a URL", async () => {
    const user = userEvent.setup();
    renderPage("/notificacoes?range=custom&from=2025-12-31&to=2025-01-01");
    await screen.findByTestId("custom-range-error");
    await user.click(screen.getByTestId("custom-range-swap"));
    // Após inverter: De=2025-01-01, Até=2025-12-31 → erro some, params voltam.
    await waitFor(() =>
      expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument(),
    );
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/range=custom/);
      expect(s).toMatch(/from=2025-01-01/);
      expect(s).toMatch(/to=2025-12-31/);
    });
  });

  it("range=custom com De == Até (mesmo dia) é válido e ambos params ficam na URL", async () => {
    renderPage("/notificacoes?range=custom&from=2025-05-10&to=2025-05-10");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/from=2025-05-10/);
      expect(s).toMatch(/to=2025-05-10/);
    });
    expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument();
  });
});
