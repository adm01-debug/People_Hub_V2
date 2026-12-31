import { useMemo } from "react";
import { AppLayout } from "@/components/layout";
import { RealtimeTestChecklist } from "@/components/status/RealtimeTestChecklist";
import { ChannelsCard } from "./status/ChannelsCard";
import { EventLogCard } from "./status/EventLogCard";
import { StatusHeader } from "./status/StatusHeader";
import { SummaryGrid } from "./status/SummaryGrid";
import { classifyStatus, sortChannels } from "./status/helpers";
import { useRealtimeMonitor } from "./status/useRealtimeMonitor";
import type { StatusKind } from "./status/types";

export function Status() {
  const { channels, tick, logs, refresh, clearLogs } = useRealtimeMonitor();

  const summary = useMemo(() => {
    const counts: Record<StatusKind, number> = {
      subscribed: 0,
      reconnecting: 0,
      error: 0,
      closed: 0,
      pending: 0,
    };
    for (const c of channels) counts[classifyStatus(c)]++;
    return counts;
  }, [channels]);

  const sorted = useMemo(() => sortChannels(channels), [channels]);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in max-w-6xl mx-auto">
        <StatusHeader onRefresh={refresh} />
        <RealtimeTestChecklist channels={channels} />
        <SummaryGrid summary={summary} />
        <ChannelsCard channels={channels} sorted={sorted} tick={tick} />
        <EventLogCard logs={logs} onClear={clearLogs} />
        <p className="text-xs text-muted-foreground">
          Dica: inspecione via DevTools com{" "}
          <code className="font-mono px-1 py-0.5 rounded bg-muted">__realtimeStatusAll()</code>{" "}
          ou{" "}
          <code className="font-mono px-1 py-0.5 rounded bg-muted">
            console.table(__realtimeDebug())
          </code>{" "}
          para ver attempts e warns suprimidos por canal.
        </p>
      </div>
    </AppLayout>
  );
}
