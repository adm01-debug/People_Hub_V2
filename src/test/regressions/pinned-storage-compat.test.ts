/**
 * Regression: usePinnedSearches reads & restores correctly when localStorage is
 * empty, in legacy format, on an older envelope version, on a future version,
 * or corrupted. Order is preserved across all recoverable paths.
 *
 * Note: usePinnedSearches uses a module-level singleton, so each scenario must
 * isolate by `vi.resetModules()` and reset localStorage before importing.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const STORAGE_KEY = "hr:pinned-searches:v1";

const sampleItems = [
  { id: "1", kind: "page" as const, label: "Dashboard", path: "/", ts: 1000 },
  { id: "2", kind: "page" as const, label: "Metas", path: "/metas", ts: 2000 },
  { id: "3", kind: "page" as const, label: "Feedback", path: "/feedback", ts: 3000 },
];

async function importHookFresh() {
  vi.resetModules();
  return await import("@/hooks/usePinnedSearches");
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("pinned storage compatibility", () => {
  it("empty localStorage → items === []", async () => {
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items).toEqual([]);
  });

  it("current key contains legacy raw array → loads, migrates to envelope, order preserved", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleItems));
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items.map((i) => i.id)).toEqual(["1", "2", "3"]);
    // Auto-upgrade: the storage value should now be an envelope, not a bare array.
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(stored).toHaveProperty("v");
    expect(stored).toHaveProperty("data");
    expect(stored.data.map((i: { id: string }) => i.id)).toEqual(["1", "2", "3"]);
  });

  it("legacy un-namespaced key → migrated to current key, legacy key removed", async () => {
    const legacyKey = "pinned-searches";
    window.localStorage.setItem(legacyKey, JSON.stringify(sampleItems));
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items.map((i) => i.id)).toEqual(["1", "2", "3"]);
    expect(window.localStorage.getItem(legacyKey)).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("envelope v:0 (older) with valid data → migrated and rewritten as v:1", async () => {
    const olderEnvelope = { v: 0, ts: Date.now(), data: sampleItems };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(olderEnvelope));
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items.map((i) => i.id)).toEqual(["1", "2", "3"]);
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(stored.v).toBe(1);
  });

  it("envelope v:99 (future) → ignored, state empty, key NOT removed", async () => {
    const futureEnvelope = { v: 99, ts: Date.now(), data: sampleItems };
    const rawFuture = JSON.stringify(futureEnvelope);
    window.localStorage.setItem(STORAGE_KEY, rawFuture);
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items).toEqual([]);
    // Future-version data must be preserved untouched for forward-compat.
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(rawFuture);
  });

  it("corrupt JSON → state empty, key removed, syncState.status === 'error'", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { usePinnedSearches, usePinnedSearchesSyncStatus } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    const { result: syncResult } = renderHook(() => usePinnedSearchesSyncStatus());
    expect(result.current.items).toEqual([]);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(syncResult.current.status).toBe("error");
  });

  it("array with mixed valid+invalid entries → keeps valid only, order preserved", async () => {
    const mixed = [
      sampleItems[0],
      { id: 123, kind: "page", label: "Bad", path: "/x", ts: 1 }, // id not string
      sampleItems[1],
      null,
      sampleItems[2],
    ];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mixed));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items.map((i) => i.id)).toEqual(["1", "2", "3"]);
  });

  it("storage event with corrupt payload from another tab → current state preserved, no crash", async () => {
    // Seed valid data first.
    const envelope = { v: 1, ts: Date.now(), data: sampleItems };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { usePinnedSearches } = await importHookFresh();
    const { result } = renderHook(() => usePinnedSearches());
    expect(result.current.items).toHaveLength(3);

    // Simulate another tab writing garbage.
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: STORAGE_KEY,
          oldValue: JSON.stringify(envelope),
          newValue: "{corrupt",
          storageArea: window.localStorage,
        }),
      );
    });

    // Local state must remain intact.
    expect(result.current.items.map((i) => i.id)).toEqual(["1", "2", "3"]);
  });
});
