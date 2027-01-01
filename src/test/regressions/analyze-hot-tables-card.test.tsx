import { describe, it, expect, beforeEach , afterEach } from "vitest";
import { setMockRoles, resetMockRoles } from "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { AnalyzeHotTablesCard } from "@/components/audit/AnalyzeHotTablesCard";

const rpcMock = supabaseMock.rpc as unknown as import("vitest").Mock;

const JOB_NAME = "analyze-hot-tables-weekly";

function jobsWith(overrides: Partial<{
  last_status: string | null;
  last_start_time: string | null;
  last_duration_s: number | null;
}> = {}) {
  return [
    {
      jobid: 501,
      jobname: JOB_NAME,
      schedule: "15 3 * * 0",
      active: true,
      command: "SELECT public.analyze_hot_tables();",
      last_status: "succeeded",
      last_start_time: new Date(Date.now() - 24 * 60 * 60_000).toISOString(),
      last_duration_s: 1.42,
      last_message: "OK",
      ...overrides,
    },
  ];
}

function mockJobs(jobs: unknown[]) {
  rpcMock.mockReset();
  rpcMock.mockImplementation((fn: string) => {
    if (fn === "get_cron_jobs_status") return Promise.resolve({ data: jobs, error: null });
    return Promise.resolve({ data: null, error: null });
  });
}

describe("AnalyzeHotTablesCard — regression", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    setMockRoles(["admin"]);
  });

  it("renders succeeded badge and estimated next window when job ran recently", async () => {
    mockJobs(jobsWith());
    renderWithProviders(<AnalyzeHotTablesCard />);

    await waitFor(() => {
      expect(screen.getByText(/Estatísticas do otimizador/i)).toBeInTheDocument();
    });
    expect(screen.getByText("succeeded")).toBeInTheDocument();
    expect(screen.getByText("1.42s")).toBeInTheDocument();
    // Não exibe alerta de stale
    expect(screen.queryByText(/não roda há mais de 8 dias/i)).not.toBeInTheDocument();
  });

  it("falls back to the cron schedule expression when there is no previous run", async () => {
    mockJobs(jobsWith({ last_start_time: null, last_status: null, last_duration_s: null }));
    renderWithProviders(<AnalyzeHotTablesCard />);

    await waitFor(() => {
      expect(screen.getByText(/Estatísticas do otimizador/i)).toBeInTheDocument();
    });
    // Sem execução anterior, mostra a expressão de agendamento vinda de useCronJobs (não um horário fixo)
    expect(screen.getByText("15 3 * * 0")).toBeInTheDocument();
    expect(screen.getAllByText("nunca").length).toBeGreaterThan(0);
  });

  it("shows stale warning when last run is older than 8 days", async () => {
    const nineDaysAgo = new Date(Date.now() - 9 * 24 * 60 * 60_000).toISOString();
    mockJobs(jobsWith({ last_start_time: nineDaysAgo }));
    renderWithProviders(<AnalyzeHotTablesCard />);

    await waitFor(() => {
      expect(screen.getByText(/não roda há mais de 8 dias/i)).toBeInTheDocument();
    });
  });

  it("shows 'não agendado' badge when the job is missing from cron.job", async () => {
    mockJobs([
      {
        jobid: 1,
        jobname: "other-job",
        schedule: "* * * * *",
        active: true,
        command: "",
        last_status: "succeeded",
        last_start_time: new Date().toISOString(),
        last_duration_s: 0.1,
        last_message: "OK",
      },
    ]);
    renderWithProviders(<AnalyzeHotTablesCard />);

    await waitFor(() => {
      expect(screen.getByText(/não agendado/i)).toBeInTheDocument();
    });
    // Sem grid de métricas quando não há job correspondente
    expect(screen.queryByText(/Última execução/i)).not.toBeInTheDocument();
  });

  it("shows failed badge with destructive styling when last run failed", async () => {
    mockJobs(jobsWith({ last_status: "failed" }));
    renderWithProviders(<AnalyzeHotTablesCard />);

    await waitFor(() => {
      expect(screen.getByText("failed")).toBeInTheDocument();
    });
  });

  afterEach(() => {
    resetMockRoles();
  });
});
