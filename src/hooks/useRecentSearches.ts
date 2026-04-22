import { useCallback, useEffect, useState } from "react";
import { buildStorageKey, unwrapEnvelope, wrapEnvelope } from "@/lib/storage-keys";

export type RecentKind = "profile" | "objective" | "feedback" | "training" | "command";

export interface RecentItem {
  id: string;
  kind: RecentKind;
  label: string;
  sublabel?: string;
  path: string;
  ts: number;
}

const STORAGE_KEY = buildStorageKey("recentSearches");
const MAX_ITEMS = 5;

function validateRecentArray(data: unknown): RecentItem[] | null {
  if (!Array.isArray(data)) return null;
  return data.filter(
    (it): it is RecentItem =>
      it &&
      typeof it.id === "string" &&
      typeof it.kind === "string" &&
      typeof it.label === "string" &&
      typeof it.path === "string" &&
      typeof it.ts === "number",
  );
}

function readStorage(): RecentItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const result = unwrapEnvelope("recentSearches", parsed, validateRecentArray);
    if (!result) return [];
    if (result.migrated) {
      writeStorage(result.data);
    }
    return result.data;
  } catch {
    return [];
  }
}

function writeStorage(items: RecentItem[]) {
  if (typeof window === "undefined") return;
  try {
    const envelope = wrapEnvelope("recentSearches", items);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug("[recents] persisted", items.length);
    }
  } catch {
    // ignore quota / privacy errors
  }
}

export function useRecentSearches() {
  const [items, setItems] = useState<RecentItem[]>(() => readStorage());

  // Sync across tabs
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((item: Omit<RecentItem, "ts">) => {
    setItems((prev) => {
      const filtered = prev.filter((p) => !(p.id === item.id && p.kind === item.kind));
      const next = [{ ...item, ts: Date.now() }, ...filtered].slice(0, MAX_ITEMS);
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

  return { items, add, clear };
}
