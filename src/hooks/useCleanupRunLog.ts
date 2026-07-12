import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CleanupRunLogEntry {
  id: string;
  created_at: string;
  table_name: string;
  deleted_rows: number;
  batches_run: number;
  duration_ms: number;
  triggered_by: string | null;
  triggered_by_email: string | null;
  triggered_by_name: string | null;
  notes: string | null;
}

export function useCleanupRunLog(limit = 50, autoRefreshMs = 120_000) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<CleanupRunLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.rpc("get_cleanup_run_log", { _limit: limit });
    if (!mounted.current) return;
    if (error) {
      setError(error.message);
      setEntries([]);
    } else {
      setEntries(
        (data ?? []).map((r: Record<string, unknown>) => ({
          id: String(r.out_id),
          created_at: r.out_created_at as string,
          table_name: r.out_table_name as string,
          deleted_rows: Number(r.out_deleted_rows ?? 0),
          batches_run: Number(r.out_batches_run ?? 0),
          duration_ms: Number(r.out_duration_ms ?? 0),
          triggered_by: (r.out_triggered_by as string | null) ?? null,
          triggered_by_email: (r.out_triggered_by_email as string | null) ?? null,
          triggered_by_name: (r.out_triggered_by_name as string | null) ?? null,
          notes: (r.out_notes as string | null) ?? null,
        })),
      );
    }
    setLoading(false);
  }, [isAdmin, limit]);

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
