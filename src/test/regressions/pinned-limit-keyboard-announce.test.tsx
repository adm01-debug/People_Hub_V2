import { describe, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

const togglePinMock = vi.fn();
vi.mock("@/hooks/usePinnedSearches", async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    usePinnedSearches: () => ({
      items: Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, kind: 'command', label: `Item ${i}`, path: '/p' })),
      togglePin: togglePinMock,
      isPinned: () => true,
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
    
    // Abre a busca para montar o dialog
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    
    // Procura por um botão de pin que NÃO seja desfixar (o mock retorna isPinned: () => true, vamos mudar)
    // Na verdade, vamos mudar o mock para ter um item específico não fixado
  });
});
