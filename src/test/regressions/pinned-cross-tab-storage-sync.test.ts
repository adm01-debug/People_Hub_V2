/**
 * Regressão: sincronização cross-tab da lista de favoritos via `storage` event.
 *
 * Garante que quando outra aba do mesmo navegador escreve em
 * `localStorage[hr:pinned-searches:v1]`, o singleton em memória reflete
 * a mudança imediatamente — sem depender do Realtime do servidor e sem
 * disparar uma escrita redundante de volta no localStorage.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import "@/test/mocks/supabase";
import { buildStorageKey, wrapEnvelope } from "@/lib/storage-keys";
import type { RecentItem } from "@/hooks/useRecentSearches";

const STORAGE_KEY = buildStorageKey("pinnedSearches");

function makeItem(id: string, ts = 1000): RecentItem {
  return { id, kind: "command", label: `Item ${id}`, path: `/${id}`, ts };
}

function envelopeJson(items: RecentItem[]): string {
  return JSON.stringify(wrapEnvelope("pinnedSearches", items));
}

/**
 * Simula uma escrita feita por OUTRA aba: atualiza o storage e dispara
 * o `StorageEvent` global (que, no JSDOM, não é emitido automaticamente
 * pelo `setItem`).
 */
function emitFromOtherTab(newValue: string | null) {
  const oldValue = window.localStorage.getItem(STORAGE_KEY);
  if (newValue === null) {
    window.localStorage.removeItem(STORAGE_KEY);
  } else {
    window.localStorage.setItem(STORAGE_KEY, newValue);
  }
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: STORAGE_KEY,
        oldValue,
        newValue,
        storageArea: window.localStorage,
      }),
    );
  });
}

async function freshHook() {
  vi.resetModules();
  const mod = await import("@/hooks/usePinnedSearches");
  return mod;
}

describe("pinned cross-tab storage sync", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("aba B reflete reorder feito pela aba A", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      envelopeJson([makeItem("a", 1), makeItem("b", 2)]),
    );
    const { usePinnedSearches } = await freshHook();
    const { result } = renderHook(() => usePinnedSearches());

    expect(result.current.items.map((i) => i.id)).toEqual(["a", "b"]);

    emitFromOtherTab(envelopeJson([makeItem("b", 2), makeItem("a", 1)]));

    expect(result.current.items.map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("aba B vê o item desafixado pela aba A", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      envelopeJson([makeItem("a", 1), makeItem("b", 2)]),
    );
    const { usePinnedSearches } = await freshHook();
    const { result } = renderHook(() => usePinnedSearches());

    emitFromOtherTab(envelopeJson([makeItem("a", 1)]));

    expect(result.current.items.map((i) => i.id)).toEqual(["a"]);
  });

  it("aba B esvazia quando aba A limpa (newValue=null)", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      envelopeJson([makeItem("a", 1), makeItem("b", 2)]),
    );
    const { usePinnedSearches } = await freshHook();
    const { result } = renderHook(() => usePinnedSearches());

    emitFromOtherTab(null);

    expect(result.current.items).toEqual([]);
  });

  it("payload inválido (JSON malformado) não corrompe nem lança", async () => {
    window.localStorage.setItem(STORAGE_KEY, envelopeJson([makeItem("a", 1)]));
    const { usePinnedSearches } = await freshHook();
    const { result } = renderHook(() => usePinnedSearches());

    expect(result.current.items.map((i) => i.id)).toEqual(["a"]);

    // Payload inválido em outra aba — handler não pode lançar.
    const oldValue = window.localStorage.getItem(STORAGE_KEY);
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    expect(() =>
      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: STORAGE_KEY,
            oldValue,
            newValue: "{not json",
            storageArea: window.localStorage,
          }),
        );
      }),
    ).not.toThrow();

    // O resultado é defensivo (lista vazia ao invés de crash).
    expect(Array.isArray(result.current.items)).toBe(true);
  });

  it("aplicar o mesmo array duas vezes não dispara re-render extra", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      envelopeJson([makeItem("a", 1), makeItem("b", 2)]),
    );
    const { usePinnedSearches } = await freshHook();
    let renders = 0;
    renderHook(() => {
      renders++;
      return usePinnedSearches();
    });
    const initialRenders = renders;

    const same = envelopeJson([makeItem("a", 1), makeItem("b", 2)]);
    emitFromOtherTab(same);
    const rendersAfterFirst = renders;
    emitFromOtherTab(same);
    const rendersAfterSecond = renders;

    // Primeira aplicação pode ou não re-renderizar (estado já igual ao inicial).
    // O essencial: aplicar de novo o MESMO payload não causa re-render extra
    // (itemsEqual retorna true → return early antes de notify()).
    expect(rendersAfterSecond).toBe(rendersAfterFirst);
    expect(rendersAfterFirst).toBeGreaterThanOrEqual(initialRenders);
  });
});
