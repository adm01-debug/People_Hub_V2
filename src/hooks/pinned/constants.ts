import type { RecentItem } from "@/hooks/useRecentSearches";
import { buildStorageKey } from "@/lib/storage-keys";
import type { ServerSyncSource } from "@/hooks/pinned/serverSync";

/** Chave canônica em localStorage (com namespacing versionado). */
export const STORAGE_KEY = buildStorageKey("pinnedSearches");

/**
 * Hard storage cap (absolute maximum). O soft-limit voltado ao usuário é
 * configurável via `usePinnedLimit` (5–50). Esta constante protege apenas o
 * storage de crescimento descontrolado.
 */
export const MAX_PINNED_ITEMS = 50;
export const MAX_HISTORY_ENTRIES = 50;
export const HISTORY_TTL_MS = 5 * 60_000;

/** Intervalo de fallback quando eventos de storage são engolidos pelo browser. */
export const POLL_INTERVAL_MS = 2000;
/** Cadência de purga das entradas expiradas do histórico. */
export const HISTORY_PURGE_INTERVAL_MS = 60_000;

export type PinnedSyncStatus = "synced" | "syncing" | "local_only" | "error";
export type PinnedSyncSource =
  | "local"
  | "storage-event"
  | "visibility"
  | "poll"
  | ServerSyncSource
  | null;

export interface SyncState {
  status: PinnedSyncStatus;
  lastSyncedAt: number | null;
  lastSyncSource: PinnedSyncSource;
  /** Contador monotônico — permite reagir a eventos repetidos da mesma fonte. */
  tick: number;
}

export interface RemovedEntry {
  item: RecentItem;
  removedAt: number;
  originalIndex: number;
  batchId: string;
}
