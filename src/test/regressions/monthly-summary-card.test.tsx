/**
 * Regressao E083: o cartao "Resumo do mes" na visao geral do Clima chama
 * generate("monthly_summary", period) apenas no clique (D23=A), mostra o
 * resultado com recomendacoes por prioridade, o aviso de amostra insuficiente
 * e a mensagem de erro.
 */
import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithProviders } from "../utils/renderWithProviders";

const generateMock = vi.hoisted(() => vi.fn());
const resetMock = vi.hoisted(() => vi.fn());
const toastSuccessMock = vi.hoisted(() => vi.fn());

const insightState = vi.hoisted(() => ({
  result: null as import("@/hooks/useEngagementInsights").EngagementInsightResult | null,
  loading: false,
  error: null as string | null,
}));

vi.mock("sonner", () => ({
  toast: { success: toastSuccessMock, error: vi.fn() },
}));

vi.mock("@/hooks/useEngagementInsights", () => ({
  INSIGHT_MIN_N: 3,
  useDefaultPeriod: () => ({ start: "2026-01-01", end: "2026-06-30" }),
  toIsoDate: (d: Date) => "2026-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"),
  useGenerateInsight: () => ({
    generate: generateMock,
    reset: resetMock,
    result: insightState.result,
    loading: insightState.loading,
    error: insightState.error,
  }),
}));

import { MonthlySummaryCard } from "@/components/clima/MonthlySummaryCard";

const PERIOD_30 = { start: "2026-01-01", end: "2026-06-30" };

describe("E083 - cartao Resumo do mes (Clima)", () => {
  beforeEach(() => {
    cleanup();
    generateMock.mockReset();
    resetMock.mockReset();
    toastSuccessMock.mockReset();
    insightState.result = null;
    insightState.loading = false;
    insightState.error = null;
  });

  it("so chama generate no clique, com monthly_summary e o periodo do seletor", async () => {
    generateMock.mockResolvedValue({
      kind: "monthly_summary",
      payload: { headline: "Resumo", teams: [], recommendations: [] },
      model: "gpt-test",
      persisted: true,
    });
    renderWithProviders(<MonthlySummaryCard />);

    expect(generateMock).not.toHaveBeenCalled();
    expect(screen.getByText("Resumo do m\u00eas")).toBeTruthy();
    expect(screen.getByText(/Per\u00edodo enviado: 01\/01\/2026 a 30\/06\/2026/)).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Gerar resumo" }));

    await waitFor(() => expect(generateMock).toHaveBeenCalledTimes(1));
    expect(generateMock).toHaveBeenCalledWith("monthly_summary", PERIOD_30);
    expect(resetMock).toHaveBeenCalled();
    expect(toastSuccessMock).toHaveBeenCalled();
  });

  it("mostra aviso de amostra insuficiente quando a resposta e sem_amostra", async () => {
    generateMock.mockResolvedValue({
      kind: "monthly_summary",
      payload: { nota: "sem_amostra" },
      model: null,
      persisted: false,
    });
    renderWithProviders(<MonthlySummaryCard />);

    await userEvent.click(screen.getByRole("button", { name: "Gerar resumo" }));

    await waitFor(() => expect(generateMock).toHaveBeenCalled());
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it("exibe o estado vazio de amostra insuficiente", () => {
    insightState.result = {
      kind: "monthly_summary",
      payload: { nota: "sem_amostra" },
      model: null,
      persisted: false,
    };
    renderWithProviders(<MonthlySummaryCard />);

    expect(screen.getByText("Amostra insuficiente no per\u00edodo")).toBeTruthy();
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it("exibe a mensagem de erro", () => {
    insightState.error = "Muitas solicita\u00e7\u00f5es, tente novamente.";
    renderWithProviders(<MonthlySummaryCard />);

    expect(screen.getByRole("alert").textContent).toContain("Muitas solicita");
  });

  it("mostra headline, equipes, recomendacoes ordenadas por prioridade e modelo", () => {
    insightState.result = {
      kind: "monthly_summary",
      payload: {
        headline: "Engajamento est\u00e1vel",
        teams: [{ department_name: "Comercial", diagnosis: "Queda na dedica\u00e7\u00e3o" }],
        recommendations: [
          { priority: 2, action: "A\u00e7\u00e3o secund\u00e1ria", rationale: "Motivo B" },
          { priority: 1, action: "A\u00e7\u00e3o priorit\u00e1ria", rationale: "Motivo A" },
        ],
      },
      model: "gpt-test",
      persisted: true,
    };
    renderWithProviders(<MonthlySummaryCard />);

    expect(screen.getByText("Engajamento est\u00e1vel")).toBeTruthy();
    expect(screen.getByText("Comercial")).toBeTruthy();
    expect(screen.getByText(/modelo gpt-test/)).toBeTruthy();
    const items = screen.getAllByRole("listitem").map((el) => el.textContent ?? "");
    const first = items.findIndex((t) => t.includes("A\u00e7\u00e3o priorit\u00e1ria"));
    const second = items.findIndex((t) => t.includes("A\u00e7\u00e3o secund\u00e1ria"));
    expect(first).toBeGreaterThanOrEqual(0);
    expect(second).toBeGreaterThan(first);
  });

  it("oculta o seletor de periodo e usa a janela do mes corrente quando showPeriodSelect e false", async () => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const firstDay = `01/${mm}/2026`;
    const today = `${dd}/${mm}/2026`;
    generateMock.mockResolvedValue({
      kind: "monthly_summary",
      payload: { headline: "Resumo", teams: [], recommendations: [] },
      model: null,
      persisted: true,
    });
    renderWithProviders(<MonthlySummaryCard showPeriodSelect={false} />);
    expect(screen.queryByLabelText("Per\u00edodo analisado")).toBeNull();
    const periodText = `Per\u00edodo enviado: ${firstDay} a ${today}`;
    expect(
      screen.getByText((_c, el) => (el?.tagName ?? "") === "P" && (el?.textContent ?? "").replace(/\s+/g, " ").trim() === periodText),
    ).toBeTruthy();

    await userEvent.click(screen.getByRole("button", { name: "Gerar resumo" }));
    await waitFor(() => expect(generateMock).toHaveBeenCalledTimes(1));
    expect(generateMock).toHaveBeenCalledWith("monthly_summary", { start: `2026-${mm}-01`, end: `2026-${mm}-${dd}` });
  });
});
