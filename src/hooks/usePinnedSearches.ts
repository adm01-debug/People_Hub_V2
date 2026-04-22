import { useCallback, useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { buildStorageKey, LEGACY_KEYS, unwrapEnvelope, wrapEnvelope } from "@/lib/storage-keys";
import {
  flushPush,
  schedulePush,
  startServerSync,
  type ServerSyncSource,
} from "@/hooks/pinned/serverSync";

const STORAGE_KEY = buildStorageKey("pinnedSearches");
/**
 * Hard storage cap (absolute maximum). The user-facing soft limit is configurable
 * per user via `usePinnedLimit` (5–50). UI consumers gate `pin()` against the soft
 * limit; this constant only protects storage from runaway growth.
 *
 * Kept exported as `MAX_PINNED_ITEMS` for backward compatibility with existing
 * tests/imports. New consumers should use `usePinnedLimit().limit` instead.
 */
export const MAX_PINNED_ITEMS = 50;
export const MAX_HISTORY_ENTRIES = 50;
export const HISTORY_TTL_MS = 5 * 60_000;

export type PinnedSyncStatus = "synced" | "syncing" | "local_only" | "error";
export type PinnedSyncSource =
  | "local"
  | "storage-event"
  | "visibility"
  | "poll"
  | ServerSyncSource
  | null;

interface SyncState {
  status: PinnedSyncStatus;
  lastSyncedAt: number | null;
  lastSyncSource: PinnedSyncSource;
  /** Monotonic counter — bumped on every notify so consumers can react to repeated events of the same source. */
  tick: number;
}

export interface RemovedEntry {
  item: RecentItem;
  removedAt: number;
  originalIndex: number;
  batchId: string;
}

function validatePinnedArray(data: unknown): RecentItem[] | null {
  if (!Array.isArray(data)) return null;
  const filtered = data.filter(
    (it): it is RecentItem =>
      it &&
      typeof it.id === "string" &&
      typeof it.kind === "string" &&
      typeof it.label === "string" &&
      typeof it.path === "string" &&
      typeof it.ts === "number",
  );
  if (import.meta.env.DEV && filtered.length !== data.length) {
    // eslint-disable-next-line no-console
    console.warn(
      `[pinned] discarded ${data.length - filtered.length} invalid entrie(s) of ${data.length}`,
    );
  }
  return filtered;
}

/**
 * Deferred flag: when storage is corrupted during module init, we cannot call
 * `setSyncState` yet (syncState is declared below). The flag is consumed once
 * the singleton finishes booting to surface the degraded state to the badge.
 */
let pendingCorruptionError = false;

type ParseOutcome =
  | { kind: "ok"; items: RecentItem[]; migrated: boolean }
  | { kind: "corrupt" } // unparseable JSON or schema fail → safe to remove
  | { kind: "future" }; // newer envelope version → preserve untouched

/**
 * Defensively parse a raw localStorage string into a validated pinned array.
 * Distinguishes "corrupt" (remove the key) from "future" (preserve so a newer
 * tab/build can still own the data).
 */
function parseRawPinned(raw: string, contextKey: string): ParseOutcome {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn(
        `[pinned] corrupt JSON in ${contextKey}: ${raw.slice(0, 80)}…`,
        err,
      );
    }
    return { kind: "corrupt" };
  }
  // Detect future-version envelope explicitly so we don't delete it.
  if (
    parsed &&
    typeof parsed === "object" &&
    !Array.isArray(parsed) &&
    "v" in parsed &&
    "data" in parsed
  ) {
    const env = parsed as { v?: unknown };
    if (typeof env.v === "number" && env.v > 1) {
      return { kind: "future" };
    }
  }
  const result = unwrapEnvelope("pinnedSearches", parsed, validatePinnedArray);
  if (!result) return { kind: "corrupt" };
  return { kind: "ok", items: result.data, migrated: result.migrated };
}

function migrateFromLegacyKeys(): RecentItem[] | null {
  if (typeof window === "undefined") return null;
  for (const legacyKey of LEGACY_KEYS.pinnedSearches) {
    let rawLegacy: string | null = null;
    try {
      rawLegacy = window.localStorage.getItem(legacyKey);
    } catch {
      continue;
    }
    if (!rawLegacy) continue;
    const outcome = parseRawPinned(rawLegacy, legacyKey);
    if (outcome.kind === "future") {
      // Don't touch — let the newer build keep ownership.
      continue;
    }
    if (outcome.kind === "corrupt") {
      try {
        window.localStorage.removeItem(legacyKey);
      } catch {
        // ignore
      }
      continue;
    }
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug("[pinned] migrated from legacy key", legacyKey, outcome.items.length);
    }
    writeStorage(outcome.items);
    try {
      window.localStorage.removeItem(legacyKey);
    } catch {
      // ignore
    }
    return outcome.items;
  }
  return null;
}

