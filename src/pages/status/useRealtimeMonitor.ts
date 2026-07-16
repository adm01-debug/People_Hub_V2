import { useCallback, useEffect, useRef, useState } from "react";
import {
  getAllRealtimeChannelStatuses,
  realtimeStatusEmitter,
  type RealtimeChannelStatus,
} from "@/lib/realtime";
import { MAX_LOGS, type LogEntry } from "./types";

export function useRealtimeMonitor() {
  const [channels, setChannels] = useState<RealtimeChannelStatus[]>(() =>
    getAllRealtimeChannelStatuses(),
  );
  const [tick, setTick] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const logIdRef = useRef(0);

  useEffect(() => {
    const refresh = () => setChannels(getAllRealtimeChannelStatuses());
    const off = realtimeStatusEmitter.on((channel, status) => {
      refresh();
      setLogs((prev) => {
        const entry: LogEntry = {
          id: ++logIdRef.current,
          ts: Date.now(),
          channel,
          status,
        };
        const next = [entry, ...prev];
        return next.length > MAX_LOGS ? next.slice(0, MAX_LOGS) : next;
      });
    });
    const interval = setInterval(() => {
      refresh();
      setTick((t) => t + 1);
    }, 2000);
    refresh();
    return () => {
      off();
      clearInterval(interval);
    };
  }, []);

  const refresh = useCallback(() => {
    setChannels(getAllRealtimeChannelStatuses());
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  return { channels, tick, logs, refresh, clearLogs };
}
