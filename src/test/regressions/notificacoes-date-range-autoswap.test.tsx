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

describe("Notificacoes — auto-swap de intervalo de datas inválido", () => {
  beforeEach(() => {
    // Pré-popula filtros persistidos com intervalo inválido (De > Até)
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

  it("anuncia para leitores de tela quando inverte De/Até automaticamente", async () => {
    renderPage();

    const politeRegion = await screen.findByRole("status");

    await waitFor(
      () => {
        expect(politeRegion).toHaveTextContent(
          "Intervalo de datas inválido — datas invertidas automaticamente",
        );
      },
      { timeout: 1500 },
    );

    // E os filtros persistidos devem ter sido corrigidos
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
      expect(persisted.customFrom).toBe("2025-01-01");
      expect(persisted.customTo).toBe("2025-12-31");
    });
  });
});
