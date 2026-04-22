/**
 * Regressão: ao reordenar um favorito no Dashboard (PinnedShortcuts), a
 * lista renderizada pelo Cmd+K (PinnedSection) deve refletir a nova ordem
 * IMEDIATAMENTE na mesma aba — sem reload, sem storage event, sem polling.
 *
 * Isso valida o contrato do singleton em `usePinnedSearches`: ambos os
 * consumidores assinam o mesmo `useSyncExternalStore`, então uma mutação
 * via `reorder()` notifica os dois no mesmo tick.
 */
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { buildStorageKey } from "@/lib/storage-keys";
import type { PinnableItem } from "@/components/layout/global-search/types";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { Command } from "@/components/ui/command";

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => vi.fn(),
  useAnnounceError: () => vi.fn(),
  useAnnounceSuccess: () => vi.fn(),
}));

// usePinnedLimit depende de useAuth/Supabase; o teste é sobre ordem do
// singleton, não sobre limites — mock estático mantém o foco e evita providers.
vi.mock("@/hooks/usePinnedLimit", () => ({
  usePinnedLimit: () => ({ limit: 10, setLimit: vi.fn(), loading: false }),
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

async function loadModules() {
  const hookMod = await import("@/hooks/usePinnedSearches");
  const dashMod = await import("@/components/dashboard/PinnedShortcuts");
  const cmdkMod = await import("@/components/layout/global-search/PinnedSection");
  return { hookMod, PinnedShortcuts: dashMod.PinnedShortcuts, PinnedSection: cmdkMod.PinnedSection };
}

/**
 * Wrapper que monta os dois consumidores juntos, espelhando a realidade:
 * um Dashboard renderizado com o Cmd+K aberto na mesma aba.
 */
function DashboardPlusCmdK({
  PinnedShortcuts,
  PinnedSection,
  hookMod,
}: {
  PinnedShortcuts: React.ComponentType;
  PinnedSection: React.ComponentType<{
    items: RecentItem[];
    onSelect: (item: PinnableItem) => void;
    onTogglePin: (item: PinnableItem) => void;
    onReorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
    onClearAll: () => void;
  }>;
  hookMod: typeof import("@/hooks/usePinnedSearches");
}) {
  const { items, reorder, unpin, clear } = hookMod.usePinnedSearches();
  return (
    <div>
      <section data-testid="dashboard-region">
        <PinnedShortcuts />
      </section>
      <section data-testid="cmdk-region">
        <Command>
          <PinnedSection
            items={items}
            onSelect={() => undefined}
            onTogglePin={(it) => unpin(it.id, it.kind as RecentKind)}
            onReorder={reorder}
            onClearAll={() => clear()}
          />
        </Command>
      </section>
    </div>
  );
}

function getDashboardOrder(container: HTMLElement): string[] {
  const region = within(container).getByTestId("dashboard-region");
  return within(region)
    .queryAllByRole("link")
    .map((el) => el.getAttribute("aria-label") ?? "")
    .filter((l) => l.startsWith("Abrir "))
    .map((l) => l.replace(/^Abrir /, ""));
}

function getCmdKOrder(container: HTMLElement): string[] {
  // PinnedSection renderiza cada item via SortablePinnedRow; cada linha
  // expõe `aria-label="Abrir <label>"` no elemento clicável principal.
  const region = within(container).getByTestId("cmdk-region");
  // Usamos o aria-label do botão "Reordenar <label>" (group) como âncora
  // estável de ordem, presente em ambas as variantes (DnD ativo/fallback).
  const groups = region.querySelectorAll<HTMLElement>('[role="group"][aria-label^="Reordenar "]');
  return Array.from(groups).map((el) =>
    (el.getAttribute("aria-label") ?? "").replace(/^Reordenar /, ""),
  );
}

describe("Dashboard ↔ Cmd+K — sincronização imediata da ordem na mesma aba", () => {
  it("clicar em 'Mover para baixo' no Dashboard reordena a lista do Cmd+K no mesmo tick", async () => {
    const { hookMod, PinnedShortcuts, PinnedSection } = await loadModules();

    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
        { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(
      <DashboardPlusCmdK
        PinnedShortcuts={PinnedShortcuts}
        PinnedSection={PinnedSection}
        hookMod={hookMod}
      />,
    );

    expect(getDashboardOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);
    expect(getCmdKOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);

    // Move "Alice" para baixo via o controle do Dashboard.
    const dashRegion = within(container).getByTestId("dashboard-region");
    const moveDown = within(dashRegion).getAllByRole("button", {
      name: /^Mover Alice para baixo/i,
    })[0];
    const user = userEvent.setup();
    await user.click(moveDown);

    // Sem await/setTimeout: a notificação do singleton é síncrona.
    expect(getDashboardOrder(container)).toEqual(["Bruno", "Alice", "Carla"]);
    expect(getCmdKOrder(container)).toEqual(["Bruno", "Alice", "Carla"]);
  });

  it("dois cliques de 'Mover para cima' no Dashboard sobem item até o topo no Cmd+K", async () => {
    const { hookMod, PinnedShortcuts, PinnedSection } = await loadModules();

    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
        { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(
      <DashboardPlusCmdK
        PinnedShortcuts={PinnedShortcuts}
        PinnedSection={PinnedSection}
        hookMod={hookMod}
      />,
    );

    expect(getCmdKOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);

    const dashRegion = within(container).getByTestId("dashboard-region");
    const user = userEvent.setup();

    // Carla (idx 2) → cima → idx 1: ordem A, C, B.
    const moveCarlaUp = within(dashRegion).getAllByRole("button", {
      name: /^Mover Carla para cima/i,
    })[0];
    await user.click(moveCarlaUp);
    expect(getCmdKOrder(container)).toEqual(["Alice", "Carla", "Bruno"]);

    // Carla (idx 1) → cima → idx 0: ordem C, A, B.
    const moveCarlaUp2 = within(dashRegion).getAllByRole("button", {
      name: /^Mover Carla para cima/i,
    })[0];
    await user.click(moveCarlaUp2);
    expect(getCmdKOrder(container)).toEqual(["Carla", "Alice", "Bruno"]);
    expect(getDashboardOrder(container)).toEqual(["Carla", "Alice", "Bruno"]);
  });

  it("reorder programático via API do hook propaga para Dashboard e Cmd+K simultaneamente", async () => {
    const { hookMod, PinnedShortcuts, PinnedSection } = await loadModules();

    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
        { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(
      <DashboardPlusCmdK
        PinnedShortcuts={PinnedShortcuts}
        PinnedSection={PinnedSection}
        hookMod={hookMod}
      />,
    );

    expect(getDashboardOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);
    expect(getCmdKOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);

    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());

    // Move "Carla" para a posição de "Alice" → C, A, B.
    act(() => {
      result.current.reorder("c", "profile", "a", "profile");
    });

    expect(getDashboardOrder(container)).toEqual(["Carla", "Alice", "Bruno"]);
    expect(getCmdKOrder(container)).toEqual(["Carla", "Alice", "Bruno"]);
  });
});
