import { useSyncExternalStore } from "react";
import { realtimeStatusEmitter, type RealtimeStatus } from "@/lib/realtime";

export type AggregatedStatus = "connected" | "reconnecting" | "disconnected" | "idle";

const channels = new Map<string, RealtimeStatus>();
let snapshot: AggregatedStatus = "idle";

function computeSnapshot(): AggregatedStatus {
  if (channels.size === 0) return "idle";
  let hasError = false;
  for (const s of channels.values()) {
    if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") hasError = true;
    if (s === "SUBSCRIBED" && !hasError) continue;
  }
  if (hasError) return "reconnecting";
  // all SUBSCRIBED
  for (const s of channels.values()) {
    if (s !== "SUBSCRIBED") return "disconnected";
  }
  return "connected";
}

const subscribers = new Set<() => void>();
function notify() {
  const next = computeSnapshot();
  if (next !== snapshot) {
    snapshot = next;
    subscribers.forEach(fn => fn());
  }
}

const unsub = realtimeStatusEmitter.on((name, status) => {
  if (status === "CLOSED") {
    channels.delete(name);
  } else {
    channels.set(name, status);
  }
  notify();
});

// keep reference to avoid tree-shaking
void unsub;

function subscribe(cb: () => void) {
  subscribers.add(cb);
  return () => { subscribers.delete(cb); };
}

function getSnapshot() {
  return snapshot;
}

export function useRealtimeStatus(): AggregatedStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
