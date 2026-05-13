import { describe, it, expect, vi, beforeEach } from "vitest";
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
      pinned: Array.from({ length: 10 }, (_, i) => ({ id: `p${i}`, kind: 'command', label: `Item ${i}`, path: '/p' })),
      togglePin: togglePinMock,
      isPinned: () => true,
    }),
  };
});

function renderSearch() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <TooltipProvider>
          <LiveAnnouncer>
            <GlobalSearch open={true} setOpen={() => {}} />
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
    const btn = screen.getByRole("button", { name: /Fixar Item/i });

    act(() => {
      fireEvent.keyDown(btn, { key: "Enter" });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(/Limite de 10 favoritos atingido/i);
    expect(togglePinMock).not.toHaveBeenCalled();
  });

  it("Espaço no botão de fixar quando o limite está cheio anuncia 'limite atingido' e NÃO fixa", async () => {
    renderSearch();
    const btn = screen.getByRole("button", { name: /Fixar Item/i });

    act(() => {
      fireEvent.keyDown(btn, { key: " " });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(/Limite de 10 favoritos atingido/i);
    expect(togglePinMock).not.toHaveBeenCalled();
  });
});
