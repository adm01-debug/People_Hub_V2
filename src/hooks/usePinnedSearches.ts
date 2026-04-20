import { useCallback, useEffect, useState } from "react";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";

const STORAGE_KEY = "hr:pinned-searches:v1";
const MAX_ITEMS = 10;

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
      const next = [{ ...item, ts: Date.now() }, ...prev].slice(0, MAX_ITEMS);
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

  return { items, pin, unpin, isPinned, clear };
}
