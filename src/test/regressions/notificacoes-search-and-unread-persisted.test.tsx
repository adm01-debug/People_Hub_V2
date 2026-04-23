import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
const STORAGE_KEY = "notificacoes:filters:v1";

vi.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    loading: false,
    markAsRead: vi.fn(),
    markAsUnread: vi.fn(),
    markAllAsRead: vi.fn(),
    reload: vi.fn(),
  }),
}));

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="loc-search">{loc.search}</div>;
}

function renderAt(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={[initialEntry]} future={ROUTER_FUTURE_FLAGS}>
            <LiveAnnouncer>
              <Routes>
                <Route path="/notificacoes" element={<><Notificacoes /><LocationProbe /></>} />
              </Routes>
            </LiveAnnouncer>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Notificacoes — persistência de busca + Apenas não lidas (URL & localStorage)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("escreve q= e status=unread na URL e em localStorage ao alterar busca/switch", async () => {
    const user = userEvent.setup();
    renderAt("/notificacoes");

    const search = screen.getByLabelText(/Buscar notificações/i);
    await user.type(search, "alpha");

    const switchEl = screen.getByRole("switch", { name: /Apenas não lidas/i });
    await user.click(switchEl);

    // Espera o debounce de 250 ms da busca refletir na URL
    await waitFor(
      () => {
        const url = screen.getByTestId("loc-search").textContent ?? "";
        expect(url).toContain("status=unread");
        expect(url).toContain("q=alpha");
      },
      { timeout: 1500 },
    );

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    expect(stored.unreadOnly).toBe(true);
    expect(stored.query).toBe("alpha");
  });

  it("hidrata busca e switch a partir dos query params ao carregar a página", async () => {
    renderAt("/notificacoes?q=beta&status=unread");

    const search = screen.getByLabelText(/Buscar notificações/i) as HTMLInputElement;
    const switchEl = screen.getByRole("switch", { name: /Apenas não lidas/i });

    await waitFor(() => {
      expect(search.value).toBe("beta");
      expect(switchEl).toHaveAttribute("aria-checked", "true");
    });
  });

  it("usa localStorage como fallback quando a URL não traz q nem status", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "all",
        unreadOnly: true,
        dateRange: "all",
        customFrom: null,
        customTo: null,
        query: "gamma",
      }),
    );

    renderAt("/notificacoes");

    const search = screen.getByLabelText(/Buscar notificações/i) as HTMLInputElement;
    const switchEl = screen.getByRole("switch", { name: /Apenas não lidas/i });

    await waitFor(() => {
      expect(search.value).toBe("gamma");
      expect(switchEl).toHaveAttribute("aria-checked", "true");
    });
  });

  it("limpa q da URL quando a busca é apagada", async () => {
    const user = userEvent.setup();
    renderAt("/notificacoes?q=alpha");

    const search = screen.getByLabelText(/Buscar notificações/i) as HTMLInputElement;
    await waitFor(() => expect(search.value).toBe("alpha"));

    await user.clear(search);

    await waitFor(
      () => {
        const url = screen.getByTestId("loc-search").textContent ?? "";
        expect(url).not.toContain("q=");
      },
      { timeout: 1500 },
    );
  });
});
