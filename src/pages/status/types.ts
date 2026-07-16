import type { RealtimeStatus } from "@/lib/realtime";

export interface LogEntry {
  id: number;
  ts: number;
  channel: string;
  status: RealtimeStatus;
}

export type StatusKind = "subscribed" | "reconnecting" | "error" | "closed" | "pending";

export const MAX_LOGS = 200;
