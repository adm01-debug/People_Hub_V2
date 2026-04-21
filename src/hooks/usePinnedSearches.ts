import { useCallback, useEffect, useState } from "react";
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

export function usePinnedSearches() {
  const [items, setItems] = useState<RecentItem[]>(() => readStorage());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const pin = useCallback((item: Omit<RecentItem, "ts">) => {
    setItems((prev) => {
      if (prev.some((p) => p.id === item.id && p.kind === item.kind)) return prev;
      const next = [{ ...item, ts: Date.now() }, ...prev].slice(0, MAX_PINNED_ITEMS);
      writeStorage(next);
      return next;
    });
  }, []);

  const unpin = useCallback((id: string, kind: RecentKind) => {
    setItems((prev) => {
      const next = prev.filter((p) => !(p.id === id && p.kind === kind));
      writeStorage(next);
      return next;
    });
  }, []);

  const isPinned = useCallback(
    (id: string, kind: RecentKind) => items.some((p) => p.id === id && p.kind === kind),
    [items],
  );

  const reorder = useCallback((fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => {
    setItems((prev) => {
      const fromIdx = prev.findIndex((p) => p.id === fromId && p.kind === fromKind);
      const toIdx = prev.findIndex((p) => p.id === toId && p.kind === toKind);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      writeStorage(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setItems([]);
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
