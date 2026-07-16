import type { RealtimeChannelStatus } from "@/lib/realtime";
import type { StatusKind } from "./types";

export function classifyStatus(s: RealtimeChannelStatus): StatusKind {
  if (s.disposed || s.lastStatus === "CLOSED") return "closed";
  if (s.lastStatus === "SUBSCRIBED") return "subscribed";
  if (s.reconnectScheduled || s.attempts > 0) return "reconnecting";
  if (s.lastStatus === "CHANNEL_ERROR" || s.lastStatus === "TIMED_OUT") return "error";
  return "pending";
}

export function formatAge(ms: number | null): string {
  if (ms === null) return "—";
  if (ms < 1000) return `${ms} ms`;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} s atrás`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min atrás`;
  const h = Math.floor(m / 60);
  return `${h} h atrás`;
}

export function formatTimestamp(ts: number | null): string {
  if (ts === null) return "—";
  return new Date(ts).toLocaleTimeString("pt-BR");
}

const ORDER: Record<StatusKind, number> = {
  error: 0,
  reconnecting: 1,
  pending: 2,
  subscribed: 3,
  closed: 4,
};

export function sortChannels(channels: RealtimeChannelStatus[]): RealtimeChannelStatus[] {
  return [...channels].sort((a, b) => {
    const da = ORDER[classifyStatus(a)];
    const db = ORDER[classifyStatus(b)];
    if (da !== db) return da - db;
    return a.name.localeCompare(b.name);
  });
}
