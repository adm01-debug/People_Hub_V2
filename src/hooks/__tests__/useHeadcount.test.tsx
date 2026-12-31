import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import { supabaseMock } from "@/test/mocks/supabase";
import { useHeadcountPorDepartamento } from "../useHeadcount";

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
}

describe("useHeadcountPorDepartamento", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("descarta departamento nulo e normaliza total nulo para zero", async () => {
    supabaseMock.from.mockReturnValueOnce({
      select: () => ({
        order: () =>
          Promise.resolve({
            data: [
              { departamento: "Vendas", total_colaboradores: 12 },
              { departamento: null, total_colaboradores: 3 },
              { departamento: "TI", total_colaboradores: null },
            ],
            error: null,
          }),
      }),
    });

    const { result } = renderHook(() => useHeadcountPorDepartamento(), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(supabaseMock.from).toHaveBeenCalledWith("v_headcount_por_departamento");
    expect(result.current.data).toEqual([
      { departamento: "Vendas", total_colaboradores: 12 },
      { departamento: "TI", total_colaboradores: 0 },
    ]);
  });

  it("propaga erro da view", async () => {
    supabaseMock.from.mockReturnValueOnce({
      select: () => ({
        order: () => Promise.resolve({ data: null, error: new Error("boom") }),
      }),
    });

    const { result } = renderHook(() => useHeadcountPorDepartamento(), {
      wrapper: wrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(new Error("boom"));
  });
});
