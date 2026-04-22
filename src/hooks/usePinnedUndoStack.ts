import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { setPinnedStateDirect, subscribePinnedDiff } from "@/hooks/usePinnedSearches";

export type PinnedUndoEntry =
  | {
      kind: "reorder";
      snapshot: RecentItem[];
      timestamp: number;
      label: string;
      movedLabel?: string;
    }
  | {
      kind: "remove";
      snapshot: RecentItem[];
      removed: RecentItem;
      originalIndex: number;
      timestamp: number;
      label: string;
    }
  | {
      kind: "clear";
      snapshot: RecentItem[];
      timestamp: number;
      label: string;
    };

export const UNDO_STACK_CAPACITY = 5;
export const UNDO_TTL_MS = 30_000;

let stack: PinnedUndoEntry[] = [];
const subscribers = new Set<() => void>();
let snapshotCache: PinnedUndoEntry[] = [];
let snapshotDirty = true;

function notify() {
  snapshotDirty = true;
  subscribers.forEach((fn) => fn());
}

function pruneExpired(): boolean {
  const now = Date.now();
  const next = stack.filter((e) => now - e.timestamp < UNDO_TTL_MS);
  if (next.length === stack.length) return false;
  stack = next;
  return true;
}

function pushEntry(entry: PinnedUndoEntry) {
  stack = [...stack, entry].slice(-UNDO_STACK_CAPACITY);
  notify();
}

function getSnapshot(): PinnedUndoEntry[] {
  if (pruneExpired()) snapshotDirty = true;
  if (snapshotDirty) {
    snapshotCache = [...stack];
    snapshotDirty = false;
  }
  return snapshotCache;
}

function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

function sameItem(a: RecentItem, b: RecentItem) {
  return a.id === b.id && a.kind === b.kind;
}

function classifyDiff(prev: RecentItem[], next: RecentItem[]): PinnedUndoEntry | null {
  // Clear: tinha itens, agora vazio.
  if (prev.length > 0 && next.length === 0) {
    return {
      kind: "clear",
      snapshot: prev.map((it) => ({ ...it })),
      timestamp: Date.now(),
      label: `Limpeza de ${prev.length} ${prev.length === 1 ? "fixado" : "fixados"}`,
    };
  }
  // Single remove: next.length === prev.length - 1, todos os next existem em prev.
  if (next.length === prev.length - 1) {
    const removedIdx = prev.findIndex((p) => !next.some((n) => sameItem(p, n)));
    if (removedIdx !== -1) {
      const removed = prev[removedIdx];
      return {
        kind: "remove",
        snapshot: prev.map((it) => ({ ...it })),
        removed,
        originalIndex: removedIdx,
        timestamp: Date.now(),
        label: `Remoção de ${removed.label}`,
      };
    }
  }
  // Reorder: mesma quantidade e mesmo conjunto, ordem diferente.
  if (
    prev.length === next.length &&
    prev.length > 0 &&
    prev.every((p) => next.some((n) => sameItem(p, n)))
  ) {
    // Encontra o primeiro item que mudou de posição para nomear.
    let movedLabel: string | undefined;
    for (let i = 0; i < prev.length; i++) {
      if (!sameItem(prev[i], next[i])) {
        movedLabel = next[i].label;
        break;
      }
    }
    return {
      kind: "reorder",
      snapshot: prev.map((it) => ({ ...it })),
      timestamp: Date.now(),
      label: movedLabel ? `Reordenação de ${movedLabel}` : "Reordenação de fixados",
      movedLabel,
    };
  }
  // Pin/add ou outras mutações — não entram na pilha.
  return null;
}

// Subscribe global ao diff do singleton, uma única vez por módulo.
let captureSuspended = false;
if (typeof window !== "undefined") {
  subscribePinnedDiff((prev, next) => {
    if (captureSuspended) return;
    const entry = classifyDiff(prev, next);
    if (entry) pushEntry(entry);
  });
}

function clearStack() {
  if (stack.length === 0) return;
  stack = [];
  notify();
}

export function usePinnedUndoStack() {
  const entries = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // Tick a cada 1s para que TTL e contadores de "há Ns" atualizem na UI.
  useEffect(() => {
    const handle = setInterval(() => {
      if (pruneExpired()) notify();
      else if (stack.length > 0) notify(); // força re-render do contador de tempo
    }, 1000);
    return () => clearInterval(handle);
  }, []);

  const lastEntry = entries.length > 0 ? entries[entries.length - 1] : null;
  const canUndo = lastEntry !== null;

  const undo = useCallback(() => {
    if (stack.length === 0) return null;
    const last = stack[stack.length - 1];
    if (Date.now() - last.timestamp >= UNDO_TTL_MS) {
      // Expirada — descarta sem aplicar.
      stack = stack.slice(0, -1);
      notify();
      return null;
    }
    // Aplica snapshot anterior sem que ele mesmo entre na pilha.
    captureSuspended = true;
    try {
      setPinnedStateDirect(last.snapshot);
    } finally {
      captureSuspended = false;
    }
    stack = stack.slice(0, -1);
    notify();
    return last;
  }, []);

  const clear = useCallback(() => clearStack(), []);

  return { entries, lastEntry, canUndo, undo, clear };
}

/** Helper para anunciar undo via screen reader em PT-BR. */
export function describeUndo(entry: PinnedUndoEntry, total: number): string {
  if (entry.kind === "reorder") {
    return `Reordenação desfeita, ${total} ${total === 1 ? "item restaurado" : "itens restaurados"} à ordem anterior`;
  }
  if (entry.kind === "remove") {
    return `${entry.removed.label} restaurado na posição ${entry.originalIndex + 1}`;
  }
  return `${entry.snapshot.length} ${entry.snapshot.length === 1 ? "fixado restaurado" : "fixados restaurados"}`;
}

/** Helper para descrever a mutação no toast em PT-BR. */
export function describeMutation(entry: PinnedUndoEntry): string {
  if (entry.kind === "reorder") return "Reordenação aplicada";
  if (entry.kind === "remove") return `${entry.removed.label} removido`;
  return `${entry.snapshot.length} ${entry.snapshot.length === 1 ? "fixado removido" : "fixados removidos"}`;
}

/** Test helper — limpa o singleton entre testes. */
export function __resetPinnedUndoStackForTests() {
  stack = [];
  snapshotCache = [];
  snapshotDirty = true;
  captureSuspended = false;
  subscribers.forEach((fn) => fn());
}
