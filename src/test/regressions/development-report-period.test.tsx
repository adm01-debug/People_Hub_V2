import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import RelatorioDesenvolvimento from "@/pages/RelatorioDesenvolvimento";

const state = vi.hoisted(() => ({
  enrollRows: [] as Record<string, unknown>[],
  actionRows: [] as Record<string, unknown>[],
  queries: [] as { table: string; or: string | null; limit: number | null }[],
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

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => () => undefined,
}));

vi.mock("@/hooks/useViewPreferences", () => ({
  useViewPreferences: (_key: string, defaults: unknown) => ({
    values: defaults,
    setValues: () => undefined,
    restore: () => undefined,
  }),
}));

vi.mock("@/components/layout/AppLayout", () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/integrations/supabase/client", () => {
  const makeBuilder = (table: string) => {
    const entry: { table: string; or: string | null; limit: number | null } = {
      table,
      or: null,
      limit: null,
    };
    state.queries.push(entry);
    const rows = () => (table === "training_enrollments" ? state.enrollRows : state.actionRows);
    const builder: Record<string, unknown> = {
      select: () => builder,
      order: () => builder,
      gte: () => builder,
      lte: () => builder,
      or: (expr: string) => {
        entry.or = expr;
        return builder;
      },
      limit: (n: number) => {
        entry.limit = n;
        return builder;
      },
      then: (resolve: (v: unknown) => unknown) =>
        Promise.resolve({ data: rows(), error: null }).then(resolve),
    };
    return builder;
  };
  return { supabase: { from: (table: string) => makeBuilder(table) } };
});

function enrollment(id: string, completedAt: string | null) {
  return {
    id,
    user_id: `u-${id}`,
    status: completedAt ? "completed" : "enrolled",
    enrolled_at: "2026-01-01T12:00:00.000Z",
    completed_at: completedAt,
    user: { id: `u-${id}`, full_name: `Pessoa ${id}`, department: "TI" },
  };
}

function action(id: string, completed: boolean, completedAt: string | null) {
  return {
    id,
    plan_id: `p-${id}`,
    completed,
    completed_at: completedAt,
    due_date: null,
    created_at: "2026-01-01T12:00:00.000Z",
    plan: {
      id: `p-${id}`,
      employee_id: `e-${id}`,
      employee: { id: `e-${id}`, full_name: `Colaborador ${id}`, department: "TI" },
    },
  };
}

function renderPage() {
  return render(
    <MemoryRouter>
      <RelatorioDesenvolvimento />
    </MemoryRouter>
  );
}

describe("Relatório de desenvolvimento — período aplicado na consulta", () => {
  beforeEach(() => {
    state.enrollRows = [];
    state.actionRows = [];
    state.queries = [];
  });

  it("filtra matrículas e ações concluídas pela data no banco", async () => {
    renderPage();
    await waitFor(() => expect(state.queries.length).toBeGreaterThanOrEqual(2));

    const enrollQuery = state.queries.find((q) => q.table === "training_enrollments");
    const actionQuery = state.queries.find((q) => q.table === "pdi_actions");
    expect(enrollQuery?.or).toContain("enrolled_at.gte.");
    expect(enrollQuery?.or).toContain("completed_at.lte.");
    expect(actionQuery?.or).toContain("completed.eq.false");
    expect(actionQuery?.or).toContain("completed_at.gte.");
    expect(enrollQuery?.limit).toBe(1000);
  });

  it("não avisa de corte quando as listas cabem no limite", async () => {
    state.enrollRows = [enrollment("1", "2026-01-02T12:00:00.000Z")];
    state.actionRows = [action("1", false, null)];
    renderPage();

    await waitFor(() => expect(screen.queryByText(/Painel de Desenvolvimento/)).toBeInTheDocument());
    await waitFor(() =>
      expect(screen.queryByText(/mais registros do que o relatório carrega/)).not.toBeInTheDocument()
    );
  });

  it("avisa quando uma consulta bate no teto de 1000 linhas", async () => {
    state.enrollRows = Array.from({ length: 1000 }, (_, i) =>
      enrollment(String(i), "2026-01-02T12:00:00.000Z")
    );
    renderPage();

    expect(
      await screen.findByText(/mais registros do que o relatório carrega/)
    ).toBeInTheDocument();
  });
});
