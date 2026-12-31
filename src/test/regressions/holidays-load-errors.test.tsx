import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { renderHook } from "@testing-library/react";

import { useHolidays } from "@/hooks/ponto/useHolidays";
import { HolidaysCard } from "@/components/ponto/HolidaysCard";

const state = vi.hoisted(() => ({
  error: null as { message: string } | null,
  rows: [] as unknown[],
  calls: 0,
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  builder.select = chain;
  builder.gte = chain;
  builder.lte = chain;
  builder.order = chain;
  builder.then = (resolve: (v: unknown) => unknown) => {
    state.calls += 1;
    return Promise.resolve({
      data: state.error ? null : state.rows,
      error: state.error,
    }).then(resolve);
  };
  return { supabase: { from: () => builder } };
});

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({
    user: { id: "u1" },
    roles: ["admin"],
    hasRole: () => true,
    loading: false,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn(), useToast: () => ({ toast: vi.fn() }) }));

describe("E038 — feriados que falham ao carregar não passam em silêncio", () => {
  beforeEach(() => {
    state.error = null;
    state.rows = [];
    state.calls = 0;
  });

  it("o hook expõe a mensagem do PostgrestError", async () => {
    state.error = { message: "permission denied for table holidays" };
    const { result } = renderHook(() => useHolidays("2026-01-01", "2026-12-31"));

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.error).toContain("permission denied");
    expect(result.current.holidays).toHaveLength(0);
    expect(result.current.loading).toBe(false);
  });

  it("o hook não acusa erro quando a consulta funciona", async () => {
    state.rows = [{ id: "h1", date: "2026-01-01", name: "Confraternização", scope: "nacional", is_working_day: false }];
    const { result } = renderHook(() => useHolidays("2026-01-01", "2026-12-31"));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.holidays).toHaveLength(1);
    expect(result.current.nonWorkingDates.has("2026-01-01")).toBe(true);
  });

  it("o card mostra o aviso e não a lista vazia quando falha", async () => {
    state.error = { message: "connection reset" };
    render(<HolidaysCard />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/Feriados não carregaram/i)).toBeInTheDocument();
    expect(screen.getByText(/connection reset/i)).toBeInTheDocument();
    expect(screen.queryByText(/Nenhum feriado registrado/i)).not.toBeInTheDocument();
  });
});
