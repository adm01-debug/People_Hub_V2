import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

export type CleanupRunLogEntry = {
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
};

export type CleanupExplainLogEntry = {
  id: string;
  created_at: string;
  target_table: string;
  cutoff_used: string;
  plan_json: unknown;
  plan_text: string;
  index_scan_used: boolean;
  total_cost: number | null;
  actual_time_ms: number | null;
  shared_buffers_hit: number | null;
  shared_buffers_read: number | null;
  triggered_by: string | null;
  triggered_by_email: string | null;
};

type RpcRow = Record<string, unknown>;

function mapRunRow(r: RpcRow): CleanupRunLogEntry {
  return {
    id: String(r.out_id),
    created_at: String(r.out_created_at),
    table_name: String(r.out_table_name),
    deleted_rows: Number(r.out_deleted_rows ?? 0),
    batches_run: Number(r.out_batches_run ?? 0),
    duration_ms: Number(r.out_duration_ms ?? 0),
    triggered_by: (r.out_triggered_by as string | null) ?? null,
    triggered_by_email: (r.out_triggered_by_email as string | null) ?? null,
    triggered_by_name: (r.out_triggered_by_name as string | null) ?? null,
    notes: (r.out_notes as string | null) ?? null,
  };
}

function mapExplainRow(r: RpcRow): CleanupExplainLogEntry {
  return {
    id: String(r.out_id),
    created_at: String(r.out_created_at),
    target_table: String(r.out_target_table),
    cutoff_used: String(r.out_cutoff_used),
    plan_json: r.out_plan_json,
    plan_text: String(r.out_plan_text ?? ""),
    index_scan_used: Boolean(r.out_index_scan_used),
    total_cost: r.out_total_cost == null ? null : Number(r.out_total_cost),
    actual_time_ms: r.out_actual_time_ms == null ? null : Number(r.out_actual_time_ms),
    shared_buffers_hit: r.out_shared_buffers_hit == null ? null : Number(r.out_shared_buffers_hit),
    shared_buffers_read: r.out_shared_buffers_read == null ? null : Number(r.out_shared_buffers_read),
    triggered_by: (r.out_triggered_by as string | null) ?? null,
    triggered_by_email: (r.out_triggered_by_email as string | null) ?? null,
  };
}

export function useCleanupRunLog(limit = 50) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<CleanupRunLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: err } = await (supabase.rpc as any)("get_cleanup_run_log", { _limit: limit });
    if (err) setError(err.message);
    else setEntries(((data as RpcRow[]) ?? []).map(mapRunRow));
    setLoading(false);
  }, [isAdmin, limit]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { entries, loading, error, reload, isAdmin };
}

export function useCleanupExplainLog(limit = 20) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<CleanupExplainLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: err } = await (supabase.rpc as any)("get_cleanup_explain_log", { _limit: limit });
    if (err) setError(err.message);
    else setEntries(((data as RpcRow[]) ?? []).map(mapExplainRow));
    setLoading(false);
  }, [isAdmin, limit]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { entries, loading, error, reload, isAdmin };
}

export async function runExplainNow(
  table: "notification_rate_limits" | "notification_rate_limit_hits",
): Promise<CleanupExplainLogEntry | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)("explain_cleanup_rate_limits", { _table: table });
  if (error) {
    toast({ title: "Falha ao capturar EXPLAIN", description: error.message, variant: "destructive" });
    return null;
  }
  const row = ((data as RpcRow[]) ?? [])[0];
  if (!row) {
    toast({ title: "Nenhum plano retornado", variant: "destructive" });
    return null;
  }
  const entry = mapExplainRow(row);
  toast({
    title: "EXPLAIN capturado",
    description: entry.index_scan_used
      ? "Index Scan detectado — índice está em uso ✓"
      : "Sequential Scan — índice NÃO foi usado ⚠",
  });
  return entry;
}

export async function runCleanupNow(): Promise<CleanupRunLogEntry[] | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)("run_cleanup_rate_limits_logged");
  if (error) {
    toast({ title: "Falha ao executar cleanup", description: error.message, variant: "destructive" });
    return null;
  }
  const rows = ((data as RpcRow[]) ?? []).map((r) => ({
    id: "",
    created_at: new Date().toISOString(),
    table_name: String(r.out_table_name),
    deleted_rows: Number(r.out_deleted_rows ?? 0),
    batches_run: Number(r.out_batches_run ?? 0),
    duration_ms: Number(r.out_duration_ms ?? 0),
    triggered_by: null,
    triggered_by_email: null,
    triggered_by_name: null,
    notes: null,
  })) as CleanupRunLogEntry[];
  const total = rows.reduce((s, r) => s + r.deleted_rows, 0);
  toast({
    title: "Cleanup executado",
    description: `${total} linha${total === 1 ? "" : "s"} removida${total === 1 ? "" : "s"} em ${rows.length} tabela${rows.length === 1 ? "" : "s"}.`,
  });
  return rows;
}
