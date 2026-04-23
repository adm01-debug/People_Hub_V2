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
          <MemoryRouter initialEntries={[initialEntry]}>
            <LiveAnnouncer>
              <Routes>
                <Route
                  path="/notificacoes"
                  element={
                    <>
                      <Notificacoes />
                      <LocationProbe />
                    </>
                  }
                />
              </Routes>
            </LiveAnnouncer>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Notificacoes — persistência de range custom + datas ao alternar e recarregar", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("hidrata range=custom + from/to a partir da URL", async () => {
    renderAt("/notificacoes?range=custom&from=2024-01-10&to=2024-01-31");

    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("custom"));

    const fromInput = screen.getByLabelText(/Data inicial/i) as HTMLInputElement;
    const toInput = screen.getByLabelText(/Data final/i) as HTMLInputElement;
    expect(fromInput.value).toContain("10");
    expect(toInput.value).toContain("31");
  });

  it("preserva customFrom/To ao alternar custom → 90d → all → custom", async () => {
    const user = userEvent.setup();
    renderAt("/notificacoes?range=custom&from=2024-02-05&to=2024-02-20");

    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("custom"));

    // custom → 90d
    await user.selectOptions(select, "90d");
    await waitFor(() => {
      const url = screen.getByTestId("loc-search").textContent ?? "";
      expect(url).toContain("range=90d");
      expect(url).not.toContain("from=");
      expect(url).not.toContain("to=");
    });

    // 90d → all
    await user.selectOptions(select, "all");
    await waitFor(() => {
      const url = screen.getByTestId("loc-search").textContent ?? "";
      expect(url).not.toContain("range=");
    });

    // all → custom — datas anteriores devem reaparecer da memória/localStorage
    await user.selectOptions(select, "custom");
    await waitFor(() => {
      const url = screen.getByTestId("loc-search").textContent ?? "";
      expect(url).toContain("range=custom");
      expect(url).toContain("from=2024-02-05");
      expect(url).toContain("to=2024-02-20");
    });

    const fromInput = screen.getByLabelText(/Data inicial/i) as HTMLInputElement;
    const toInput = screen.getByLabelText(/Data final/i) as HTMLInputElement;
    expect(fromInput.value).toContain("05");
    expect(toInput.value).toContain("20");
  });

  it("usa localStorage como fallback ao recarregar sem URL params", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        category: "all",
        unreadOnly: false,
        dateRange: "custom",
        customFrom: "2024-03-01",
        customTo: "2024-03-15",
        query: "",
        sort: "newest",
        audit: false,
      }),
    );

    renderAt("/notificacoes");

    const select = (await screen.findByLabelText(/Filtrar por período/i)) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("custom"));

    const fromInput = screen.getByLabelText(/Data inicial/i) as HTMLInputElement;
    const toInput = screen.getByLabelText(/Data final/i) as HTMLInputElement;
    await waitFor(() => {
      expect(fromInput.value).toContain("01");
      expect(toInput.value).toContain("15");
    });
  });
});
