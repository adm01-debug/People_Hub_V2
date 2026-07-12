import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";

export interface SlowQueryEntry {
  query: string;
  calls: number;
  total_ms: number;
  mean_ms: number;
  max_ms: number;
  rows: number;
}

interface RawRow {
  out_query: string;
  out_calls: number;
  out_total_ms: number | string;
  out_mean_ms: number | string;
  out_max_ms: number | string;
  out_rows: number;
}

const num = (v: number | string): number => (typeof v === "string" ? Number(v) : v);

/**
 * Snapshot admin-only das consultas mais lentas via `pg_stat_statements`
 * (RPC `get_slow_queries`, protegida por `has_role('admin')`).
 */
export function useSlowQueries(options?: { limit?: number }) {
  const limit = options?.limit ?? 20;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<SlowQueryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    // RPC ainda não presente no types.ts autogen; cast controlado.
    const { data, error } = await (supabase.rpc as unknown as (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: RawRow[] | null; error: { message: string } | null }>)(
      "get_slow_queries",
      { _limit: limit },
    );
    if (error) {
      logger.warn("useSlowQueries error:", error.message);
      setError(error.message);
      setEntries([]);
    } else {
      setError(null);
      setEntries(
        (data ?? []).map((r) => ({
          query: r.out_query,
          calls: r.out_calls,
          total_ms: num(r.out_total_ms),
          mean_ms: num(r.out_mean_ms),
          max_ms: num(r.out_max_ms),
          rows: r.out_rows,
        })),
      );
    }
    setLoading(false);
  }, [isAdmin, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return { entries, loading, error, isAdmin, reload: load };
}
