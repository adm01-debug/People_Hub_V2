import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { buildStorageKey, unwrapEnvelope, wrapEnvelope } from "@/lib/storage-keys";

const STORAGE_KEY = buildStorageKey("pinnedSearches");
export const MAX_PINNED_ITEMS = 10;

function validatePinnedArray(data: unknown): RecentItem[] | null {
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
    const result = unwrapEnvelope("pinnedSearches", parsed, validatePinnedArray);
    if (!result) return [];
    if (result.migrated) {
      // Upgrade legacy payload to envelope format on first read.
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
    const envelope = wrapEnvelope("pinnedSearches", items);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug("[pinned] persisted", items.length);
    }
  } catch {
    // ignore quota / privacy errors
  }
}

// Module-level singleton state shared across all hook instances in the same tab.
let pinnedState: RecentItem[] = readStorage();
const subscribers = new Set<() => void>();

function notify() {
  subscribers.forEach((fn) => fn());
}

function itemsEqual(a: RecentItem[], b: RecentItem[]) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].kind !== b[i].kind || a[i].ts !== b[i].ts) {
      return false;
    }
  }
  return true;
}

function refreshFromStorage() {
  const next = readStorage();
  if (itemsEqual(next, pinnedState)) return;
  pinnedState = next;
  notify();
}

function setPinnedState(updater: (prev: RecentItem[]) => RecentItem[]) {
  const next = updater(pinnedState);
  if (next === pinnedState) return;
  pinnedState = next;
  writeStorage(pinnedState);
  notify();
}

// Polling fallback: storage events can be swallowed by extensions, private mode,
// or service worker scopes. A 2s tick acts as a safety net while at least one
// component is subscribed; idle tabs pay zero cost (interval cleared on last unsub).
const POLL_INTERVAL_MS = 2000;
let pollHandle: ReturnType<typeof setInterval> | null = null;

function startPolling() {
  if (pollHandle !== null) return;
  if (typeof window === "undefined") return;
  pollHandle = setInterval(() => {
    // Skip work while the tab is hidden — visibilitychange will refresh on return.
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    refreshFromStorage();
  }, POLL_INTERVAL_MS);
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug("[pinned] polling started");
  }
}

function stopPolling() {
  if (pollHandle === null) return;
  clearInterval(pollHandle);
  pollHandle = null;
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug("[pinned] polling stopped");
  }
}

// Attach the cross-tab storage listener once at module load so it stays active
// even when no components are subscribed (e.g. user on a route without GlobalSearch).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    if (e.storageArea && e.storageArea !== window.localStorage) return;
    refreshFromStorage();
  });
  // When the tab returns to the foreground, refresh immediately so the user
  // doesn't have to wait for the next poll tick.
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshFromStorage();
      }
    });
  }
}

function subscribe(fn: () => void) {
  // Defensive refresh on first subscription in case a storage event was missed
  // (e.g. browser extension interference) before any component mounted.
  if (subscribers.size === 0) {
    refreshFromStorage();
    startPolling();
  }
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
    if (subscribers.size === 0) {
      stopPolling();
    }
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
