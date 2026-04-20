import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

export type RealtimePostgresEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

export interface TableSubscription {
  table: string;
  event?: RealtimePostgresEvent;
  filter?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (payload: any) => void;
}

export type RealtimeStatus =
  | "SUBSCRIBED"
  | "CHANNEL_ERROR"
  | "TIMED_OUT"
  | "CLOSED";

/**
 * Centralized factory for Supabase realtime channels.
 *
 * Wires up multiple postgres_changes listeners and a default subscribe
 * callback that warns on non-healthy statuses with the format:
 *   `[<name>] realtime subscribe status: <STATUS>`
 *
 * Pass `onStatusChange` to override the default warn behavior (e.g. when a
 * hook needs custom logging that includes the realtime error object).
 *
 * Lifecycle (cleanup via `supabase.removeChannel`) remains caller responsibility.
 */
export function createRealtimeChannel(
  name: string,
  subscriptions: TableSubscription[],
  onStatusChange?: (status: RealtimeStatus, err?: Error) => void,
): RealtimeChannel {
  let channel = supabase.channel(name);
  for (const sub of subscriptions) {
    channel = channel.on(
      "postgres_changes",
      {
        event: sub.event ?? "*",
        schema: "public",
        table: sub.table,
        ...(sub.filter ? { filter: sub.filter } : {}),
      },
      sub.onChange,
    );
  }
  channel.subscribe((status: RealtimeStatus, err?: Error) => {
    if (onStatusChange) {
      onStatusChange(status, err);
      return;
    }
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
      console.warn(`[${name}] realtime subscribe status:`, status);
    }
  });
  return channel;
}