function readStorage(): RecentItem[] {
  if (typeof window === "undefined") return [];
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) {
    const migrated = migrateFromLegacyKeys();
    return migrated ?? [];
  }
  const outcome = parseRawPinned(raw, STORAGE_KEY);
  if (outcome.kind === "future") {
    // Forward-compat: another tab/build owns this payload — leave it alone and
    // surface an empty list locally without raising an error.
    return [];
  }
  if (outcome.kind === "corrupt") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    pendingCorruptionError = true;
    return [];
  }
  if (outcome.migrated) {
    writeStorage(outcome.items);
  }
  return outcome.items;
}

function writeStorage(items: RecentItem[]): boolean {
  if (typeof window === "undefined") return true;
  try {
    const envelope = wrapEnvelope("pinnedSearches", items);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug("[pinned] persisted", items.length);
    }
    return true;
  } catch (err) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn("[pinned] write failed", err);
    }
    return false;
  }
}

// Module-level singleton state shared across all hook instances in the same tab.
let pinnedState: RecentItem[] = readStorage();
const subscribers = new Set<() => void>();

let syncState: SyncState = {
  status: pendingCorruptionError ? "error" : "local_only",
  lastSyncedAt: null,
  lastSyncSource: pendingCorruptionError ? "local" : null,
  tick: 0,
};
pendingCorruptionError = false;
const syncSubscribers = new Set<() => void>();

// In-memory removal buffer (session-scoped, not persisted).
let removalHistory: RemovedEntry[] = [];
const historySubscribers = new Set<() => void>();
let lastHistorySnapshot: RemovedEntry[] = [];

function notify() {
  subscribers.forEach((fn) => fn());
}

function notifySync() {
  syncSubscribers.forEach((fn) => fn());
}

function notifyHistory() {
  historySubscribers.forEach((fn) => fn());
}

function setSyncState(patch: Partial<Omit<SyncState, "tick">>) {
  syncState = { ...syncState, ...patch, tick: syncState.tick + 1 };
  notifySync();
}

function purgeExpired(): boolean {
  const now = Date.now();
  const next = removalHistory.filter((e) => now - e.removedAt < HISTORY_TTL_MS);
  if (next.length === removalHistory.length) return false;
  removalHistory = next;
  return true;
}

function pushHistoryEntries(entries: RemovedEntry[]) {
  // FIFO: drop oldest if exceeding cap.
  removalHistory = [...removalHistory, ...entries].slice(-MAX_HISTORY_ENTRIES);
  // Invalidate snapshot cache so subscribers get a fresh array reference.
  lastHistorySnapshot = [];
  notifyHistory();
}

