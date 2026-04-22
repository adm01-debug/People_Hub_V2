/**
 * Regressão: reorder() persiste a nova ordem em localStorage e, ao "recarregar"
 * a página (re-import do módulo), o singleton restaura exatamente essa ordem.
 *
 * Cobre o contrato de writeStorage:
 *  - escreve via envelope versionado (wrapEnvelope)
 *  - readStorage no boot do módulo desempacota e mantém a ordem do array
 */
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { buildStorageKey, unwrapEnvelope } from "@/lib/storage-keys";
import type { RecentItem } from "@/hooks/useRecentSearches";

const STORAGE_KEY = buildStorageKey("pinnedSearches");

function validate(data: unknown): RecentItem[] | null {
  if (!Array.isArray(data)) return null;
  return data.filter(
    (it): it is RecentItem =>
      it &&
      typeof it === "object" &&
      typeof (it as RecentItem).id === "string" &&
      typeof (it as RecentItem).kind === "string" &&
      typeof (it as RecentItem).label === "string" &&
      typeof (it as RecentItem).path === "string" &&
      typeof (it as RecentItem).ts === "number",
  );
}

function readPersistedOrder(): string[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  const result = unwrapEnvelope("pinnedSearches", parsed, validate);
  return (result?.data ?? []).map((i) => i.id);
}

beforeEach(() => {
  window.localStorage.removeItem(STORAGE_KEY);
  vi.resetModules();
});

afterEach(() => {
  window.localStorage.removeItem(STORAGE_KEY);
});

describe("usePinnedSearches — reorder persiste ordem e restaura no reload", () => {
  it("após reorder, localStorage reflete a nova ordem dentro do envelope", async () => {
    const hookMod = await import("@/hooks/usePinnedSearches");
    const { renderHook } = await import("@testing-library/react");

    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
        { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
        { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
      ]);
    });

    expect(readPersistedOrder()).toEqual(["a", "b", "c"]);

    const { result } = renderHook(() => hookMod.usePinnedSearches());
    act(() => {
      // Move "c" para a posição de "a" → ordem esperada: c, a, b.
      result.current.reorder("c", "profile", "a", "profile");
    });

    expect(result.current.items.map((i) => i.id)).toEqual(["c", "a", "b"]);
    expect(readPersistedOrder()).toEqual(["c", "a", "b"]);
  });

  it("ao recarregar (re-import do módulo), a ordem persistida é restaurada no singleton", async () => {
    // 1. Sessão inicial: define + reordena + verifica persistência.
    {
      const hookMod = await import("@/hooks/usePinnedSearches");
      const { renderHook } = await import("@testing-library/react");
      act(() => {
        hookMod.setPinnedStateDirect([
          { id: "a", kind: "profile", label: "Alice", path: "/p/a", ts: 3 },
          { id: "b", kind: "profile", label: "Bruno", path: "/p/b", ts: 2 },
          { id: "c", kind: "profile", label: "Carla", path: "/p/c", ts: 1 },
        ]);
      });
      const { result } = renderHook(() => hookMod.usePinnedSearches());
      act(() => {
        result.current.reorder("b", "profile", "c", "profile");
      });
      expect(result.current.items.map((i) => i.id)).toEqual(["a", "c", "b"]);
      expect(readPersistedOrder()).toEqual(["a", "c", "b"]);
    }

    // 2. "Reload": reset do cache de módulos força readStorage() a re-executar.
    vi.resetModules();

    // 3. Nova sessão: singleton deve renascer com a ordem persistida intacta.
    {
      const hookMod = await import("@/hooks/usePinnedSearches");
      const { renderHook } = await import("@testing-library/react");
      const { result } = renderHook(() => hookMod.usePinnedSearches());
      expect(result.current.items.map((i) => i.id)).toEqual(["a", "c", "b"]);
    }
  });

  it("múltiplos reorders consecutivos: cada escrita reflete a ordem mais recente", async () => {
    const hookMod = await import("@/hooks/usePinnedSearches");
    const { renderHook } = await import("@testing-library/react");

    act(() => {
      hookMod.setPinnedStateDirect([
        { id: "a", kind: "profile", label: "A", path: "/a", ts: 4 },
        { id: "b", kind: "profile", label: "B", path: "/b", ts: 3 },
        { id: "c", kind: "profile", label: "C", path: "/c", ts: 2 },
        { id: "d", kind: "profile", label: "D", path: "/d", ts: 1 },
      ]);
    });

    const { result } = renderHook(() => hookMod.usePinnedSearches());

    act(() => {
      result.current.reorder("d", "profile", "a", "profile");
    });
    expect(readPersistedOrder()).toEqual(["d", "a", "b", "c"]);

    act(() => {
      result.current.reorder("b", "profile", "d", "profile");
    });
    expect(readPersistedOrder()).toEqual(["b", "d", "a", "c"]);

    act(() => {
      result.current.reorder("c", "profile", "b", "profile");
    });
    expect(readPersistedOrder()).toEqual(["c", "b", "d", "a"]);
  });
});
