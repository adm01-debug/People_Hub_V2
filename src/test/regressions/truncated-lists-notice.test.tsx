import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

import { CltComplianceCard } from "@/components/ponto/CltComplianceCard";
import { CompensationAlertsHistoryCard } from "@/components/ponto/CompensationAlertsHistoryCard";
import { CleanupHealthCard } from "@/components/audit/CleanupHealthCard";
import type { TimeEntry } from "@/hooks/ponto/usePonto";

const state = vi.hoisted(() => ({
  alertRows: [] as Record<string, unknown>[],
  cleanupRows: [] as Record<string, unknown>[],
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { id: "u1" },
    roles: ["admin"],
    hasRole: () => true,
    loading: false,
  }),
}));

vi.mock("@/hooks/useViewPreferences", () => ({
  useViewPreferences: (_key: string, defaults: unknown) => ({
    values: defaults,
    setValues: () => undefined,
  }),
}));

vi.mock("@/components/ponto/CompensationAlertsUserDialog", () => ({
  CompensationAlertsUserDialog: () => null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const builder: Record<string, unknown> = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        gte: () => builder,
        eq: () => builder,
        in: () => builder,
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve({ data: state.alertRows, error: null }).then(resolve),
      };
      return builder;
    },
    rpc: (fn: string) => {
      if (fn === "get_cleanup_run_log") {
        return Promise.resolve({ data: state.cleanupRows, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
  },
}));

/** Dois dias com jornada > 6h e sem pausa: 2 violações por dia. */
function entriesWithoutBreak(days: number): TimeEntry[] {
  const out: TimeEntry[] = [];
  for (let d = 0; d < days; d++) {
    const day = String(d + 1).padStart(2, "0");
    const base = `2026-01-${day}T`;
    for (const [type, hour] of [
      ["check_in", "08:00:00"],
      ["check_out", "19:00:00"],
    ] as const) {
      out.push({
        id: `e-${day}-${type}`,
        user_id: "u1",
        type,
        entry_at: `${base}${hour}.000Z`,
        status: "approved",
        created_at: `${base}${hour}.000Z`,
        updated_at: `${base}${hour}.000Z`,
        device_info: null,
        location_latitude: null,
        location_longitude: null,
        notes: null,
        photo_url: null,
      });
    }
  }
  return out;
}

function alertRow(i: number) {
  return {
    id: `alert-${i}`,
    user_id: "u1",
    created_at: "2026-01-05T12:00:00.000Z",
    severity: "warning",
    notified: false,
    balance_min: -30,
    over_cap_min: 0,
    under_cap_min: 0,
    notes: null,
  };
}

function cleanupRow(i: number) {
  return {
    out_id: `run-${i}`,
    out_created_at: "2026-01-05T03:00:00.000Z",
    out_table_name: "time_entries",
    out_deleted_rows: 10,
    out_batches_run: 1,
    out_duration_ms: 500,
    out_triggered_by: null,
    out_triggered_by_email: null,
    out_triggered_by_name: null,
    out_notes: null,
  };
}

describe("E043 — avisar quando uma lista exibida foi cortada", () => {
  beforeEach(() => {
    state.alertRows = [];
    state.cleanupRows = [];
  });

  it("CLT: com mais de 8 violações exibe o aviso de quantas ficaram de fora", () => {
    // 5 dias sem pausa => 10 violações (2 por dia); a lista mostra 8.
    render(<CltComplianceCard entries={entriesWithoutBreak(5)} />);
    expect(screen.getByText(/\+2 outras violações/i)).toBeInTheDocument();
  });

  it("CLT: com exatamente 8 violações a lista não está cortada", () => {
    render(<CltComplianceCard entries={entriesWithoutBreak(4)} />);
    expect(screen.queryByText(/outras violações/i)).not.toBeInTheDocument();
  });

  it("Alertas de compensação: ao atingir o teto de 200 linhas avisa que a lista está cortada", async () => {
    state.alertRows = Array.from({ length: 200 }, (_, i) => alertRow(i));
    render(<CompensationAlertsHistoryCard />);
    await waitFor(() => expect(screen.getByText(/mostrando os 200 mais recentes/i)).toBeInTheDocument());
  });

  it("Alertas de compensação: abaixo do teto não avisa corte", async () => {
    state.alertRows = Array.from({ length: 199 }, (_, i) => alertRow(i));
    render(<CompensationAlertsHistoryCard />);
    await waitFor(() => expect(screen.getByText(/199 registros/)).toBeInTheDocument());
    expect(screen.queryByText(/mostrando os 200 mais recentes/i)).not.toBeInTheDocument();
  });

  it("Saúde da limpeza: a descrição informa que os totais são das últimas 100 execuções", async () => {
    state.cleanupRows = [cleanupRow(1)];
    render(<CleanupHealthCard />);
    await waitFor(() => expect(screen.getByText(/últimas 100 execuções/i)).toBeInTheDocument());
  });
});
