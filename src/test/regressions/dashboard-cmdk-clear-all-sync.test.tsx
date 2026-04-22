/**
 * Regressão E2E (jsdom): clicar duas vezes em "Limpar" na seção Fixados do
 * Cmd+K remove TODOS os fixados e o Dashboard (PinnedShortcuts) reflete o
 * estado vazio na MESMA aba, sem reload e sem evento de storage cross-tab.
 *
 * Contrato validado:
 *  1. O botão "Limpar" exige confirmação em duas etapas (1º clique → estado
 *     "Confirmar?"; 2º clique → executa onClearAll).
 *  2. onClearAll → clear() do singleton em usePinnedSearches notifica todos
 *     os assinantes (Dashboard + Cmd+K) no mesmo tick síncrono.
 *  3. Após a limpeza, ambos os consumidores mostram lista vazia.
 *  4. A confirmação é local: o estado "Confirmar?" reseta automaticamente.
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
  return {
    hookMod,
    PinnedShortcuts: dashMod.PinnedShortcuts,
    PinnedSection: cmdkMod.PinnedSection,
  };
}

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
  const region = within(container).getByTestId("cmdk-region");
  const groups = region.querySelectorAll<HTMLElement>(
    '[role="group"][aria-label^="Reordenar "]',
  );
  return Array.from(groups).map((el) =>
    (el.getAttribute("aria-label") ?? "").replace(/^Reordenar /, ""),
  );
}

function getClearButton(container: HTMLElement): HTMLButtonElement {
  const region = within(container).getByTestId("cmdk-region");
  // O botão está no heading do CommandGroup; alterna entre "Limpar" e "Confirmar?".
  // Usamos data-pinned-clear-button como âncora estável (independente do label).
  const btn = region.querySelector<HTMLButtonElement>(
    'button[data-pinned-clear-button="true"]',
  );
  if (!btn) throw new Error("Botão de limpar não encontrado na seção Fixados");
  return btn;
}

describe("Dashboard ↔ Cmd+K — limpar tudo via 'Limpar' duas vezes (E2E mesma aba)", () => {
  it("dois cliques em 'Limpar' removem todos os fixados e o Dashboard atualiza no mesmo tick", async () => {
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

    // Estado inicial: ambos os consumidores enxergam os 3 fixados.
    expect(getDashboardOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);
    expect(getCmdKOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);

    const user = userEvent.setup();
    const clearBtn = getClearButton(container);

    // 1º clique → confirmação local. Nenhum item removido ainda.
    expect(clearBtn.textContent).toMatch(/Limpar/);
    expect(clearBtn.getAttribute("aria-pressed")).toBe("false");

    await user.click(clearBtn);

    expect(getClearButton(container).textContent).toMatch(/Confirmar\?/);
    expect(getClearButton(container).getAttribute("aria-pressed")).toBe("true");
    // Lista intacta.
    expect(getDashboardOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);
    expect(getCmdKOrder(container)).toEqual(["Alice", "Bruno", "Carla"]);

    // 2º clique → confirma e executa clear().
    await user.click(getClearButton(container));

    // Sem reload, sem flush manual, sem storage event: a notificação do
    // singleton propaga síncrona para Dashboard e Cmd+K.
    expect(getCmdKOrder(container)).toEqual([]);
    expect(getDashboardOrder(container)).toEqual([]);
  });

  it("o estado interno do singleton é zerado e persiste como vazio em localStorage", async () => {
    const { hookMod, PinnedShortcuts, PinnedSection } = await loadModules();

    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 2 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 1 },
      ]);
    });

    const { container } = renderWithProviders(
      <DashboardPlusCmdK
        PinnedShortcuts={PinnedShortcuts}
        PinnedSection={PinnedSection}
        hookMod={hookMod}
      />,
    );

    const user = userEvent.setup();
    await user.click(getClearButton(container));
    await user.click(getClearButton(container));

    expect(getCmdKOrder(container)).toEqual([]);
    expect(getDashboardOrder(container)).toEqual([]);

    // Storage reflete a lista vazia: chave removida OU envelope com items=[].
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      const items = Array.isArray(parsed) ? parsed : parsed.items ?? parsed.data ?? [];
      expect(items).toEqual([]);
    }
  });

  it("clicar em 'Limpar' uma vez e aguardar não remove os itens (confirmação obrigatória)", async () => {
    vi.useFakeTimers();
    try {
      const { hookMod, PinnedShortcuts, PinnedSection } = await loadModules();

      act(() => {
        hookMod.setPinnedStateDirect([
          { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 1 },
        ]);
      });

      const { container } = renderWithProviders(
        <DashboardPlusCmdK
          PinnedShortcuts={PinnedShortcuts}
          PinnedSection={PinnedSection}
          hookMod={hookMod}
        />,
      );

      const { fireEvent } = await import("@testing-library/react");
      act(() => {
        fireEvent.click(getClearButton(container));
      });
      expect(getClearButton(container).textContent).toMatch(/Confirmar\?/);

      // Avança além da janela de 3s sem clicar de novo.
      act(() => {
        vi.advanceTimersByTime(3500);
      });

      // Item permanece; botão volta para "Limpar".
      expect(getCmdKOrder(container)).toEqual(["Alice"]);
      expect(getDashboardOrder(container)).toEqual(["Alice"]);
      expect(getClearButton(container).textContent).toMatch(/Limpar/);
      expect(getClearButton(container).getAttribute("aria-pressed")).toBe("false");
    } finally {
      vi.useRealTimers();
    }
  });
});
