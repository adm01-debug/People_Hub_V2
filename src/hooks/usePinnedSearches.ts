import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";

const STORAGE_KEY = "hr:pinned-searches:v1";
export const MAX_PINNED_ITEMS = 10;

function readStorage(): RecentItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (it): it is RecentItem =>
        it &&
        typeof it.id === "string" &&
        typeof it.kind === "string" &&
        typeof it.label === "string" &&
        typeof it.path === "string" &&
        typeof it.ts === "number",
    );
  } catch {
    return [];
  }
}

function writeStorage(items: RecentItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

// Module-level singleton state shared across all hook instances in the same tab.
let pinnedState: RecentItem[] = readStorage();
const subscribers = new Set<() => void>();
let storageListenerAttached = false;

function notify() {
  subscribers.forEach((fn) => fn());
}

function setPinnedState(updater: (prev: RecentItem[]) => RecentItem[]) {
  const next = updater(pinnedState);
  if (next === pinnedState) return;
  pinnedState = next;
  writeStorage(pinnedState);
  notify();
}

function subscribe(fn: () => void) {
  subscribers.add(fn);
  if (!storageListenerAttached && typeof window !== "undefined") {
    storageListenerAttached = true;
    window.addEventListener("storage", (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      pinnedState = readStorage();
      notify();
    });
  }
  return () => {
    subscribers.delete(fn);
  };
}

const getSnapshot = () => pinnedState;

export function usePinnedSearches() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // Keep effect-free; useSyncExternalStore handles subscriptions.
  useEffect(() => undefined, []);

  const pin = useCallback((item: Omit<RecentItem, "ts">) => {
    setPinnedState((prev) => {
      if (prev.some((p) => p.id === item.id && p.kind === item.kind)) return prev;
      return [{ ...item, ts: Date.now() }, ...prev].slice(0, MAX_PINNED_ITEMS);
    });
  }, []);

  const unpin = useCallback((id: string, kind: RecentKind) => {
    setPinnedState((prev) => prev.filter((p) => !(p.id === id && p.kind === kind)));
  }, []);

  const isPinned = useCallback(
    (id: string, kind: RecentKind) => items.some((p) => p.id === id && p.kind === kind),
    [items],
  );

  const reorder = useCallback(
    (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => {
      setPinnedState((prev) => {
        const fromIdx = prev.findIndex((p) => p.id === fromId && p.kind === fromKind);
        const toIdx = prev.findIndex((p) => p.id === toId && p.kind === toKind);
        if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return next;
      });
    },
    [],
  );

  const clear = useCallback(() => {
    setPinnedState(() => []);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }, []);

  return { items, pin, unpin, isPinned, reorder, clear };
}
