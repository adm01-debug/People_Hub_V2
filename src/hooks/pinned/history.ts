import {
  HISTORY_PURGE_INTERVAL_MS,
  HISTORY_TTL_MS,
  MAX_HISTORY_ENTRIES,
  type RemovedEntry,
} from "./constants";

// Buffer in-memory de remoções (session-scoped, não persistido).
let removalHistory: RemovedEntry[] = [];
const historySubscribers = new Set<() => void>();
let lastHistorySnapshot: RemovedEntry[] = [];

function notifyHistory() {
  historySubscribers.forEach((fn) => fn());
}

function purgeExpired(): boolean {
  const now = Date.now();
  const next = removalHistory.filter((e) => now - e.removedAt < HISTORY_TTL_MS);
  if (next.length === removalHistory.length) return false;
  removalHistory = next;
  return true;
}

export function pushHistoryEntries(entries: RemovedEntry[]) {
  // FIFO: descarta as mais antigas ao exceder o teto.
  removalHistory = [...removalHistory, ...entries].slice(-MAX_HISTORY_ENTRIES);
  lastHistorySnapshot = [];
  notifyHistory();
}

export function findHistoryEntry(id: string, kind: string): RemovedEntry | undefined {
  return removalHistory.find((e) => e.item.id === id && e.item.kind === kind);
}

export function findHistoryBatch(batchId: string): RemovedEntry[] {
  return removalHistory.filter(
    (e) => e.batchId === batchId && Date.now() - e.removedAt < HISTORY_TTL_MS,
  );
}

export function removeHistoryEntry(id: string, kind: string) {
  removalHistory = removalHistory.filter((e) => !(e.item.id === id && e.item.kind === kind));
  lastHistorySnapshot = [];
  notifyHistory();
}

export function removeHistoryBatch(batchId: string) {
  removalHistory = removalHistory.filter((e) => e.batchId !== batchId);
  lastHistorySnapshot = [];
  notifyHistory();
}

export function clearHistoryBuffer(): boolean {
  if (removalHistory.length === 0) return false;
  removalHistory = [];
  lastHistorySnapshot = [];
  notifyHistory();
  return true;
}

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

export function subscribeHistory(fn: () => void) {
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

export const getHistorySnapshot = (): RemovedEntry[] => {
  const changed = purgeExpired();
  if (changed || lastHistorySnapshot.length !== removalHistory.length) {
    lastHistorySnapshot = [...removalHistory];
  } else if (lastHistorySnapshot !== removalHistory) {
    // Reutiliza a referência quando o conteúdo é idêntico — evita re-renders
    // espúrios no useSyncExternalStore.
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
