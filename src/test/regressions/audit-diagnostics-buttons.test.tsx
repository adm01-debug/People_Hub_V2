import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import type { CleanupExplainLogEntry } from "@/hooks/useCleanupDiagnostics";

const summaryState = vi.hoisted(() => ({
  value: {
    topRecipient: null as {
      recipient_id: string | null;
      recipient_name: string | null;
      recipient_email: string | null;
      total_hits: number;
      distinct_types: number;
      hit_rows: number;
    } | null,
    hourlyBuckets: [] as { hour: string; count: number }[],
    loading: false,
    error: null as string | null,
    isAdmin: true,
    reload: vi.fn(),
  },
}));

vi.mock("@/hooks/useRateLimitHitsSummary", () => ({
  useRateLimitHitsSummary: () => summaryState.value,
}));

import { RateLimitHitsSummaryCard } from "@/components/audit/RateLimitHitsSummaryCard";
import { ExplainHistoryCard } from "@/components/audit/cleanup-diagnostics/ExplainHistoryCard";

const ENTRY: CleanupExplainLogEntry = {
  id: "explain-1",
  created_at: "2026-01-05T12:00:00.000Z",
  target_table: "notification_rate_limit_hits",
  cutoff_used: "2026-01-04T12:00:00.000Z",
  plan_json: null,
  plan_text: "Index Scan using idx_hits_created_at on notification_rate_limit_hits",
  index_scan_used: true,
  total_cost: 12.5,
  actual_time_ms: 3.2,
  shared_buffers_hit: 100,
  shared_buffers_read: 4,
  triggered_by: "user-1",
  triggered_by_email: "admin@example.com",
};

describe("E061 - botoes de diagnostico (auditoria)", () => {
  beforeEach(() => {
    cleanup();
    summaryState.value = {
      topRecipient: null,
      hourlyBuckets: [],
      loading: false,
      error: null,
      isAdmin: true,
      reload: vi.fn(),
    };
  });

  it("nao exibe o botao de simular perfil inexistente no resumo de rate limit", () => {
    const onFilterRecipient = vi.fn();
    render(<RateLimitHitsSummaryCard onFilterRecipient={onFilterRecipient} />);

    expect(screen.queryByText(/Simular perfil inexistente/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /Simular perfil inexistente/i })).toBeNull();
    expect(screen.queryByText(/simulacao/i)).toBeNull();
    expect(screen.getByText("Sem hits nas últimas 24 horas.")).toBeTruthy();
  });

  it("clicar em Ver no historico de EXPLAIN abre a entrada uma unica vez", () => {
    const onOpenEntry = vi.fn();
    const explainLog = {
      entries: [ENTRY],
      loading: false,
      error: null,
      reload: vi.fn(),
      isAdmin: true,
    };

    render(
      <ExplainHistoryCard
        explainLog={explainLog}
        selected={[]}
        onToggleSelect={vi.fn()}
        onOpenCompare={vi.fn()}
        onOpenEntry={onOpenEntry}
      />,
    );

    const verButtons = screen.getAllByRole("button", { name: "Ver" });
    expect(verButtons).toHaveLength(1);

    fireEvent.click(verButtons[0]);

    expect(onOpenEntry).toHaveBeenCalledTimes(1);
    expect(onOpenEntry).toHaveBeenCalledWith(ENTRY);
  });
});