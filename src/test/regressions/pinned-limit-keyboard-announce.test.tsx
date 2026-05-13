import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, act, render } from "@testing-library/react";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "u1" }, hasRole: () => true }),
}));

const togglePinMock = vi.fn();
vi.mock("@/hooks/usePinnedSearches", async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    usePinnedSearches: () => ({
      items: Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, kind: 'command', label: `Item ${i}`, path: '/p' })),
      togglePin: togglePinMock,
      isPinned: () => false, // Garante que o botão seja "Fixar" e não "Desafixar"
      pin: vi.fn(),
      unpin: vi.fn(),
      reorder: vi.fn(),
      clear: vi.fn(),
    }),
    usePinnedSearchesSyncStatus: () => ({ status: 'synced', lastSyncedAt: Date.now(), lastSyncSource: 'server' }),
  };
});

function renderSearch() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <TooltipProvider>
          <LiveAnnouncer>
            <GlobalSearch />
          </LiveAnnouncer>
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Keyboard announce — Pinned limit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  it("Enter no botão de fixar quando o limite está cheio anuncia 'limite atingido' e NÃO fixa", async () => {
    renderSearch();
    
    // Abre a busca
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    
    const btn = await screen.findByRole("button", { name: /Fixar no Cmd\+K/i });

    act(() => {
      fireEvent.keyDown(btn, { key: "Enter" });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(/Limite de 10 favoritos atingido/i);
    expect(togglePinMock).not.toHaveBeenCalled();
  });
});