function generateBatchId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `batch-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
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

function refreshFromStorage(source: Exclude<PinnedSyncSource, "local" | null> = "poll") {
  const next = readStorage();
  // If readStorage encountered corrupt data it already cleared the key and
  // raised the deferred flag — surface it via the sync badge.
  if (pendingCorruptionError) {
    pendingCorruptionError = false;
    setSyncState({ status: "error", lastSyncSource: "local" });
  }
  if (itemsEqual(next, pinnedState)) return;
  pinnedState = next;
  notify();

  // Mark as syncing briefly to give visual feedback, then flip to synced with timestamp.
  setSyncState({ status: "syncing", lastSyncSource: source });
  setTimeout(() => {
    setSyncState({
      status: "synced",
      lastSyncedAt: Date.now(),
      lastSyncSource: source,
    });
  }, 400);
}

function setPinnedState(updater: (prev: RecentItem[]) => RecentItem[]) {
  const next = updater(pinnedState);
  if (next === pinnedState) return;
  pinnedState = next;
  const ok = writeStorage(pinnedState);
  notify();
  if (ok) {
    // Local mutations don't change the sync status (no real backend yet),
    // but we refresh lastSyncedAt so the badge tooltip is accurate.
    setSyncState({ lastSyncedAt: Date.now(), lastSyncSource: "local" });
    // Espelha no servidor (debounced) quando há sessão; no-op offline.
    schedulePush(pinnedState);
  } else {
    setSyncState({ status: "error", lastSyncSource: "local" });
  }
}

function retryWrite() {
  const ok = writeStorage(pinnedState);
  if (ok) {
    setSyncState({
      status: "local_only",
      lastSyncedAt: Date.now(),
      lastSyncSource: "local",
    });
  } else {
    setSyncState({ status: "error", lastSyncSource: "local" });
  }
  return ok;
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
    refreshFromStorage("poll");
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

// Periodic purge of expired history entries while at least one consumer is subscribed.
const HISTORY_PURGE_INTERVAL_MS = 60_000;
let historyPurgeHandle: ReturnType<typeof setInterval> | null = null;

function startHistoryPurge() {
  if (historyPurgeHandle !== null) return;
  if (typeof window === "undefined") return;
  historyPurgeHandle = setInterval(() => {
    if (purgeExpired()) {
      lastHistorySnapshot = [];
      notifyHistory();
    }
  }, HISTORY_PURGE_INTERVAL_MS);
}

function stopHistoryPurge() {
  if (historyPurgeHandle === null) return;
  clearInterval(historyPurgeHandle);
  historyPurgeHandle = null;
}

// Attach the cross-tab storage listener once at module load so it stays active
// even when no components are subscribed (e.g. user on a route without GlobalSearch).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    if (e.storageArea && e.storageArea !== window.localStorage) return;
    // Defensive peek: if the new value is non-null but unparseable, preserve
    // current state and only flip the badge to "error" — don't blow away
    // good local state because another tab wrote garbage.
    if (e.newValue !== null && e.newValue !== "") {
      const outcome = parseRawPinned(e.newValue, `${STORAGE_KEY} (storage-event)`);
      if (outcome.kind === "corrupt") {
        setSyncState({ status: "error", lastSyncSource: "storage-event" });
        return;
      }
      // "future" or "ok" → fall through to refreshFromStorage which re-reads
      // and will treat future as empty without removing the key.
    }
    refreshFromStorage("storage-event");
  });
  // When the tab returns to the foreground, refresh immediately so the user
  // doesn't have to wait for the next poll tick.
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshFromStorage("visibility");
      }
    });
  }

  // Inicializa sincronização server-side (idempotente). Aplica payload remoto
  // ao state singleton e propaga status/source para o badge.
  startServerSync({
    applyRemote: (items, source) => {
      if (itemsEqual(items, pinnedState)) return;
      pinnedState = items;
      writeStorage(pinnedState);
      notify();
      setSyncState({ lastSyncedAt: Date.now(), lastSyncSource: source });
    },
    snapshot: () => pinnedState,
    onStatus: (status, source) => {
      if (status === "syncing") {
        setSyncState({ status: "syncing", lastSyncSource: source });
      } else if (status === "synced") {
        setSyncState({ status: "synced", lastSyncedAt: Date.now(), lastSyncSource: source });
      } else if (status === "error") {
        setSyncState({ status: "error", lastSyncSource: source });
      } else if (status === "idle") {
        // Logout: limpa state visível.
        pinnedState = [];
        notify();
        setSyncState({ status: "local_only", lastSyncedAt: null, lastSyncSource: null });
      }
    },
    onPersistentFailure: () => {
      // 5 retries esgotados — comunica ao usuário sem perder dados locais.
      toast.error(
        "Não foi possível sincronizar seus favoritos com o servidor.",
        {
          description:
            "Tentaremos novamente quando você fizer outra ação ou reabrir a página.",
          duration: 8000,
        },
      );
    },
  });
}

function subscribe(fn: () => void) {
  // Defensive refresh on first subscription in case a storage event was missed
  // (e.g. browser extension interference) before any component mounted.
  if (subscribers.size === 0) {
    refreshFromStorage("poll");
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

function subscribeSync(fn: () => void) {
  syncSubscribers.add(fn);
  return () => {
    syncSubscribers.delete(fn);
  };
}

function subscribeHistory(fn: () => void) {
  if (historySubscribers.size === 0) {
    startHistoryPurge();
  }
  historySubscribers.add(fn);
  return () => {
    historySubscribers.delete(fn);
    if (historySubscribers.size === 0) {
      stopHistoryPurge();
    }
  };
}

const getSnapshot = () => pinnedState;
const getSyncSnapshot = () => syncState;
const getHistorySnapshot = () => {
  const changed = purgeExpired();
  if (changed || lastHistorySnapshot.length !== removalHistory.length) {
    lastHistorySnapshot = [...removalHistory];
  } else if (lastHistorySnapshot !== removalHistory) {
    // Reuse cached array reference when contents are identical to keep
    // useSyncExternalStore from triggering false re-renders.
    let identical = true;
    for (let i = 0; i < removalHistory.length; i++) {
      if (removalHistory[i] !== lastHistorySnapshot[i]) {
        identical = false;
        break;
      }
    }
    if (!identical) lastHistorySnapshot = [...removalHistory];
  }
  return lastHistorySnapshot;
};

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

  const unpin = useCallback((id: string, kind: RecentKind): string | undefined => {
    const idx = pinnedState.findIndex((p) => p.id === id && p.kind === kind);
    if (idx === -1) return undefined;
    const removed = pinnedState[idx];
    const batchId = generateBatchId();
    setPinnedState((prev) => prev.filter((p) => !(p.id === id && p.kind === kind)));
    pushHistoryEntries([
      { item: removed, removedAt: Date.now(), originalIndex: idx, batchId },
    ]);
    return batchId;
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

  const clear = useCallback((): { batchId: string; count: number } | undefined => {
    if (pinnedState.length === 0) return undefined;
    const batchId = generateBatchId();
    const now = Date.now();
    const entries: RemovedEntry[] = pinnedState.map((item, originalIndex) => ({
      item,
      removedAt: now,
      originalIndex,
      batchId,
    }));
    const count = pinnedState.length;
    setPinnedState(() => []);
    pushHistoryEntries(entries);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    // Flush imediato: clear é uma ação destrutiva, queremos confirmação rápida no servidor.
    flushPush();
    return { batchId, count };
  }, []);

  return { items, pin, unpin, isPinned, reorder, clear };
}

/**
 * Aplica um snapshot inteiro do estado fixado, ignorando mutações individuais.
 * **Uso restrito ao undo stack** — restaura uma cópia anterior sem disparar
 * múltiplos `pin/unpin/reorder`. Dispara `schedulePush` normalmente para sync.
 */
export function setPinnedStateDirect(snapshot: RecentItem[]) {
  // Clona para evitar aliasing externo do array singleton.
  setPinnedState(() => snapshot.slice(0, MAX_PINNED_ITEMS).map((it) => ({ ...it })));
}

/**
 * Subscribe diff: notifica com (prev, next) sempre que o estado mudar.
 * Usado pelo undo stack para classificar a mutação automaticamente.
 */
export function subscribePinnedDiff(fn: (prev: RecentItem[], next: RecentItem[]) => void) {
  let prev = pinnedState;
  const handler = () => {
    const next = pinnedState;
    if (prev === next) return;
    const before = prev;
    prev = next;
    fn(before, next);
  };
  subscribers.add(handler);
  return () => {
    subscribers.delete(handler);
  };
}

/**
 * Subscribe to sync status transitions for the pinned searches store.
 * Separated from `usePinnedSearches` so the badge/toast layer doesn't
 * re-render the list when only the sync metadata changes.
 */
export function usePinnedSearchesSyncStatus() {
  const state = useSyncExternalStore(subscribeSync, getSyncSnapshot, getSyncSnapshot);
  const retry = useCallback(() => retryWrite(), []);
  return {
    status: state.status,
    lastSyncedAt: state.lastSyncedAt,
    lastSyncSource: state.lastSyncSource,
    tick: state.tick,
    retry,
  };
}

/**
 * Subscribe to the in-memory removal history. Separated from `usePinnedSearches`
 * to avoid re-rendering the main list when only history entries change.
 */
export function useRemovalHistory() {
  const entries = useSyncExternalStore(subscribeHistory, getHistorySnapshot, getHistorySnapshot);

  const restoreOne = useCallback((id: string, kind: RecentKind): boolean => {
    const entry = removalHistory.find((e) => e.item.id === id && e.item.kind === kind);
    if (!entry) return false;
    if (Date.now() - entry.removedAt >= HISTORY_TTL_MS) return false;
    let inserted = false;
    setPinnedState((prev) => {
      if (prev.some((p) => p.id === id && p.kind === kind)) return prev;
      if (prev.length >= MAX_PINNED_ITEMS) return prev;
      const next = [...prev];
      const insertAt = Math.min(entry.originalIndex, next.length);
      next.splice(insertAt, 0, entry.item);
      inserted = true;
      return next;
    });
    removalHistory = removalHistory.filter((e) => !(e.item.id === id && e.item.kind === kind));
    lastHistorySnapshot = [];
    notifyHistory();
    return inserted;
  }, []);

  const restore = useCallback((batchId: string): number => {
    const batch = removalHistory.filter(
      (e) => e.batchId === batchId && Date.now() - e.removedAt < HISTORY_TTL_MS,
    );
    if (batch.length === 0) return 0;
    let restoredCount = 0;
    setPinnedState((prev) => {
      const next = [...prev];
      // Sort by originalIndex ascending so insertions land in the expected order.
      const sorted = [...batch].sort((a, b) => a.originalIndex - b.originalIndex);
      for (const entry of sorted) {
        if (next.some((p) => p.id === entry.item.id && p.kind === entry.item.kind)) continue;
        if (next.length >= MAX_PINNED_ITEMS) break;
        const insertAt = Math.min(entry.originalIndex, next.length);
        next.splice(insertAt, 0, entry.item);
        restoredCount++;
      }
      return next;
    });
    removalHistory = removalHistory.filter((e) => e.batchId !== batchId);
    lastHistorySnapshot = [];
    notifyHistory();
    return restoredCount;
  }, []);

  const clearHistory = useCallback(() => {
    if (removalHistory.length === 0) return;
    removalHistory = [];
    lastHistorySnapshot = [];
    notifyHistory();
  }, []);

  return { entries, restore, restoreOne, clearHistory };
}
