import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CleanupRecentRun {
  runid: number;
  jobid: number;
  jobname: string | null;
  start_time: string;
  end_time: string | null;
  duration_s: number | null;
  status: string;
  return_message: string | null;
}

export function useCleanupRecentRuns(minutes: number = 60, autoRefreshMs = 60_000) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<CleanupRecentRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.rpc("get_cleanup_recent_runs", { _minutes: minutes });
    if (!mounted.current) return;
    if (error) {
      setError(error.message);
      setEntries([]);
    } else {
      setEntries(
        (data ?? []).map((r: Record<string, unknown>) => ({
          runid: Number(r.out_runid),
          jobid: Number(r.out_jobid),
          jobname: (r.out_jobname as string | null) ?? null,
          start_time: r.out_start_time as string,
          end_time: (r.out_end_time as string | null) ?? null,
          duration_s: r.out_duration_s == null ? null : Number(r.out_duration_s),
          status: (r.out_status as string) ?? "unknown",
          return_message: (r.out_return_message as string | null) ?? null,
        })),
      );
    }
    setLoading(false);
  }, [isAdmin, minutes]);

  useEffect(() => {
    mounted.current = true;
    void reload();
    const id = window.setInterval(() => void reload(), autoRefreshMs);
    return () => {
      mounted.current = false;
      window.clearInterval(id);
    };
  }, [reload, autoRefreshMs]);

  return { entries, loading, error, reload, isAdmin };
}
