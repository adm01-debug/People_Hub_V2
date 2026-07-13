import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor, fireEvent } from "@testing-library/react";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { AuditLogTab } from "@/components/audit/AuditLogTab";

vi.mock("@/hooks/useAuth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useAuth")>();
  return {
    ...actual,
    useAuth: () => ({ hasRole: (r: string) => r === "admin", user: { id: "u1" } }),
  };
});


function makeRows(n: number, total: number) {
  return Array.from({ length: n }, (_, i) => ({
    id: `id-${i}`,
    actor_id: "a1",
    actor_email: "a@x.com",
    actor_name: "Actor",
    action: "role_granted",
    target_table: "user_roles",
    target_id: null,
    target_user_id: null,
    target_user_name: null,
    target_user_email: null,
    old_data: null,
    new_data: null,
    created_at: new Date().toISOString(),
    total_count: total,
  }));
}

describe("AuditLogTab — reload + reset to page 1 on filter change", () => {
  beforeEach(() => {
    supabaseMock.rpc.mockReset();
    (supabaseMock.rpc as unknown as import("vitest").Mock).mockImplementation(() =>
      Promise.resolve({ data: makeRows(25, 200), error: null }),
    );

  });

  it("resets _offset to 0 when an audit filter changes after navigating pages", async () => {
    renderWithProviders(<AuditLogTab />, { route: "/configuracoes?tab=audit&auditPage=3" });

    await waitFor(() => {
      expect(supabaseMock.rpc).toHaveBeenCalled();
    });

    const calls1 = supabaseMock.rpc.mock.calls as unknown as Array<[string, Record<string, unknown>]>;
    const firstCall = calls1.find((c) => c[0] === "get_security_audit_log");
    expect(firstCall?.[1]?._offset).toBe(50);

    supabaseMock.rpc.mockClear();

    const select = screen.getByLabelText("Filtrar por ação") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "role_granted" } });

    await waitFor(() => {
      const calls2 = supabaseMock.rpc.mock.calls as unknown as Array<[string, Record<string, unknown>]>;
      const matching = calls2.filter(
        (c) => c[0] === "get_security_audit_log" && c[1]?._action === "role_granted",
      );
      expect(matching.length).toBeGreaterThan(0);
      // Last call must have been reset to offset 0 after filter change
      expect(matching[matching.length - 1]?.[1]?._offset).toBe(0);
    });
  });

  it("clicking Recarregar refetches with the same params", async () => {
    renderWithProviders(<AuditLogTab />, { route: "/configuracoes?tab=audit" });

    await waitFor(() => {
      expect(supabaseMock.rpc).toHaveBeenCalled();
    });

    supabaseMock.rpc.mockClear();

    const btn = screen.getByRole("button", { name: /recarregar auditoria/i });
    fireEvent.click(btn);

    await waitFor(() => {
      const calls = (supabaseMock.rpc.mock.calls as unknown as Array<[string, Record<string, unknown>]>).filter(
        (c) => c[0] === "get_security_audit_log",
      );
      expect(calls.length).toBeGreaterThanOrEqual(1);
      expect(calls[0]?.[1]?._offset).toBe(0);
    });
  });
});
