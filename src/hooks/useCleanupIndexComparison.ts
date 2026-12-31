import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { typedRpc } from "@/lib/typedRpc";

export type CleanupComparisonVerdict =
  | "improvement"
  | "regression"
  | "no_change"
  | "insufficient"
  | "inconclusive"
  | "no_marker"
  | "no_job";

export interface CleanupComparison {
  index_created_at: string | null;
  window_days: number;
  jobid: number | null;
  jobname: string | null;
  before_from: string | null;
  before_to: string | null;
  after_from: string | null;
  after_to: string | null;
  before_n: number;
  before_avg_s: number | null;
  before_p95_s: number | null;
  before_max_s: number | null;
  after_n: number;
  after_avg_s: number | null;
  after_p95_s: number | null;
  after_max_s: number | null;
  delta_avg_pct: number | null;
  delta_p95_pct: number | null;
  verdict: CleanupComparisonVerdict;
  verdict_reason: string;
}

export interface CleanupJobRun {
  runid: number;
  start_time: string;
  end_time: string | null;
  duration_s: number | null;
  status: string;
  phase: "before" | "after";
  return_message: string | null;
}

type RpcRow = Record<string, unknown>;

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function mapComparison(r: RpcRow): CleanupComparison {
  return {
    index_created_at: (r.out_index_created_at as string | null) ?? null,
    window_days: Number(r.out_window_days ?? 30),
    jobid: r.out_jobid == null ? null : Number(r.out_jobid),
    jobname: (r.out_jobname as string | null) ?? null,
    before_from: (r.out_before_from as string | null) ?? null,
    before_to: (r.out_before_to as string | null) ?? null,
    after_from: (r.out_after_from as string | null) ?? null,
    after_to: (r.out_after_to as string | null) ?? null,
    before_n: Number(r.out_before_n ?? 0),
    before_avg_s: num(r.out_before_avg_s),
    before_p95_s: num(r.out_before_p95_s),
    before_max_s: num(r.out_before_max_s),
    after_n: Number(r.out_after_n ?? 0),
    after_avg_s: num(r.out_after_avg_s),
    after_p95_s: num(r.out_after_p95_s),
    after_max_s: num(r.out_after_max_s),
    delta_avg_pct: num(r.out_delta_avg_pct),
    delta_p95_pct: num(r.out_delta_p95_pct),
    verdict: ((r.out_verdict as string) ?? "inconclusive") as CleanupComparisonVerdict,
    verdict_reason: String(r.out_verdict_reason ?? ""),
  };
}

function mapRun(r: RpcRow): CleanupJobRun {
  return {
    runid: Number(r.out_runid ?? 0),
    start_time: String(r.out_start_time),
    end_time: (r.out_end_time as string | null) ?? null,
    duration_s: num(r.out_duration_s),
    status: String(r.out_status ?? ""),
    phase: ((r.out_phase as string) === "before" ? "before" : "after") as "before" | "after",
    return_message: (r.out_return_message as string | null) ?? null,
  };
}

export function useCleanupIndexComparison(windowDays = 30) {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [data, setData] = useState<CleanupComparison | null>(null);
  const [runs, setRuns] = useState<CleanupJobRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    const [cmpRes, runsRes] = await Promise.all([
      typedRpc("compare_cleanup_duration_around_index", { _window_days: windowDays }),
      typedRpc("get_cleanup_job_runs", { _window_days: windowDays }),
    ]);
    if (cmpRes.error) {
      setError(cmpRes.error.message);
    } else {
      const row = ((cmpRes.data as RpcRow[]) ?? [])[0];
      setData(row ? mapComparison(row) : null);
    }
    if (runsRes.error) {
      // Nao apaga o erro da 1a RPC: o card mostra uma unica mensagem e a
      // comparacao e o dado principal; a falha da lista entra como sufixo.
      const runsMessage = runsRes.error.message;
      setError((prev) => (prev ? prev : runsMessage));
    } else {
      setRuns(((runsRes.data as RpcRow[]) ?? []).map(mapRun));
    }
    setLoading(false);
  }, [isAdmin, windowDays]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, runs, loading, error, reload, isAdmin };
}
