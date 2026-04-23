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
const STORAGE_KEY = "notificacoes:filters:v1";

/**
 * Sonda que expõe os search params atuais para o teste inspecionar.
 * Atualizamos um data-attribute em vez de re-renderizar texto para evitar
 * disputas com o aria-live region da página.
 */
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-search" data-search={location.search} />;
}

function renderPage(initialEntry = "/notificacoes") {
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
  (screen.getByTestId("location-search").getAttribute("data-search") ?? "");

/**
 * URL hygiene: filtros nos seus valores DEFAULT (status=all, cat=all,
 * range=all, sort=newest, audit=off, sem query) NÃO devem aparecer como
 * query params. Isso mantém a URL canônica e compartilhável sem ruído.
 */
describe("Notificacoes — defaults não poluem a URL", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it("ao montar com URL limpa, nenhum param default é adicionado", async () => {
    renderPage("/notificacoes");
    await screen.findByLabelText(/Filtrar por período/i);
    // Deixa qualquer efeito de sincronização ocorrer.
    await waitFor(() => expect(getSearch()).toBe(""));
  });

  it("ao mudar para um valor não-default e voltar para default, o param é removido da URL", async () => {
    const user = userEvent.setup();
    renderPage("/notificacoes");
    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;

    // Muda para "90d" → range=90d deve aparecer.
    await user.selectOptions(select, "90d");
    await waitFor(() => expect(getSearch()).toMatch(/range=90d/));

    // Volta para "all" (default) → range deve sumir da URL.
    await user.selectOptions(select, "all");
    await waitFor(() => expect(getSearch()).not.toMatch(/range=/));
  });

  it("URL inicial trazendo defaults explícitos é normalizada (params removidos)", async () => {
    renderPage("/notificacoes?cat=all&status=all&range=all");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).not.toMatch(/cat=all/);
      expect(s).not.toMatch(/status=all/);
      expect(s).not.toMatch(/range=all/);
    });
  });

  it("não-defaults convivem com defaults sem reintroduzir os defaults na URL", async () => {
    // Apenas range custom é não-default; cat e status permanecem default.
    renderPage("/notificacoes?range=custom&from=2025-01-01&to=2025-01-31");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/range=custom/);
      expect(s).toMatch(/from=2025-01-01/);
      expect(s).toMatch(/to=2025-01-31/);
      expect(s).not.toMatch(/cat=/);
      expect(s).not.toMatch(/status=/);
    });
  });
});
