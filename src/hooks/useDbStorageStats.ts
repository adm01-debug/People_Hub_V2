import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";

export interface StorageTableEntry {
  table_name: string;
  total_bytes: number;
  table_bytes: number;
  indexes_bytes: number;
  toast_bytes: number;
  total_pretty: string;
  row_estimate: number;
}

export interface StorageStats {
  db_size_bytes: number;
  db_size_pretty: string;
  tables: StorageTableEntry[];
}

interface RawRow {
  out_db_size_bytes: number | string;
  out_db_size_pretty: string;
  out_table_name: string;
  out_total_bytes: number | string;
  out_table_bytes: number | string;
  out_indexes_bytes: number | string;
  out_toast_bytes: number | string;
  out_total_pretty: string;
  out_row_estimate: number | string;
}

const num = (v: number | string): number => (typeof v === "string" ? Number(v) : v);

export function useDbStorageStats(options?: { limit?: number }) {
  const limit = options?.limit ?? 10;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setStats(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await (supabase.rpc as unknown as (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: RawRow[] | null; error: { message: string } | null }>)(
      "get_db_storage_stats",
      { _limit: limit },
    );
    if (error) {
      logger.warn("useDbStorageStats error:", error.message);
      setError(error.message);
      setStats(null);
    } else {
      setError(null);
      const rows = data ?? [];
      setStats({
        db_size_bytes: num(rows[0]?.out_db_size_bytes ?? 0),
        db_size_pretty: rows[0]?.out_db_size_pretty ?? "—",
        tables: rows.map((r) => ({
          table_name: r.out_table_name,
          total_bytes: num(r.out_total_bytes),
          table_bytes: num(r.out_table_bytes),
          indexes_bytes: num(r.out_indexes_bytes),
          toast_bytes: num(r.out_toast_bytes),
          total_pretty: r.out_total_pretty,
          row_estimate: num(r.out_row_estimate),
        })),
      });
    }
    setLoading(false);
  }, [isAdmin, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return { stats, loading, error, isAdmin, reload: load };
}
