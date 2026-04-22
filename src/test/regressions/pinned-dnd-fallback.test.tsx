import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";
import { buildStorageKey } from "@/lib/storage-keys";

const STORAGE_KEY = buildStorageKey("pinnedDndFallback");

// Reset module state between tests by reloading the module via dynamic import.
async function freshHook() {
  vi.resetModules();
  const mod = await import("@/hooks/useDndFallbackDetection");
  return mod.useDndFallbackDetection;
}

describe("useDndFallbackDetection", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  it("activates fallback after 3 consecutive no-drop outcomes", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());
    expect(result.current.fallbackActive).toBe(false);

    act(() => {
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("no-drop");
    });

    expect(result.current.fallbackActive).toBe(true);
    expect(result.current.source).toBe("no-drop");
  });

  it("resets failure counter on a successful drag", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());

    act(() => {
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("success");
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("no-drop");
    });

    expect(result.current.fallbackActive).toBe(false);
  });

  it("manual enable persists across hook re-mount", async () => {
    const useHook = await freshHook();
    const { result, unmount } = renderHook(() => useHook());

    act(() => {
      result.current.enableFallback("manual");
    });
    expect(result.current.fallbackActive).toBe(true);
    expect(result.current.mode).toBe("forced-on");

    // Persisted to localStorage.
    const raw = window.localStorage.getItem(STORAGE_KEY);
    expect(raw).toContain("forced-on");
    unmount();

    // Simulate reload: re-import module to pick up persisted state.
    const useHook2 = await freshHook();
    const { result: result2 } = renderHook(() => useHook2());
    expect(result2.current.fallbackActive).toBe(true);
    expect(result2.current.mode).toBe("forced-on");
  });

  it("manual disable forces off even with prior failures", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());

    act(() => {
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("no-drop");
      result.current.recordDragOutcome("no-drop");
    });
    expect(result.current.fallbackActive).toBe(true);

    act(() => {
      result.current.disableFallback();
    });
    expect(result.current.fallbackActive).toBe(false);
    expect(result.current.mode).toBe("forced-off");
  });

  it("sensor timeout after handle activation triggers a failure", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());

    act(() => {
      result.current.recordHandleActivation("h1");
      result.current.recordHandleActivation("h2");
      result.current.recordHandleActivation("h3");
    });

    // Advance past the 800ms watchdog.
    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(result.current.fallbackActive).toBe(true);
    expect(result.current.source).toBe("sensor-timeout");
  });

  it("clearHandleActivation cancels the watchdog", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());

    act(() => {
      result.current.recordHandleActivation("h1");
      result.current.clearHandleActivation("h1");
      result.current.recordHandleActivation("h2");
      result.current.clearHandleActivation("h2");
      result.current.recordHandleActivation("h3");
      result.current.clearHandleActivation("h3");
    });

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(result.current.fallbackActive).toBe(false);
  });

  it("error source enables fallback without flipping mode", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());

    act(() => {
      result.current.enableFallback("error");
    });
    expect(result.current.fallbackActive).toBe(true);
    expect(result.current.mode).toBe("auto");
    expect(result.current.source).toBe("error");
  });

  it("cancelled drag does not count as a failure", async () => {
    const useHook = await freshHook();
    const { result } = renderHook(() => useHook());

    act(() => {
      result.current.recordDragOutcome("cancelled");
      result.current.recordDragOutcome("cancelled");
      result.current.recordDragOutcome("cancelled");
    });
    expect(result.current.fallbackActive).toBe(false);
  });
});
