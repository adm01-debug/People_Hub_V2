/**
 * Regressão: cards de "Meus favoritos" suportam reordenação por teclado a
 * partir do link focado, usando Alt+Setas / Alt+Home / Alt+End.
 * Também valida que a alça de arrastar é Tab-acessível e tem aria-label rico
 * com aria-keyshortcuts para a ativação do drag por teclado (dnd-kit).
 */
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { buildStorageKey } from "@/lib/storage-keys";

vi.mock("@/hooks/useAnnounce", () => ({ useAnnounce: () => vi.fn() }));

const STORAGE_KEY = buildStorageKey("pinnedSearches");

beforeEach(() => {
  window.localStorage.removeItem(STORAGE_KEY);
  vi.resetModules();
});
afterEach(() => {
  window.localStorage.removeItem(STORAGE_KEY);
});

async function setup() {
  const hookMod = await import("@/hooks/usePinnedSearches");
  const compMod = await import("@/components/dashboard/PinnedShortcuts");
  act(() => {
    hookMod.setPinnedStateDirect([
      { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 4 },
      { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 3 },
      { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 2 },
      { id: "d", kind: "profile", label: "Diana", path: "/p/d", ts: 1 },
    ]);
  });
  const utils = renderWithProviders(<compMod.PinnedShortcuts />);
  return { hookMod, ...utils };
}

function getOrder(container: HTMLElement): string[] {
  return within(container)
    .queryAllByRole("link")
    .map((el) => el.getAttribute("aria-label") ?? "")
    .filter((l) => l.startsWith("Abrir "))
    .map((l) => l.replace(/^Abrir /, ""));
}

describe("Dashboard PinnedShortcuts — reorder por teclado (Alt+Setas)", () => {
  it("Alt+Seta para baixo no link move o card uma posição abaixo", async () => {
    const user = userEvent.setup();
    const { container } = await setup();

    const link = within(container).getByRole("link", { name: "Abrir Alice" });
    link.focus();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");

    expect(getOrder(container)).toEqual(["Bruno", "Alice", "Carla", "Diana"]);
  });

  it("Alt+Seta para cima no link move o card uma posição acima", async () => {
    const user = userEvent.setup();
    const { container } = await setup();

    const link = within(container).getByRole("link", { name: "Abrir Carla" });
    link.focus();
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");

    expect(getOrder(container)).toEqual(["Alice", "Carla", "Bruno", "Diana"]);
  });

  it("Alt+Home move o card para o topo e Alt+End para o final", async () => {
    const user = userEvent.setup();
    const { container } = await setup();

    let link = within(container).getByRole("link", { name: "Abrir Diana" });
    link.focus();
    await user.keyboard("{Alt>}{Home}{/Alt}");
    expect(getOrder(container)).toEqual(["Diana", "Alice", "Bruno", "Carla"]);

    link = within(container).getByRole("link", { name: "Abrir Alice" });
    link.focus();
    await user.keyboard("{Alt>}{End}{/Alt}");
    expect(getOrder(container)).toEqual(["Diana", "Bruno", "Carla", "Alice"]);
  });

  it("Alt+Seta sem movimento possível (primeiro/último) não altera a ordem", async () => {
    const user = userEvent.setup();
    const { container } = await setup();

    const first = within(container).getByRole("link", { name: "Abrir Alice" });
    first.focus();
    await user.keyboard("{Alt>}{ArrowUp}{/Alt}");
    expect(getOrder(container)).toEqual(["Alice", "Bruno", "Carla", "Diana"]);

    const last = within(container).getByRole("link", { name: "Abrir Diana" });
    last.focus();
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(getOrder(container)).toEqual(["Alice", "Bruno", "Carla", "Diana"]);
  });

  it("Setas sem Alt não disparam reorder (preserva navegação padrão)", async () => {
    const user = userEvent.setup();
    const { container } = await setup();

    const link = within(container).getByRole("link", { name: "Abrir Alice" });
    link.focus();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{ArrowRight}");
    expect(getOrder(container)).toEqual(["Alice", "Bruno", "Carla", "Diana"]);
  });

  it("alça de reordenar é Tab-acessível e expõe aria-keyshortcuts para o drag por teclado", async () => {
    const { container } = await setup();

    const handle = within(container).getByRole("button", {
      name: /^Reordenar Alice/,
    });
    expect(handle.getAttribute("aria-keyshortcuts")).toContain("Space");
    expect(handle.getAttribute("aria-keyshortcuts")).toContain("ArrowUp");
    expect(handle.getAttribute("aria-keyshortcuts")).toContain("Escape");
    // Tab-reachable: não tem tabindex=-1 (dnd-kit aplica role=button + tabindex=0).
    expect(handle.getAttribute("tabindex")).not.toBe("-1");
  });

  it("link expõe aria-keyshortcuts com os atalhos Alt+Setas/Home/End", async () => {
    const { container } = await setup();
    const link = within(container).getByRole("link", { name: "Abrir Alice" });
    const ks = link.getAttribute("aria-keyshortcuts") ?? "";
    expect(ks).toContain("Alt+ArrowUp");
    expect(ks).toContain("Alt+ArrowDown");
    expect(ks).toContain("Alt+Home");
    expect(ks).toContain("Alt+End");
  });
});
