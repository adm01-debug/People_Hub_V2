import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import { supabaseMock } from "@/test/mocks/supabase";
import { useEngagementScores } from "../useEngagement";

type RpcMock = {
  mockResolvedValueOnce: (v: unknown) => void;
  mockResolvedValue: (v: unknown) => void;
};

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
}

describe("useEngagementScores", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (supabaseMock.rpc as unknown as RpcMock).mockResolvedValue({ data: [], error: null });
  });

  it("permanece desabilitado sem surveyId", () => {
    const { result } = renderHook(() => useEngagementScores(null), { wrapper: wrapper() });
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.scores).toEqual({ minN: 3, pillars: [], factors: [] });
    expect(supabaseMock.rpc).not.toHaveBeenCalled();
  });

  it("mapeia pilares e fatores do retorno da RPC", async () => {
    (supabaseMock.rpc as unknown as RpcMock).mockResolvedValueOnce({
      data: {
        min_n: 3,
        pillars: [
          {
            pillar_id: "p1",
            pillar_code: "lideranca",
            pillar_name: "Liderança",
            color: "#123456",
            n: 10,
            score: 4.25,
            suppressed: false,
          },
          {
            pillar_id: "p2",
            pillar_code: "bem-estar",
            pillar_name: "Bem-estar",
            color: null,
            n: 2,
            score: null,
            suppressed: true,
          },
        ],
        factors: [
          {
            factor_id: "f1",
            factor_code: "f1",
            factor_name: "Feedback",
            pillar_id: "p1",
            pillar_code: "lideranca",
            pillar_name: "Liderança",
            n: 10,
            score: 4.5,
            suppressed: false,
          },
          {
            factor_id: "f2",
            factor_code: "f2",
            factor_name: "Sobrecarga",
            pillar_id: "p2",
            pillar_code: "bem-estar",
            pillar_name: "Bem-estar",
            n: 2,
            score: null,
            suppressed: true,
          },
        ],
      },
      error: null,
    });

    const { result } = renderHook(() => useEngagementScores("s1"), { wrapper: wrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(supabaseMock.rpc).toHaveBeenCalledWith("get_engagement_scores", { _survey_id: "s1" });
    expect(result.current.error).toBeNull();
    expect(result.current.scores.minN).toBe(3);
    expect(result.current.scores.pillars).toEqual([
      {
        pillar_id: "p1",
        pillar_code: "lideranca",
        pillar_name: "Liderança",
        color: "#123456",
        n: 10,
        score: 4.25,
        suppressed: false,
      },
      {
        pillar_id: "p2",
        pillar_code: "bem-estar",
        pillar_name: "Bem-estar",
        color: null,
        n: 2,
        score: null,
        suppressed: true,
      },
    ]);
    expect(result.current.scores.factors).toEqual([
      {
        factor_id: "f1",
        factor_code: "f1",
        factor_name: "Feedback",
        pillar_id: "p1",
        pillar_code: "lideranca",
        pillar_name: "Liderança",
        n: 10,
        score: 4.5,
        suppressed: false,
      },
      {
        factor_id: "f2",
        factor_code: "f2",
        factor_name: "Sobrecarga",
        pillar_id: "p2",
        pillar_code: "bem-estar",
        pillar_name: "Bem-estar",
        n: 2,
        score: null,
        suppressed: true,
      },
    ]);
  });

  it("célula com score nulo ou sinalizada pelo servidor fica suprimida, mesmo com n suficiente", async () => {
    (supabaseMock.rpc as unknown as RpcMock).mockResolvedValueOnce({
      data: {
        min_n: 3,
        pillars: [
          {
            pillar_id: "p1",
            pillar_code: "p1",
            pillar_name: "Pilar 1",
            color: "#111111",
            n: 8,
            score: 4.1,
            suppressed: true,
          },
        ],
        factors: [
          {
            factor_id: "f1",
            factor_code: "f1",
            factor_name: "Fator 1",
            pillar_id: "p1",
            pillar_code: "p1",
            pillar_name: "Pilar 1",
            n: 8,
            score: null,
          },
        ],
      },
      error: null,
    });

    const { result } = renderHook(() => useEngagementScores("s2"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.scores.pillars[0]).toMatchObject({ n: 8, score: 4.1, suppressed: true });
    expect(result.current.scores.factors[0]).toMatchObject({ n: 8, score: null, suppressed: true });
  });

  it("tolera campos ausentes ou malformados no retorno da RPC", async () => {
    (supabaseMock.rpc as unknown as RpcMock).mockResolvedValueOnce({
      data: { pillars: [{ pillar_id: "p1" }], factors: [{ factor_id: "f1", score: "4.0", n: "x" }] },
      error: null,
    });

    const { result } = renderHook(() => useEngagementScores("s3"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.scores.minN).toBe(3);
    expect(result.current.scores.pillars).toEqual([
      {
        pillar_id: "p1",
        pillar_code: "",
        pillar_name: "",
        color: null,
        n: 0,
        score: null,
        suppressed: true,
      },
    ]);
    expect(result.current.scores.factors).toEqual([
      {
        factor_id: "f1",
        factor_code: "",
        factor_name: "",
        pillar_id: "",
        pillar_code: "",
        pillar_name: "",
        n: 0,
        score: null,
        suppressed: true,
      },
    ]);
  });

  it("expoe a mensagem de erro quando a RPC falha", async () => {
    (supabaseMock.rpc as unknown as RpcMock).mockResolvedValueOnce({
      data: null,
      error: new Error("falha ao calcular scores"),
    });

    const { result } = renderHook(() => useEngagementScores("s4"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe("falha ao calcular scores");
    expect(result.current.scores).toEqual({ minN: 3, pillars: [], factors: [] });
  });
});
