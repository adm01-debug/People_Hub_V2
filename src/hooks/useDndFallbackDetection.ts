import { useCallback, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { buildStorageKey, unwrapEnvelope, wrapEnvelope } from "@/lib/storage-keys";

const STORAGE_KEY = buildStorageKey("pinnedDndFallback");

export type FallbackMode = "auto" | "forced-on" | "forced-off";
export type FallbackSource = "manual" | "error" | "no-drop" | "sensor-timeout" | null;

interface FallbackState {
  mode: FallbackMode;
  source: FallbackSource;
  /** True when fallback is currently active (regardless of why). */
  active: boolean;
}

interface PersistedShape {
  mode: FallbackMode;
  source: FallbackSource;
}

const FAILURE_WINDOW_MS = 60_000;
const FAILURE_THRESHOLD = 3;
const SENSOR_TIMEOUT_MS = 800;

function validate(data: unknown): PersistedShape | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Partial<PersistedShape>;
  if (d.mode !== "auto" && d.mode !== "forced-on" && d.mode !== "forced-off") return null;
  return { mode: d.mode, source: (d.source ?? null) as FallbackSource };
}

function readPersisted(): PersistedShape {
  if (typeof window === "undefined") return { mode: "auto", source: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { mode: "auto", source: null };
    const parsed = JSON.parse(raw);
    const result = unwrapEnvelope("pinnedDndFallback", parsed, validate);
    return result?.data ?? { mode: "auto", source: null };
  } catch {
    return { mode: "auto", source: null };
  }
}

function writePersisted(data: PersistedShape) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wrapEnvelope("pinnedDndFallback", data)));
  } catch {
    // ignore
  }
}

function computeActive(mode: FallbackMode, autoTriggered: boolean): boolean {
  if (mode === "forced-on") return true;
  if (mode === "forced-off") return false;
  return autoTriggered;
}

// Singleton state shared across hook instances and screens (Cmd+K + page).
const initialPersisted = readPersisted();
let autoTriggered = false;
let state: FallbackState = {
  mode: initialPersisted.mode,
  source: initialPersisted.source,
  active: computeActive(initialPersisted.mode, false),
};
const subscribers = new Set<() => void>();

// Failure tracking for "auto" mode.
const failureTimestamps: number[] = [];
const sensorTimers = new Map<string, ReturnType<typeof setTimeout>>();

function notify() {
  subscribers.forEach((fn) => fn());
}

function setState(patch: Partial<FallbackState>) {
  state = { ...state, ...patch };
  state = { ...state, active: computeActive(state.mode, autoTriggered) };
  notify();
}

function persist() {
  writePersisted({ mode: state.mode, source: state.source });
}

function pruneOldFailures() {
  const now = Date.now();
  while (failureTimestamps.length > 0 && now - failureTimestamps[0] > FAILURE_WINDOW_MS) {
    failureTimestamps.shift();
  }
}

function trackFailure(reason: "no-drop" | "sensor-timeout") {
  if (state.mode !== "auto") return;
  if (autoTriggered) return;
  pruneOldFailures();
  failureTimestamps.push(Date.now());
  if (failureTimestamps.length >= FAILURE_THRESHOLD) {
    autoTriggered = true;
    setState({ source: reason });
    toast("Reordenação por arrastar parece não estar funcionando", {
      description: "Ativamos os botões de seta como alternativa.",
      duration: 6000,
    });
  }
}

function resetFailures() {
  failureTimestamps.length = 0;
  if (autoTriggered && state.mode === "auto") {
    autoTriggered = false;
    setState({ source: null });
  }
}

// Cross-tab sync for the persisted preference.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    const next = readPersisted();
    setState({ mode: next.mode, source: next.source });
  });
}

function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

const getSnapshot = () => state;

export function useDndFallbackDetection() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const enableFallback = useCallback((source: FallbackSource = "manual") => {
    if (source === "manual") {
      setState({ mode: "forced-on", source: "manual" });
      persist();
    } else {
      // Error/sensor path forces fallback even within "auto" mode.
      autoTriggered = true;
      setState({ source });
    }
  }, []);

  const disableFallback = useCallback(() => {
    autoTriggered = false;
    failureTimestamps.length = 0;
    setState({ mode: "forced-off", source: null });
    persist();
  }, []);

  const resetToAuto = useCallback(() => {
    autoTriggered = false;
    failureTimestamps.length = 0;
    setState({ mode: "auto", source: null });
    persist();
  }, []);

  const recordDragOutcome = useCallback(
    (outcome: "success" | "no-drop" | "cancelled") => {
      if (outcome === "success") {
        resetFailures();
        return;
      }
      if (outcome === "no-drop") {
        trackFailure("no-drop");
      }
      // "cancelled" (Esc) is intentional → ignore.
    },
    [],
  );

  const recordHandleActivation = useCallback((handleId: string) => {
    if (state.mode !== "auto") return;
    // Cancel any prior timer for the same handle.
    const prior = sensorTimers.get(handleId);
    if (prior) clearTimeout(prior);
    const timer = setTimeout(() => {
      sensorTimers.delete(handleId);
      trackFailure("sensor-timeout");
    }, SENSOR_TIMEOUT_MS);
    sensorTimers.set(handleId, timer);
  }, []);

  const clearHandleActivation = useCallback((handleId: string) => {
    const t = sensorTimers.get(handleId);
    if (t) {
      clearTimeout(t);
      sensorTimers.delete(handleId);
    }
  }, []);

  return {
    fallbackActive: current.active,
    mode: current.mode,
    source: current.source,
    enableFallback,
    disableFallback,
    resetToAuto,
    recordDragOutcome,
    recordHandleActivation,
    clearHandleActivation,
  };
}
