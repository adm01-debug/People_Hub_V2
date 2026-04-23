import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
const STORAGE_KEY = "notificacoes:filters:v1";

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter future={ROUTER_FUTURE_FLAGS}>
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
 * Garante que o intervalo personalizado de /notificacoes seja resiliente a
 * dados corrompidos no localStorage. A página NÃO deve crashar e deve
 * sanitizar/limpar os valores inválidos automaticamente.
 */
describe("Notificacoes — localStorage corrompido no intervalo personalizado", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it("envelope JSON inválido → remove a entry e cai para defaults", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{not-json");
    renderPage();
    await screen.findByLabelText(/Filtrar por período/i);
    // A entry corrompida foi removida; em seguida o efeito de persistência
    // grava o estado atual (defaults) — então basta validar que não há mais
    // o conteúdo bruto inválido.
    const stored = window.localStorage.getItem(STORAGE_KEY);
    expect(stored).not.toBe("{not-json");
    if (stored) {
      // se reescrito, deve ser JSON válido representando os defaults.
      const parsed = JSON.parse(stored);
      expect(parsed.dateRange).toBe("all");
      expect(parsed.customFrom).toBeNull();
      expect(parsed.customTo).toBeNull();
    }
  });

  it("datas com formato inválido → ignora e grava null", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "all",
        unreadOnly: false,
        dateRange: "custom",
        customFrom: "abcd-ef-gh",
        customTo: 12345,
        query: "",
        sort: "newest",
        audit: false,
      }),
    );
    renderPage();
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(persisted.dateRange).toBe("custom");
      expect(persisted.customFrom).toBeNull();
      expect(persisted.customTo).toBeNull();
    });
  });

  it("par De > Até persistido → limpa para null/null automaticamente", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "all",
        unreadOnly: false,
        dateRange: "custom",
        customFrom: "2025-12-31",
        customTo: "2025-01-01",
        query: "",
        sort: "newest",
        audit: false,
      }),
    );
    renderPage();
    await screen.findByLabelText(/Filtrar por período/i);
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(persisted.dateRange).toBe("custom");
      expect(persisted.customFrom).toBeNull();
      expect(persisted.customTo).toBeNull();
    });
    // Sem datas inválidas, o erro persistente NÃO deve aparecer.
    expect(screen.queryByTestId("custom-range-error")).not.toBeInTheDocument();
  });

  it("dateRange desconhecido → cai para 'all'", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "all",
        unreadOnly: false,
        dateRange: "lifetime",
        customFrom: null,
        customTo: null,
      }),
    );
    renderPage();
    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("all"));
  });
});
