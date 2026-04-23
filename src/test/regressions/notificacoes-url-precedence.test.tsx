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

function renderAt(initialEntry: string) {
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

describe("Notificacoes — URL params têm precedência sobre localStorage", () => {
  beforeEach(() => {
    // localStorage tem um conjunto de filtros; URL deve sobrescrever
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "evaluation",
        unreadOnly: false,
        dateRange: "7d",
        customFrom: null,
        customTo: null,
      }),
    );
  });

  afterEach(() => {
    window.localStorage.removeItem(STORAGE_KEY);
  });

  it("aplica cat e status da URL em vez dos valores do localStorage", async () => {
    renderAt("/notificacoes?status=unread&cat=feedback");

    // A tab "Feedback" deve estar selecionada (vinda da URL), não "Avaliação" (localStorage)
    await waitFor(() => {
      const feedbackTab = screen.getByRole("tab", { name: /Feedback/i });
      expect(feedbackTab).toHaveAttribute("data-state", "active");
    });

    const evaluationTab = screen.getByRole("tab", { name: /Avaliação/i });
    expect(evaluationTab).toHaveAttribute("data-state", "inactive");

    // O switch "Apenas não lidas" deve estar marcado (vindo da URL)
    const unreadSwitch = screen.getByRole("switch", { name: /Apenas não lidas/i });
    expect(unreadSwitch).toHaveAttribute("aria-checked", "true");
  });

  it("usa localStorage como fallback quando a URL não traz os params", async () => {
    renderAt("/notificacoes");

    // Sem params na URL → cai no localStorage (category=evaluation)
    await waitFor(() => {
      const evaluationTab = screen.getByRole("tab", { name: /Avaliação/i });
      expect(evaluationTab).toHaveAttribute("data-state", "active");
    });

    const unreadSwitch = screen.getByRole("switch", { name: /Apenas não lidas/i });
    expect(unreadSwitch).toHaveAttribute("aria-checked", "false");
  });
});
