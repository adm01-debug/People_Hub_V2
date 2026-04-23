import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";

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
          <MemoryRouter initialEntries={[initialEntry]}>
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
 * Hardening da leitura de query params: valores inválidos para `cat`, `status`
 * e `range` devem ser ignorados silenciosamente, caindo no default — e o
 * efeito de sincronização state→URL deve normalizar a URL removendo o lixo.
 *
 * A validação está em `readFiltersFromParams` (Notificacoes.tsx). Estes testes
 * travam o contrato de ponta a ponta e protegem contra regressões silenciosas.
 */
describe("Notificacoes — params inválidos na URL caem no default", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it("cat inválido (cat=hacker) → seleciona 'Todas' e remove da URL", async () => {
    renderPage("/notificacoes?cat=hacker");
    await screen.findByLabelText(/Filtrar por período/i);
    // Aba "Todas" deve estar ativa.
    const allTab = screen.getByRole("tab", { name: /^Todas/i });
    await waitFor(() => expect(allTab).toHaveAttribute("data-state", "active"));
    // URL deve ser limpa (sem cat=).
    await waitFor(() => expect(getSearch()).not.toMatch(/cat=/));
  });

  it("status inválido (status=banana) → unreadOnly=false e remove da URL", async () => {
    renderPage("/notificacoes?status=banana");
    const select = (await screen.findByLabelText(/Filtrar por status/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("all"));
    await waitFor(() => expect(getSearch()).not.toMatch(/status=/));
  });

  it("range inválido (range=lifetime) → dateRange='all' e remove da URL", async () => {
    renderPage("/notificacoes?range=lifetime");
    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("all"));
    await waitFor(() => expect(getSearch()).not.toMatch(/range=/));
  });

  it("range válido com from/to inválidos → mantém range, descarta datas inválidas", async () => {
    // range=custom é válido, mas as datas são lixo.
    renderPage("/notificacoes?range=custom&from=not-a-date&to=also-bad");
    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("custom"));
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/range=custom/);
      expect(s).not.toMatch(/from=/);
      expect(s).not.toMatch(/to=/);
    });
  });

  it("múltiplos params inválidos juntos são todos ignorados e a URL fica vazia", async () => {
    renderPage("/notificacoes?cat=xxx&status=yyy&range=zzz");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).not.toMatch(/cat=/);
      expect(s).not.toMatch(/status=/);
      expect(s).not.toMatch(/range=/);
    });
  });

  it("string vazia em params (?cat=&status=&range=) também cai nos defaults", async () => {
    renderPage("/notificacoes?cat=&status=&range=");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).not.toMatch(/cat=/);
      expect(s).not.toMatch(/status=/);
      expect(s).not.toMatch(/range=/);
    });
  });

  it("case-sensitive: 'Unread' (com maiúscula) é inválido e cai no default", async () => {
    // O contrato aceita exatamente "unread" / "all" — variações são inválidas.
    renderPage("/notificacoes?status=Unread");
    const select = (await screen.findByLabelText(/Filtrar por status/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("all"));
    await waitFor(() => expect(getSearch()).not.toMatch(/status=/));
  });

  it("params inválidos convivem com params válidos sem afetá-los", async () => {
    // cat válido + range inválido: cat sobrevive, range vira 'all' e some.
    renderPage("/notificacoes?cat=feedback&range=lifetime");
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const s = getSearch();
      expect(s).toMatch(/cat=feedback/);
      expect(s).not.toMatch(/range=/);
    });
  });
});
