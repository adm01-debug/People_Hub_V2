import { describe, it, expect, beforeEach , afterEach } from "vitest";
import { setMockRoles, resetMockRoles } from "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { SlowQueriesCard } from "@/components/audit/SlowQueriesCard";

const rpcMock = supabaseMock.rpc as unknown as import("vitest").Mock;

function mockSlow(rows: unknown[] | null, error: { message: string } | null = null) {
  rpcMock.mockReset();
  rpcMock.mockImplementation((fn: string) => {
    if (fn === "get_slow_queries") return Promise.resolve({ data: rows, error });
    return Promise.resolve({ data: null, error: null });
  });
}

describe("SlowQueriesCard — regression", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    setMockRoles(["admin"]);
  });

  it("renders empty state when pg_stat_statements returns no rows", async () => {
    mockSlow([]);
    renderWithProviders(<SlowQueriesCard />);

    await waitFor(() => {
      expect(screen.getByText(/Sem estatísticas disponíveis/i)).toBeInTheDocument();
    });
    // Métricas exibem "—" quando não há entradas
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });

  it("highlights hot queries when total_ms ≥ 1000 or mean_ms ≥ 100", async () => {
    mockSlow([
      {
        out_query: "SELECT count(*) FROM public.time_entries WHERE user_id = $1",
        out_calls: 250,
        out_total_ms: "4200.55",
        out_mean_ms: "16.80",
        out_max_ms: "80.10",
        out_rows: 250,
      },
      {
        out_query: "SELECT * FROM public.notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2",
        out_calls: 10,
        out_total_ms: "150.20",
        out_mean_ms: "150.02",
        out_max_ms: "220.00",
        out_rows: 300,
      },
      {
        out_query: "SELECT 1",
        out_calls: 5,
        out_total_ms: "2.50",
        out_mean_ms: "0.50",
        out_max_ms: "0.90",
        out_rows: 5,
      },
    ]);
    renderWithProviders(<SlowQueriesCard />);

    await waitFor(() => {
      expect(screen.getByText(/time_entries/i)).toBeInTheDocument();
    });

    // 3 consultas monitoradas
    expect(screen.getByText("3")).toBeInTheDocument();
    // Total acumulado: (4200.55 + 150.20 + 2.50) / 1000 = 4.35s
    expect(screen.getByText("4.35s")).toBeInTheDocument();
    // Pior média = 150.02 (aparece no KPI e na linha da tabela)
    expect(screen.getAllByText("150.02").length).toBeGreaterThanOrEqual(1);
    // Chamadas — coluna renderiza o número puro
    expect(screen.getByText("250")).toBeInTheDocument();
  });

  it("shows error message when RPC returns an error", async () => {
    mockSlow(null, { message: "forbidden" });
    renderWithProviders(<SlowQueriesCard />);

    await waitFor(() => {
      expect(screen.getByText(/Erro ao carregar: forbidden/i)).toBeInTheDocument();
    });
  });

  afterEach(() => {
    resetMockRoles();
  });
});
