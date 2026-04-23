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

const STORAGE_KEY = "notificacoes:filters:v1";

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter>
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
 * Comportamento atual: ao detectar intervalo inválido (De > Até), NÃO invertemos
 * automaticamente. Em vez disso:
 *  - exibimos uma mensagem de erro persistente ao lado dos seletores;
 *  - bloqueamos a propagação de from/to para a URL e localStorage;
 *  - anunciamos o erro para leitores de tela uma vez por transição.
 */
describe("Notificacoes — intervalo personalizado inválido bloqueia atualização do filtro", () => {
  beforeEach(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "all",
        unreadOnly: false,
        dateRange: "custom",
        customFrom: "2025-12-31",
        customTo: "2025-01-01",
      }),
    );
  });

  afterEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it("anuncia o erro para leitores de tela", async () => {
    renderPage();
    const politeRegion = await screen.findByRole("status");
    await waitFor(
      () => {
        expect(politeRegion).toHaveTextContent(
          /intervalo de datas inválido/i,
        );
      },
      { timeout: 1500 },
    );
  });

  it("exibe mensagem de erro persistente ao lado dos seletores", async () => {
    renderPage();
    const error = await screen.findByTestId("custom-range-error");
    expect(error.textContent).toMatch(/intervalo inválido/i);
    // O erro permanece (não é auto-removido).
    await new Promise((r) => setTimeout(r, 400));
    expect(screen.getByTestId("custom-range-error")).toBeInTheDocument();
  });

  it("não persiste from/to inválidos no localStorage (gravados como null)", async () => {
    renderPage();
    await screen.findByTestId("custom-range-error");
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(persisted.customFrom).toBeNull();
      expect(persisted.customTo).toBeNull();
    });
  });
});
