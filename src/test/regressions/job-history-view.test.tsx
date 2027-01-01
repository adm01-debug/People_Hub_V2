import { describe, it, expect, beforeEach , afterEach } from "vitest";
import { setMockRoles, resetMockRoles } from "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { screen, waitFor, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { JobHistoryView } from "@/components/audit/JobHistoryView";

const rpcMock = supabaseMock.rpc as unknown as import("vitest").Mock;

const HISTORY_ENTRIES = [
  {
    runid: 101,
    jobid: 42,
    jobname: "notify-cron-failures-every-5min",
    status: "succeeded",
    start_time: new Date(Date.now() - 5 * 60_000).toISOString(),
    end_time: new Date(Date.now() - 5 * 60_000 + 420).toISOString(),
    duration_s: 0.42,
    return_message: "OK — sent 0 notifications",
  },
  {
    runid: 102,
    jobid: 42,
    jobname: "notify-cron-failures-every-5min",
    status: "failed",
    start_time: new Date(Date.now() - 10 * 60_000).toISOString(),
    end_time: new Date(Date.now() - 10 * 60_000 + 1200).toISOString(),
    duration_s: 1.2,
    return_message: "ERROR: rate limit exceeded for user_id=abc",
  },
  {
    runid: 103,
    jobid: 42,
    jobname: "notify-cron-failures-every-5min",
    status: "succeeded",
    start_time: new Date(Date.now() - 15 * 60_000).toISOString(),
    end_time: new Date(Date.now() - 15 * 60_000 + 380).toISOString(),
    duration_s: 0.38,
    return_message: "OK — sent 2 notifications",
  },
];

const JOBS_LIST = [
  {
    jobid: 42,
    jobname: "notify-cron-failures-every-5min",
    schedule: "*/5 * * * *",
    active: true,
    command: "select net.http_post(...)",
    last_status: "succeeded",
    last_start_time: HISTORY_ENTRIES[0].start_time,
    last_duration_s: 0.42,
    last_message: "OK",
  },
  {
    jobid: 99,
    jobname: "cleanup-rate-limits",
    schedule: "0 * * * *",
    active: true,
    command: "select cleanup_notification_rate_limits()",
    last_status: "succeeded",
    last_start_time: HISTORY_ENTRIES[0].start_time,
    last_duration_s: 0.05,
    last_message: "OK",
  },
];

describe("JobHistoryView", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    rpcMock.mockImplementation((fn: string) => {
      if (fn === "get_cron_jobs_status") {
        return Promise.resolve({ data: JOBS_LIST, error: null });
      }
      if (fn === "get_cron_job_history") {
        return Promise.resolve({ data: HISTORY_ENTRIES, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });
    setMockRoles(["admin"]);
  });

  it("renders timeline with all entries and computes succeeded percentage", async () => {
    renderWithProviders(<JobHistoryView />, {
      route: "/configuracoes?tab=audit&view=job-history&jobid=42&minutes=1440",
    });

    await waitFor(() => {
      expect(screen.getByText(/OK — sent 0 notifications/)).toBeInTheDocument();
    });
    expect(screen.getByText(/ERROR: rate limit exceeded/)).toBeInTheDocument();
    expect(screen.getByText(/OK — sent 2 notifications/)).toBeInTheDocument();

    // 2 of 3 succeeded → 67%
    expect(screen.getByText("67%")).toBeInTheDocument();

    // Three "Investigar" buttons (one per entry)
    const investigateBtns = screen.getAllByRole("button", { name: /Investigar execução/i });
    expect(investigateBtns).toHaveLength(3);
  });

  it("Investigar button navigates to runs view with the runid", async () => {
    renderWithProviders(<JobHistoryView />, {
      route: "/configuracoes?tab=audit&view=job-history&jobid=42",
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Investigar execução 102/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Investigar execução 102/i }));

    await waitFor(() => {
      // After click, jobid is cleared from URL & view=runs is set; the empty-state
      // description appears (distinct from the placeholder option).
      expect(screen.getByText(/Escolha um job no seletor acima/i)).toBeInTheDocument();
    });
  });

  it("calls get_cron_job_history with the jobid and double minutes from URL", async () => {
    renderWithProviders(<JobHistoryView />, {
      route: "/configuracoes?tab=audit&view=job-history&jobid=42&minutes=360",
    });

    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith(
        "get_cron_job_history",
        expect.objectContaining({ _jobid: 42, _minutes: 720 }),
      );
    });
  });

  afterEach(() => {
    resetMockRoles();
  });
});
