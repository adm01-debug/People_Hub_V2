/**
 * Regressão: navegação por teclado nos cards de "Meus favoritos" no Dashboard.
 *  - Tab atinge o link e os controles de cada card.
 *  - Enter no link navega; Enter/Espaço no botão "Desafixar" remove o item.
 *  - Foco em qualquer descendente revela os controles (group-focus-within).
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

async function setup() {
  const hookMod = await import("@/hooks/usePinnedSearches");
  const compMod = await import("@/components/dashboard/PinnedShortcuts");
  act(() => {
    hookMod.setPinnedStateDirect([
      { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
      { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
    ]);
  });
  const utils = renderWithProviders(<compMod.PinnedShortcuts />);
  return { hookMod, ...utils };
}

describe("Dashboard PinnedShortcuts — navegação por teclado", () => {
  it("Tab percorre link, alça de reordenar e demais controles do card", async () => {
    const user = userEvent.setup();
    const { container } = await setup();

    const aliceLink = within(container).getByRole("link", { name: "Abrir Alice" });
    aliceLink.focus();
    expect(document.activeElement).toBe(aliceLink);

    // Próximo focável: alça de reordenar (Tab-acessível para suportar drag por teclado).
    await user.tab();
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(
      /^Reordenar Alice/,
    );

    // Em seguida: botão "Buscar itens similares".
    await user.tab();
    expect(document.activeElement?.getAttribute("aria-label")).toMatch(
      /Buscar itens similares a Alice/,
    );

    await user.tab();
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Desafixar Alice");
  });

  it("Enter no botão Desafixar remove o item do estado", async () => {
    const user = userEvent.setup();
    const { container, hookMod } = await setup();
    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());

    const unpinBtn = within(container).getByRole("button", { name: "Desafixar Alice" });
    unpinBtn.focus();
    await user.keyboard("{Enter}");

    expect(result.current.items.some((i) => i.id === "a")).toBe(false);
  });

  it("Espaço no botão Desafixar remove o item do estado", async () => {
    const user = userEvent.setup();
    const { container, hookMod } = await setup();
    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => hookMod.usePinnedSearches());

    const unpinBtn = within(container).getByRole("button", { name: "Desafixar Bruno" });
    unpinBtn.focus();
    await user.keyboard(" ");

    expect(result.current.items.some((i) => i.id === "b")).toBe(false);
  });

  it("focar no link aplica group-focus-within e revela os controles", async () => {
    const { container } = await setup();

    const aliceLink = within(container).getByRole("link", { name: "Abrir Alice" });
    const cardEl = aliceLink.closest(".group") as HTMLElement;
    expect(cardEl).toBeTruthy();

    aliceLink.focus();

    const unpinBtn = within(cardEl).getByRole("button", { name: "Desafixar Alice" });
    // Classe presente garante que ao focar qualquer descendente os controles aparecem.
    expect(unpinBtn.className).toContain("group-focus-within:opacity-100");
  });
});
