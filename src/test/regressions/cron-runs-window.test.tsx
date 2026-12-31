import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, fireEvent } from "@testing-library/react";
import { supabaseMock } from "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

vi.mock("@/hooks/useAuth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useAuth")>();
  return {
    ...actual,
    useAuth: () => ({ hasRole: (r: string) => r === "admin", user: { id: "u1" } }),
  };
});

vi.mock("@/hooks/useViewPreferences", () => ({
  useViewPreferences: () => ({ values: { status: "all" }, setValues: vi.fn(), restore: vi.fn() }),
}));

import { CronRunsTab } from "@/components/audit/CronRunsTab";

describe("CronRunsTab — janela de execuções", () => {
  beforeEach(() => {
    supabaseMock.rpc.mockClear();
  });

  it("permite escolher 24 h e recarrega os dados com _minutes=1440", async () => {
    renderWithProviders(<CronRunsTab />, { route: "/configuracoes" });

    await waitFor(() => {
      expect(supabaseMock.rpc).toHaveBeenCalledWith("get_cron_run_details", { _minutes: 60 });
    });
    expect(screen.queryByText(/Últimos 60 min/)).not.toBeNull();

    const select = screen.getByLabelText(/janela/i) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "1440" } });

    await waitFor(() => {
      expect(supabaseMock.rpc).toHaveBeenCalledWith("get_cron_run_details", { _minutes: 1440 });
    });
    expect(screen.getByText(/Últimos 24 h/)).toBeInTheDocument();
  });
});
