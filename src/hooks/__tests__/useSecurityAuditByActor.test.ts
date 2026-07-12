import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import { supabaseMock } from "@/test/mocks/supabase";
import { useSecurityAuditByActor } from "../useSecurityAuditByActor";

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
}

const rpc = supabaseMock.rpc as unknown as {
  mockResolvedValueOnce: (v: unknown) => void;
  mock: { calls: unknown[][] };
};

describe("useSecurityAuditByActor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("permanece disabled sem actorId", () => {
    const { result } = renderHook(
      () => useSecurityAuditByActor({ actorId: null }),
      { wrapper: wrapper() },
    );
    expect(result.current.fetchStatus).toBe("idle");
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("mapeia linhas e envia filtros opcionais", async () => {
    rpc.mockResolvedValueOnce({
      data: [
        {
          out_id: "e1",
          out_created_at: "2026-07-12T10:00:00Z",
          out_action: "role_granted",
          out_target_table: "user_roles",
          out_target_id: "t1",
          out_target_user_id: "u2",
          out_target_user_name: "Ana",
          out_target_user_email: "ana@x.com",
          out_old_data: null,
          out_new_data: { role: "admin" },
          out_total_count: 7,
        },
      ],
      error: null,
    });

    const { result } = renderHook(
      () =>
        useSecurityAuditByActor({
          actorId: "a1",
          action: "role_granted",
          since: "2026-07-01T00:00:00Z",
          limit: 25,
          offset: 0,
        }),
      { wrapper: wrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_security_audit_by_actor", {
      _actor_id: "a1",
      _action: "role_granted",
      _since: "2026-07-01T00:00:00Z",
      _until: undefined,
      _limit: 25,
      _offset: 0,
    });
    expect(result.current.data?.total).toBe(7);
    expect(result.current.data?.entries[0]).toMatchObject({
      id: "e1",
      action: "role_granted",
      target_user_name: "Ana",
      new_data: { role: "admin" },
    });
  });

  it("propaga erro do supabase", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "denied" } });
    const { result } = renderHook(
      () => useSecurityAuditByActor({ actorId: "a1" }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe("denied");
  });

  it("retorna total=0 quando data vazio", async () => {
    rpc.mockResolvedValueOnce({ data: [], error: null });
    const { result } = renderHook(
      () => useSecurityAuditByActor({ actorId: "a1" }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ total: 0, entries: [] });
  });
});
