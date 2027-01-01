import { describe, it, expect, beforeEach , afterEach } from "vitest";
import { setMockRoles, resetMockRoles } from "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { DbStorageCard } from "@/components/audit/DbStorageCard";

const rpcMock = supabaseMock.rpc as unknown as import("vitest").Mock;

function mockStorage(rows: unknown[] | null, error: { message: string } | null = null) {
  rpcMock.mockReset();
  rpcMock.mockImplementation((fn: string) => {
    if (fn === "get_db_storage_stats") return Promise.resolve({ data: rows, error });
    return Promise.resolve({ data: null, error: null });
  });
}

describe("DbStorageCard — regression", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    setMockRoles(["admin"]);
  });

  it("shows empty state when no tables are returned", async () => {
    mockStorage([]);
    renderWithProviders(<DbStorageCard />);
    await waitFor(() => {
      expect(screen.getByText(/Sem dados de armazenamento/i)).toBeInTheDocument();
    });
    expect(screen.getByText("0")).toBeInTheDocument(); // tabelas monitoradas
  });

  it("renders db size, top-10 percentage and per-table proportion", async () => {
    mockStorage([
      {
        out_db_size_bytes: "10000000",
        out_db_size_pretty: "10 MB",
        out_table_name: "notifications",
        out_total_bytes: "4000000",
        out_table_bytes: "3000000",
        out_indexes_bytes: "800000",
        out_toast_bytes: "200000",
        out_total_pretty: "4 MB",
        out_row_estimate: "1500",
      },
      {
        out_db_size_bytes: "10000000",
        out_db_size_pretty: "10 MB",
        out_table_name: "time_entries",
        out_total_bytes: "1000000",
        out_table_bytes: "700000",
        out_indexes_bytes: "250000",
        out_toast_bytes: "50000",
        out_total_pretty: "1 MB",
        out_row_estimate: "500",
      },
    ]);
    renderWithProviders(<DbStorageCard />);

    await waitFor(() => {
      expect(screen.getByText("notifications")).toBeInTheDocument();
    });

    // Tamanho do banco
    expect(screen.getAllByText("10 MB").length).toBeGreaterThanOrEqual(1);
    // Top-10 = (4M + 1M) / 10M = 50.0%
    expect(screen.getByText("50.0%")).toBeInTheDocument();
    // 2 tabelas monitoradas
    expect(screen.getByText("2")).toBeInTheDocument();
    // Proporção por linha: 40.0% e 10.0%
    expect(screen.getByText("40.0%")).toBeInTheDocument();
    expect(screen.getByText("10.0%")).toBeInTheDocument();
  });

  it("shows error message when RPC fails", async () => {
    mockStorage(null, { message: "denied" });
    renderWithProviders(<DbStorageCard />);
    await waitFor(() => {
      expect(screen.getByText(/Erro ao carregar: denied/i)).toBeInTheDocument();
    });
  });

  afterEach(() => {
    resetMockRoles();
  });
});
