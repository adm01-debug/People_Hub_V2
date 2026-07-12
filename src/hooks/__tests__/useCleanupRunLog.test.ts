import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const rpcMock = vi.fn();
const hasRoleMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: rpcMock },
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ hasRole: hasRoleMock }),
}));

async function loadHook() {
  vi.resetModules();
  const mod = await import("@/hooks/useCleanupRunLog");
  return mod.useCleanupRunLog;
}

describe("useCleanupRunLog", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    rpcMock.mockReset();
    hasRoleMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("não chama RPC quando usuário não é admin", async () => {
    hasRoleMock.mockReturnValue(false);
    const useCleanupRunLog = await loadHook();
    renderHook(() => useCleanupRunLog(10, 60_000));
    await Promise.resolve();
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("mapeia campos out_* do RPC para o formato do hook", async () => {
    hasRoleMock.mockReturnValue(true);
    rpcMock.mockResolvedValue({
      data: [
        {
          out_id: "abc-1",
          out_created_at: "2026-07-12T20:00:00Z",
          out_table_name: "notification_rate_limits",
          out_deleted_rows: 42,
          out_batches_run: 3,
          out_duration_ms: 120,
          out_triggered_by: "user-1",
          out_triggered_by_email: "a@b.com",
          out_triggered_by_name: "Admin",
          out_notes: null,
        },
      ],
      error: null,
    });
    const useCleanupRunLog = await loadHook();
    const { result } = renderHook(() => useCleanupRunLog(20, 60_000));
    await waitFor(() => expect(result.current.entries.length).toBe(1));
    const e = result.current.entries[0];
    expect(e.id).toBe("abc-1");
    expect(e.table_name).toBe("notification_rate_limits");
    expect(e.deleted_rows).toBe(42);
    expect(e.batches_run).toBe(3);
    expect(e.duration_ms).toBe(120);
    expect(e.triggered_by_email).toBe("a@b.com");
    expect(rpcMock).toHaveBeenCalledWith("get_cleanup_run_log", { _limit: 20 });
  });

  it("propaga erro do RPC", async () => {
    hasRoleMock.mockReturnValue(true);
    rpcMock.mockResolvedValue({ data: null, error: { message: "boom" } });
    const useCleanupRunLog = await loadHook();
    const { result } = renderHook(() => useCleanupRunLog(5, 60_000));
    await waitFor(() => expect(result.current.error).toBe("boom"));
    expect(result.current.entries).toEqual([]);
  });
});
