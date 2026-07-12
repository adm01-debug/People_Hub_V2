import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import { supabaseMock } from "@/test/mocks/supabase";
import { useCompensationAlertsByUser } from "../useCompensationAlertsByUser";

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
}

describe("useCompensationAlertsByUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("permanece disabled sem userId", () => {
    const { result } = renderHook(
      () => useCompensationAlertsByUser({ userId: null }),
      { wrapper: wrapper() },
    );
    expect(result.current.fetchStatus).toBe("idle");
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("mapeia linhas e total_count corretamente", async () => {
    (supabaseMock.rpc as unknown as { mockResolvedValueOnce: (v: unknown) => void }).mockResolvedValueOnce({
      data: [
        {
          out_id: "a1",
          out_created_at: "2026-07-12T00:00:00Z",
          out_severity: "critical",
          out_balance_min: 120,
          out_over_cap_min: 30,
          out_under_cap_min: 0,
          out_notified: true,
          out_notes: "n",
          out_total_count: 3,
        },
      ],
      error: null,
    });

    const { result } = renderHook(
      () => useCompensationAlertsByUser({ userId: "u1", severity: "critical", limit: 10, offset: 0 }),
      { wrapper: wrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_compensation_alerts_by_user", {
      _user_id: "u1",
      _severity: "critical",
      _limit: 10,
      _offset: 0,
    });
    expect(result.current.data?.total).toBe(3);
    expect(result.current.data?.entries).toHaveLength(1);
    expect(result.current.data?.entries[0]).toMatchObject({
      id: "a1",
      severity: "critical",
      balance_min: 120,
      over_cap_min: 30,
      notified: true,
    });
  });

  it("propaga erro do supabase", async () => {
    (supabaseMock.rpc as unknown as { mockResolvedValueOnce: (v: unknown) => void }).mockResolvedValueOnce({ data: null, error: { message: "boom" } });
    const { result } = renderHook(
      () => useCompensationAlertsByUser({ userId: "u1" }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe("boom");
  });

  it("retorna total=0 quando data vazio", async () => {
    (supabaseMock.rpc as unknown as { mockResolvedValueOnce: (v: unknown) => void }).mockResolvedValueOnce({ data: [], error: null });
    const { result } = renderHook(
      () => useCompensationAlertsByUser({ userId: "u1" }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ total: 0, entries: [] });
  });
});
