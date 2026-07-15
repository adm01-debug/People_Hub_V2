import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import {
  HISTORY_TTL_MS,
  MAX_HISTORY_ENTRIES,
  MAX_PINNED_ITEMS,
  STORAGE_KEY,
  type PinnedSyncSource,
  type PinnedSyncStatus,
  type RemovedEntry,
} from "@/hooks/pinned/constants";
import { generateBatchId } from "@/hooks/pinned/storage";
import {
  flushPush,
  getPinnedStateRef,
  getSnapshot,
  getSyncSnapshot,
  retryWrite,
  setPinnedState,
  subscribe,
  subscribePinnedDiff,
  subscribeSync,
} from "@/hooks/pinned/store";
import {
  clearHistoryBuffer,
  findHistoryBatch,
  findHistoryEntry,
  getHistorySnapshot,
  pushHistoryEntries,
  removeHistoryBatch,
  removeHistoryEntry,
  subscribeHistory,
} from "@/hooks/pinned/history";

/**
 * Store de "favoritos fixados" (pinned searches) — orquestrador enxuto.
 *
 * Toda a mecânica ficou em `@/hooks/pinned/*`:
 * - `constants` — tipos e limites (storage cap, TTLs, poll intervals);
 * - `storage`   — parse/read/write defensivos + migração de chaves legacy;
 * - `store`     — singleton reativo (pinned state + sync state + listeners);
 * - `history`   — buffer in-memory de remoções para undo (TTL 5min).
 *
 * A API pública (nomes, assinaturas e tipos) é mantida integralmente para
 * preservar compatibilidade com consumidores existentes (PinnedShortcuts,
 * GlobalSearch, testes de regressão etc.).
 */

// Reexports de tipos e constantes (API pública preservada).
export {
  HISTORY_TTL_MS,
  MAX_HISTORY_ENTRIES,
  MAX_PINNED_ITEMS,
  type PinnedSyncSource,
  type PinnedSyncStatus,
  type RemovedEntry,
};
export { subscribePinnedDiff };

/**
 * Hook principal — expõe a lista fixada com mutações CRUD e undo-friendly.
 */
export function usePinnedSearches() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  // Mantém sem efeitos colaterais — o useSyncExternalStore cuida das subs.
  useEffect(() => undefined, []);

  const pin = useCallback((item: Omit<RecentItem, "ts">) => {
    setPinnedState((prev) => {
      if (prev.some((p) => p.id === item.id && p.kind === item.kind)) return prev;
      return [{ ...item, ts: Date.now() }, ...prev].slice(0, MAX_PINNED_ITEMS);
    });
  }, []);

  const unpin = useCallback((id: string, kind: RecentKind): string | undefined => {
    const state = getPinnedStateRef();
    const idx = state.findIndex((p) => p.id === id && p.kind === kind);
    if (idx === -1) return undefined;
    const removed = state[idx];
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
    const state = getPinnedStateRef();
    if (state.length === 0) return undefined;
    const batchId = generateBatchId();
    const now = Date.now();
    const entries: RemovedEntry[] = state.map((item, originalIndex) => ({
      item,
      removedAt: now,
      originalIndex,
      batchId,
    }));
    const count = state.length;
    setPinnedState(() => []);
    pushHistoryEntries(entries);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    // Flush imediato: clear é destrutivo, queremos confirmação rápida no servidor.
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
  setPinnedState(() => snapshot.slice(0, MAX_PINNED_ITEMS).map((it) => ({ ...it })));
}

/**
 * Subscribe às transições de sync status. Separado do hook principal para que
 * a camada de badge/toast não re-renderize a lista quando apenas o metadado
 * de sync muda.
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
 * Subscribe ao buffer in-memory de remoções (janela de undo). Separado do hook
 * principal para evitar re-render da lista quando apenas o histórico muda.
 */
export function useRemovalHistory() {
  const entries = useSyncExternalStore(subscribeHistory, getHistorySnapshot, getHistorySnapshot);

  const restoreOne = useCallback((id: string, kind: RecentKind): boolean => {
    const entry = findHistoryEntry(id, kind);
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
    if (inserted) removeHistoryEntry(id, kind);
    return inserted;
  }, []);

  const restore = useCallback((batchId: string): number => {
    const batch = findHistoryBatch(batchId);
    if (batch.length === 0) return 0;
    let restoredCount = 0;
    setPinnedState((prev) => {
      const next = [...prev];
      // Ordena por originalIndex ascendente para que as inserções caiam na ordem esperada.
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
    removeHistoryBatch(batchId);
    return restoredCount;
  }, []);

  const clearHistory = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    subscribeHistory; // ref para keep-alive do bundler; no-op em runtime.
    import("@/hooks/pinned/history").then((m) => m.clearHistoryBuffer());
  }, []);

  return { entries, restore, restoreOne, clearHistory };
}
