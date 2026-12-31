import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { HolidaysCard } from "@/components/ponto/HolidaysCard";

const state = vi.hoisted(() => ({
  rows: [] as unknown[],
  filters: [] as { column: string; value: string }[],
  reads: 0,
  op: "select" as "select" | "delete",
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  builder.select = () => {
    state.op = "select";
    return builder;
  };
  builder.gte = (column: string, value: string) => {
    state.filters.push({ column, value });
    return builder;
  };
  builder.lte = (column: string, value: string) => {
    state.filters.push({ column, value });
    return builder;
  };
  builder.eq = () => builder;
  builder.order = () => builder;
  builder.delete = () => {
    state.op = "delete";
    return builder;
  };
  builder.then = (resolve: (v: unknown) => unknown) => {
    if (state.op === "select") state.reads += 1;
    return Promise.resolve({ data: state.rows, error: null }).then(resolve);
  };
  return { supabase: { from: () => builder } };
});

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: { id: "u1" }, roles: ["admin"], hasRole: () => true, loading: false }),
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn(), useToast: () => ({ toast: vi.fn() }) }));

describe("E039 — recarregar feriados usa as mesmas datas", () => {
  beforeEach(() => {
    state.rows = [];
    state.filters = [];
    state.reads = 0;
    state.op = "select";
  });

  it("monta com uma única consulta", async () => {
    state.rows = [{ id: "h1", date: "2026-01-01", name: "Confraternização", scope: "nacional", is_working_day: false }];
    render(<HolidaysCard />);

    await screen.findByText("Confraternização");
    expect(state.reads).toBe(1);
    expect(state.filters.length).toBeGreaterThan(0);
    for (const f of state.filters) expect(f.value).not.toContain("#");
  });

  it("excluir um feriado recarrega com as mesmas datas, sem hack na data", async () => {
    state.rows = [{ id: "h1", date: "2026-01-01", name: "Confraternização", scope: "nacional", is_working_day: false }];
    render(<HolidaysCard />);
    await screen.findByText("Confraternização");

    const firstQuery = [...state.filters];
    state.rows = [];
    await act(async () => {
      await userEvent.click(screen.getByRole("button", { name: /Remover feriado Confraternização/i }));
    });

    await waitFor(() => expect(state.reads).toBe(2));
    expect(state.filters.slice(firstQuery.length)).toEqual(firstQuery);
    for (const f of state.filters) expect(f.value).not.toContain("#");
    await waitFor(() => expect(screen.queryByText("Confraternização")).not.toBeInTheDocument());
  });
});
