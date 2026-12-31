import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

import { useCleanupIndexComparison } from "@/hooks/useCleanupIndexComparison";

const state = vi.hoisted(() => ({
  cmpError: null as { message: string } | null,
  runsError: null as { message: string } | null,
  calls: [] as string[],
}));

const cmpRow = {
  out_index_created_at: "2026-01-01T00:00:00Z",
  out_window_days: 7,
  out_jobid: 42,
  out_jobname: "job_cleanup",
  out_before_from: "2025-12-25T00:00:00Z",
  out_before_to: "2026-01-01T00:00:00Z",
  out_after_from: "2026-01-01T00:00:00Z",
  out_after_to: "2026-01-08T00:00:00Z",
  out_before_n: 3,
  out_before_avg_s: 12,
  out_before_p95_s: 15,
  out_before_max_s: 18,
  out_after_n: 3,
  out_after_avg_s: 4,
  out_after_p95_s: 5,
  out_after_max_s: 6,
  out_delta_avg_pct: -66.6,
  out_delta_p95_pct: -66.6,
  out_verdict: "improvement",
  out_verdict_reason: "Melhorou",
};

vi.mock("@/lib/typedRpc", () => ({
  typedRpc: (fn: string) => {
    state.calls.push(fn);
    if (fn === "compare_cleanup_duration_around_index") {
      return Promise.resolve({
        data: state.cmpError ? null : [cmpRow],
        error: state.cmpError,
      });
    }
    if (fn === "get_cleanup_job_runs") {
      return Promise.resolve({
        data: state.runsError ? null : [],
        error: state.runsError,
      });
    }
    return Promise.resolve({ data: null, error: null });
  },
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { id: "u1" },
    roles: ["admin"],
    hasRole: () => true,
    loading: false,
  }),
}));

describe("E041 — falha na lista de execuções de limpeza não passa em silêncio", () => {
  beforeEach(() => {
    state.cmpError = null;
    state.runsError = null;
    state.calls = [];
  });

  it("o hook expõe o erro quando só get_cleanup_job_runs falha", async () => {
    state.runsError = { message: "permission denied for function get_cleanup_job_runs" };
    const { result } = renderHook(() => useCleanupIndexComparison(30));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toContain("get_cleanup_job_runs");
    expect(result.current.runs).toHaveLength(0);
    expect(result.current.data?.verdict).toBe("improvement");
  });

  it("o erro da comparação tem precedência sobre o da lista", async () => {
    state.cmpError = { message: "compare falhou" };
    state.runsError = { message: "runs falhou" };
    const { result } = renderHook(() => useCleanupIndexComparison(30));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("compare falhou");
  });

  it("sem erro nas duas RPCs o hook não acusa nada", async () => {
    const { result } = renderHook(() => useCleanupIndexComparison(30));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.data?.jobid).toBe(42);
  });
});
