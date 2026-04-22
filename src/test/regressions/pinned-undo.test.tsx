import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  usePinnedUndoStack,
  describeUndo,
  describeMutation,
  __resetPinnedUndoStackForTests,
  UNDO_STACK_CAPACITY,
  UNDO_TTL_MS,
} from "@/hooks/usePinnedUndoStack";
import { usePinnedSearches } from "@/hooks/usePinnedSearches";

// Mock serverSync to a no-op so tests don't try to talk to Supabase.
vi.mock("@/hooks/pinned/serverSync", () => ({
  schedulePush: vi.fn(),
  flushPush: vi.fn(),
  startServerSync: vi.fn(),
}));

function clearPinnedStorage() {
  if (typeof window !== "undefined") {
    window.localStorage.clear();
  }
}

beforeEach(() => {
  clearPinnedStorage();
  __resetPinnedUndoStackForTests();
  // Garante singleton zerado: chama clear via hook.
  const { result } = renderHook(() => usePinnedSearches());
  act(() => {
    result.current.clear();
  });
  __resetPinnedUndoStackForTests();
});

const mkItem = (id: string, label = id) => ({
  id,
  kind: "profile" as const,
  label,
  path: `/p/${id}`,
});

describe("usePinnedUndoStack", () => {
  it("captura reordenação e desfaz restaurando ordem original", () => {
    const pinned = renderHook(() => usePinnedSearches());
    const undoHook = renderHook(() => usePinnedUndoStack());

    act(() => {
      pinned.result.current.pin(mkItem("a", "Ana"));
      pinned.result.current.pin(mkItem("b", "Bia"));
      pinned.result.current.pin(mkItem("c", "Caio"));
    });
    // Após 3 pins, ordem é [c, b, a] (pin insere no topo). Pin não entra no stack.
    __resetPinnedUndoStackForTests();

    const before = pinned.result.current.items.map((i) => i.id);
    act(() => {
      pinned.result.current.reorder("c", "profile", "a", "profile");
    });
    const after = pinned.result.current.items.map((i) => i.id);
    expect(after).not.toEqual(before);

    expect(undoHook.result.current.canUndo).toBe(true);
    expect(undoHook.result.current.lastEntry?.kind).toBe("reorder");

    act(() => {
      undoHook.result.current.undo();
    });
    expect(pinned.result.current.items.map((i) => i.id)).toEqual(before);
    expect(undoHook.result.current.canUndo).toBe(false);
  });

  it("captura remoção e desfaz restaurando item na mesma posição", () => {
    const pinned = renderHook(() => usePinnedSearches());
    const undoHook = renderHook(() => usePinnedUndoStack());

    act(() => {
      pinned.result.current.pin(mkItem("a", "Ana"));
      pinned.result.current.pin(mkItem("b", "Bia"));
      pinned.result.current.pin(mkItem("c", "Caio"));
    });
    __resetPinnedUndoStackForTests();

    const before = pinned.result.current.items.map((i) => i.id);
    // Remove o item do meio.
    const middleId = before[1];
    act(() => {
      pinned.result.current.unpin(middleId, "profile");
    });
    expect(pinned.result.current.items).toHaveLength(2);
    expect(undoHook.result.current.lastEntry?.kind).toBe("remove");

    act(() => {
      undoHook.result.current.undo();
    });
    expect(pinned.result.current.items.map((i) => i.id)).toEqual(before);
  });

  it("captura clear e desfaz restaurando todos os fixados", () => {
    const pinned = renderHook(() => usePinnedSearches());
    const undoHook = renderHook(() => usePinnedUndoStack());

    act(() => {
      pinned.result.current.pin(mkItem("a"));
      pinned.result.current.pin(mkItem("b"));
    });
    __resetPinnedUndoStackForTests();

    const before = pinned.result.current.items.map((i) => i.id);
    act(() => {
      pinned.result.current.clear();
    });
    expect(pinned.result.current.items).toHaveLength(0);
    expect(undoHook.result.current.lastEntry?.kind).toBe("clear");

    act(() => {
      undoHook.result.current.undo();
    });
    expect(pinned.result.current.items.map((i) => i.id)).toEqual(before);
  });

  it("respeita capacidade máxima da pilha", () => {
    const pinned = renderHook(() => usePinnedSearches());
    const undoHook = renderHook(() => usePinnedUndoStack());

    act(() => {
      // Cria estado base com vários itens para poder gerar várias mutações.
      for (let i = 0; i < UNDO_STACK_CAPACITY + 3; i++) {
        pinned.result.current.pin(mkItem(`item-${i}`));
      }
    });
    __resetPinnedUndoStackForTests();

    // Gera UNDO_STACK_CAPACITY + 2 remoções para exceder a capacidade.
    // Cada act() separado garante que o subscribe diff capture cada mutação isoladamente.
    for (let i = 0; i < UNDO_STACK_CAPACITY + 2; i++) {
      const items = pinned.result.current.items;
      if (items.length === 0) break;
      act(() => {
        pinned.result.current.unpin(items[0].id, "profile");
      });
    }
    expect(undoHook.result.current.entries.length).toBe(UNDO_STACK_CAPACITY);
  });

  it("expira entradas após TTL", () => {
    vi.useFakeTimers();
    try {
      const pinned = renderHook(() => usePinnedSearches());
      const undoHook = renderHook(() => usePinnedUndoStack());

      act(() => {
        pinned.result.current.pin(mkItem("a"));
        pinned.result.current.pin(mkItem("b"));
      });
      __resetPinnedUndoStackForTests();

      act(() => {
        pinned.result.current.unpin("a", "profile");
      });
      expect(undoHook.result.current.canUndo).toBe(true);

      // Avança o relógio além do TTL.
      act(() => {
        vi.advanceTimersByTime(UNDO_TTL_MS + 2000);
      });
      expect(undoHook.result.current.canUndo).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("describeUndo devolve mensagens PT-BR coerentes", () => {
    const reorder = {
      kind: "reorder" as const,
      snapshot: [mkItem("a"), mkItem("b")].map((it) => ({ ...it, ts: 0 })),
      timestamp: Date.now(),
      label: "Reordenação de Ana",
    };
    expect(describeUndo(reorder, 2)).toMatch(/Reordenação desfeita.*2/);

    const remove = {
      kind: "remove" as const,
      snapshot: [],
      removed: { ...mkItem("a", "Ana"), ts: 0 },
      originalIndex: 2,
      timestamp: Date.now(),
      label: "Remoção de Ana",
    };
    expect(describeUndo(remove, 0)).toMatch(/Ana restaurado na posição 3/);

    const clear = {
      kind: "clear" as const,
      snapshot: [
        { ...mkItem("a"), ts: 0 },
        { ...mkItem("b"), ts: 0 },
      ],
      timestamp: Date.now(),
      label: "Limpeza de 2 fixados",
    };
    expect(describeUndo(clear, 2)).toMatch(/2 fixados restaurados/);
  });

  it("describeMutation devolve mensagens PT-BR coerentes para toast", () => {
    const remove = {
      kind: "remove" as const,
      snapshot: [],
      removed: { ...mkItem("a", "Ana"), ts: 0 },
      originalIndex: 0,
      timestamp: Date.now(),
      label: "Remoção de Ana",
    };
    expect(describeMutation(remove)).toBe("Ana removido");
    expect(
      describeMutation({
        kind: "reorder",
        snapshot: [],
        timestamp: Date.now(),
        label: "Reordenação",
      }),
    ).toBe("Reordenação aplicada");
  });
});
