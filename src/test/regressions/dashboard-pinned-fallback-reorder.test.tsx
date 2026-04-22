/**
 * Regressão: fallback de DnD no Dashboard PinnedShortcuts.
 *
 * Cobre:
 *  - Banner aparece quando fallback está ativo (manual).
 *  - 3 falhas consecutivas de drag ativam fallback automaticamente.
 *  - Menu MoreVertical sempre disponível e exibe ações de reordenação.
 *  - Clique em "Mover para cima" no menu altera a ordem persistida.
 *  - Preferência manual (forced-on) persiste através de remount.
 */
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { buildStorageKey } from "@/lib/storage-keys";

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => vi.fn(),
}));

const PINNED_KEY = buildStorageKey("pinnedSearches");
const FALLBACK_KEY = buildStorageKey("pinnedDndFallback");

function clearStorage() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PINNED_KEY);
  window.localStorage.removeItem(FALLBACK_KEY);
}

beforeEach(() => {
  clearStorage();
  vi.resetModules();
});

afterEach(() => {
  clearStorage();
});

async function setupWithItems() {
  const hookMod = await import("@/hooks/usePinnedSearches");
  const fallbackMod = await import("@/hooks/useDndFallbackDetection");
  const compMod = await import("@/components/dashboard/PinnedShortcuts");
  act(() => {
    hookMod.setPinnedStateDirect([
      { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
      { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
      { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
    ]);
  });
  const utils = renderWithProviders(<compMod.PinnedShortcuts />);
  return { hookMod, fallbackMod, ...utils };
}

describe("Dashboard PinnedShortcuts — fallback de DnD", () => {
  it("ativar fallback manual exibe banner no Dashboard", async () => {
    const { fallbackMod, container } = await setupWithItems();

    // O DndContext cria seu próprio role=status (DndLiveRegion). Ignoramos esse e
    // procuramos o banner pela classe / texto característico.
    function bannerVisible(): boolean {
      const statuses = container.ownerDocument.body.querySelectorAll('[role="status"]');
      return Array.from(statuses).some((el) =>
        /(Modo botões|arrastar indisponível)/i.test(el.textContent ?? ""),
      );
    }
    expect(bannerVisible()).toBe(false);

    const useHook = fallbackMod.useDndFallbackDetection;
    const probe = { enable: null as null | (() => void) };
    function Probe() {
      const f = useHook();
      probe.enable = () => f.enableFallback("manual");
      return null;
    }
    renderWithProviders(<Probe />);
    act(() => probe.enable?.());

    expect(bannerVisible()).toBe(true);
  });

  it("3 falhas consecutivas de drag ativam fallback automaticamente", async () => {
    await setupWithItems();
    const fallbackMod = await import("@/hooks/useDndFallbackDetection");
    const useHook = fallbackMod.useDndFallbackDetection;
    const probe = {
      record: null as null | ((o: "no-drop" | "success" | "cancelled") => void),
      active: false,
    };
    function Probe() {
      const f = useHook();
      probe.record = f.recordDragOutcome;
      probe.active = f.fallbackActive;
      return null;
    }
    const { rerender } = renderWithProviders(<Probe />);

    expect(probe.active).toBe(false);
    act(() => {
      probe.record?.("no-drop");
      probe.record?.("no-drop");
      probe.record?.("no-drop");
    });
    rerender(<Probe />);
    expect(probe.active).toBe(true);
  });

  it("menu MoreVertical é renderizado em cada card e abre opções de reordenação", async () => {
    const user = userEvent.setup();
    const { container } = await setupWithItems();

    const triggers = container.querySelectorAll('[aria-label^="Ações para "]');
    expect(triggers.length).toBe(3);

    await user.click(triggers[1] as HTMLElement);

    // O popover renderiza no body (Portal). Buscar por texto exclusivo do menu.
    const moveTopOption = await within(container.ownerDocument.body).findByText(
      /Mover para o topo/i,
    );
    expect(moveTopOption).toBeTruthy();
    expect(within(container.ownerDocument.body).getByText(/Mover para o fim/i)).toBeTruthy();
    expect(within(container.ownerDocument.body).getByText(/Buscar similares/i)).toBeTruthy();
  });

  it("clicar em 'Mover para o topo' no menu reordena os itens", async () => {
    const user = userEvent.setup();
    const { hookMod, container } = await setupWithItems();
    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());

    expect(result.current.items.map((i) => i.id)).toEqual(["a", "b", "c"]);

    // Abre menu do terceiro card (Carla, index 2).
    const triggers = container.querySelectorAll('[aria-label^="Ações para "]');
    await user.click(triggers[2] as HTMLElement);

    const moveTop = await within(container.ownerDocument.body).findByText(
      /Mover para o topo/i,
    );
    await user.click(moveTop);

    // Carla agora é o primeiro.
    expect(result.current.items[0]?.id).toBe("c");
  });

  it("preferência manual de fallback persiste em remount", async () => {
    const fallbackMod = await import("@/hooks/useDndFallbackDetection");
    const useHook = fallbackMod.useDndFallbackDetection;
    const probe1 = { enable: null as null | (() => void) };
    function Probe1() {
      const f = useHook();
      probe1.enable = () => f.enableFallback("manual");
      return null;
    }
    const utils1 = renderWithProviders(<Probe1 />);
    act(() => probe1.enable?.());
    utils1.unmount();

    vi.resetModules();
    const fallbackMod2 = await import("@/hooks/useDndFallbackDetection");
    const useHook2 = fallbackMod2.useDndFallbackDetection;
    const probe2 = { active: false, mode: "auto" as string };
    function Probe2() {
      const f = useHook2();
      probe2.active = f.fallbackActive;
      probe2.mode = f.mode;
      return null;
    }
    renderWithProviders(<Probe2 />);
    expect(probe2.active).toBe(true);
    expect(probe2.mode).toBe("forced-on");
  });
});
