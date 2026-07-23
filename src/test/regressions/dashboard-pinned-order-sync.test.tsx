/**
 * Regressão: o widget "Meus favoritos" do Dashboard renderiza os cards na
 * mesma ordem do singleton compartilhado por `usePinnedSearches` (a mesma
 * fonte do Cmd+K), e reage imediatamente a `pin`, `reorder` e `unpin`.
 */
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { buildStorageKey } from "@/lib/storage-keys";

// Mock do announcer (não testamos SR aqui).
vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => vi.fn(),
}));

const STORAGE_KEY = buildStorageKey("pinnedSearches");

beforeEach(() => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  vi.resetModules();
});

afterEach(() => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
});

async function loadHookAndComponent() {
  const hookMod = await import("@/hooks/usePinnedSearches");
  const compMod = await import("@/components/dashboard/PinnedShortcuts");
  return { hookMod, PinnedShortcuts: compMod.PinnedShortcuts };
}

function getCardLabels(container: HTMLElement): string[] {
  // Cada card é um <a aria-label="Abrir <label>"> dentro do grid.
  const links = within(container).queryAllByRole("link");
  return links
    .map((el) => el.getAttribute("aria-label") ?? "")
    .filter((l) => l.startsWith("Abrir "))
    .map((l) => l.replace(/^Abrir /, ""));
}

describe("Dashboard PinnedShortcuts — ordem espelha o singleton (Cmd+K)", () => {
  it("renderiza na ordem do hook após pins sequenciais (mais recente primeiro)", async () => {
    const { hookMod, PinnedShortcuts } = await loadHookAndComponent();

    // pin A, B, C → ordem esperada: C, B, A (pin faz prepend).
    act(() => {
      hookMod.setPinnedStateDirect([]);
    });
    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());
    act(() => {
      result.current.pin({ id: "a", kind: "profile", label: "Alice", path: "/p/a" });
    });
    act(() => {
      result.current.pin({ id: "b", kind: "profile", label: "Bruno", path: "/p/b" });
    });
    act(() => {
      result.current.pin({ id: "c", kind: "profile", label: "Carla", path: "/p/c" });
    });

    const { container } = renderWithProviders(<PinnedShortcuts />);
    expect(getCardLabels(container)).toEqual(["Carla", "Bruno", "Alice"]);
  });

  it("reordenar via API do hook reflete imediatamente no widget", async () => {
    const { hookMod, PinnedShortcuts } = await loadHookAndComponent();
    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
        { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(<PinnedShortcuts />);
    expect(getCardLabels(container)).toEqual(["Alice", "Bruno", "Carla"]);

    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());

    // Move "Carla" para a posição de "Alice" → ordem esperada: C, A, B.
    act(() => {
      result.current.reorder("c", "profile", "a", "profile");
    });

    expect(getCardLabels(container)).toEqual(["Carla", "Alice", "Bruno"]);
  });

  it("unpin no widget remove o card e preserva ordem dos restantes", async () => {
    const { hookMod, PinnedShortcuts } = await loadHookAndComponent();
    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
        { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(<PinnedShortcuts />);
    expect(getCardLabels(container)).toEqual(["Alice", "Bruno", "Carla"]);

    const user = userEvent.setup();
    const unpinBruno = within(container).getByRole("button", { name: /desafixar bruno/i });
    await user.click(unpinBruno);

    await waitFor(() => expect(getCardLabels(container)).toEqual(["Alice", "Carla"]));
  });

  it("pin via API externa (Cmd+K) com widget montado: novo card aparece no topo", async () => {
    const { hookMod, PinnedShortcuts } = await loadHookAndComponent();
    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 2 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(<PinnedShortcuts />);
    expect(getCardLabels(container)).toEqual(["Alice", "Bruno"]);

    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());
    act(() => {
      result.current.pin({ id: "d", kind: "profile", label: "Diana", path: "/p/d" });
    });

    expect(getCardLabels(container)).toEqual(["Diana", "Alice", "Bruno"]);
  });
});
