import { toast } from "sonner";
import type { RecentItem } from "@/hooks/useRecentSearches";
import { logger } from "@/lib/logger";
import { flushPush, schedulePush, startServerSync } from "@/hooks/pinned/serverSync";
import { POLL_INTERVAL_MS, STORAGE_KEY, type PinnedSyncSource, type SyncState } from "./constants";
import {
  consumeCorruptionFlag,
  itemsEqual,
  parseRawPinned,
  readStorage,
  writeStorage,
} from "./storage";

// -----------------------------------------------------------------------------
// Singleton de estado — compartilhado por todas as instâncias do hook na aba.
// -----------------------------------------------------------------------------

let pinnedState: RecentItem[] = readStorage();
const subscribers = new Set<() => void>();

const bootCorrupt = consumeCorruptionFlag();
let syncState: SyncState = {
  status: bootCorrupt ? "error" : "local_only",
  lastSyncedAt: null,
  lastSyncSource: bootCorrupt ? "local" : null,
  tick: 0,
};
const syncSubscribers = new Set<() => void>();

function notify() {
  subscribers.forEach((fn) => fn());
}

function notifySync() {
  syncSubscribers.forEach((fn) => fn());
}

function setSyncState(patch: Partial<Omit<SyncState, "tick">>) {
  syncState = { ...syncState, ...patch, tick: syncState.tick + 1 };
  notifySync();
}

export function refreshFromStorage(
  source: Exclude<PinnedSyncSource, "local" | null> = "poll",
) {
  const next = readStorage();
  if (consumeCorruptionFlag()) {
    setSyncState({ status: "error", lastSyncSource: "local" });
  }
  if (itemsEqual(next, pinnedState)) return;
  pinnedState = next;
  notify();

  setSyncState({ status: "syncing", lastSyncSource: source });
  setTimeout(() => {
    setSyncState({
      status: "synced",
      lastSyncedAt: Date.now(),
      lastSyncSource: source,
    });
  }, 400);
}

export function setPinnedState(updater: (prev: RecentItem[]) => RecentItem[]) {
  const next = updater(pinnedState);
  if (next === pinnedState) return;
  pinnedState = next;
  const ok = writeStorage(pinnedState);
  notify();
  if (ok) {
    setSyncState({ lastSyncedAt: Date.now(), lastSyncSource: "local" });
    schedulePush(pinnedState);
  } else {
    setSyncState({ status: "error", lastSyncSource: "local" });
  }
}

export function retryWrite() {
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

// -----------------------------------------------------------------------------
// Polling defensivo — cobre casos onde storage events são engolidos por
// extensões, modo privado ou escopos de service worker.
// -----------------------------------------------------------------------------

let pollHandle: ReturnType<typeof setInterval> | null = null;

function startPolling() {
  if (pollHandle !== null) return;
  if (typeof window === "undefined") return;
  pollHandle = setInterval(() => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    refreshFromStorage("poll");
  }, POLL_INTERVAL_MS);
  logger.debug("[pinned] polling started");
}

function stopPolling() {
  if (pollHandle === null) return;
  clearInterval(pollHandle);
  pollHandle = null;
  logger.debug("[pinned] polling stopped");
}

// -----------------------------------------------------------------------------
// Listeners globais — instalados uma única vez no load do módulo.
// -----------------------------------------------------------------------------

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    if (e.storageArea && e.storageArea !== window.localStorage) return;
    // Peek defensivo: se o valor novo é inválido, preservamos o estado local e
    // apenas piscamos o badge de erro — não descartamos dados bons.
    if (e.newValue !== null && e.newValue !== "") {
      const outcome = parseRawPinned(e.newValue, `${STORAGE_KEY} (storage-event)`);
      if (outcome.kind === "corrupt") {
        setSyncState({ status: "error", lastSyncSource: "storage-event" });
        return;
      }
    }
    refreshFromStorage("storage-event");
  });

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshFromStorage("visibility");
      }
    });
  }

  // Inicializa sync server-side (idempotente).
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
        // Logout: limpa estado visível.
        pinnedState = [];
        notify();
        setSyncState({ status: "local_only", lastSyncedAt: null, lastSyncSource: null });
      }
    },
    onPersistentFailure: () => {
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

// -----------------------------------------------------------------------------
// Subscriptions públicas para useSyncExternalStore.
// -----------------------------------------------------------------------------

export function subscribe(fn: () => void) {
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

export function subscribeSync(fn: () => void) {
  syncSubscribers.add(fn);
  return () => {
    syncSubscribers.delete(fn);
  };
}

export const getSnapshot = () => pinnedState;
export const getSyncSnapshot = () => syncState;

/** Acesso interno ao array singleton — não mutar diretamente. */
export function getPinnedStateRef(): RecentItem[] {
  return pinnedState;
}

/** Flush imediato do sync server-side (usado por operações destrutivas). */
export { flushPush };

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
