import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const invoke = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

vi.mock("@/hooks/ponto/useHolidays", () => ({
  useHolidays: () => ({ nonWorkingDates: [] as string[], error: null, reload: vi.fn() }),
}));

vi.mock("@/hooks/ponto/useAbsences", () => ({
  useAbsences: () => ({ approvedDates: [] as string[] }),
}));

vi.mock("@/hooks/ponto/useShiftConfig", () => ({
  useShiftConfig: () => ({ config: { workMinutesPerDay: 480 } }),
}));

vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));

import { AiInsightsCard } from "@/components/ponto/AiInsightsCard";

const INSIGHT = {
  overall: "atencao",
  summary_line: "Saldo negativo de 2h no período.",
  insights: [{ title: "Horas extras", detail: "Você acumulou 3h extras.", severity: "atencao" }],
  recommendations: ["Compense até sexta."],
};

const ENTRIES = [{ date: "2026-01-05", minutes: 480 }] as never;

function renderCard(qc: QueryClient) {
  return render(
    <QueryClientProvider client={qc}>
      <AiInsightsCard entries={ENTRIES} />
    </QueryClientProvider>,
  );
}

describe("E089 - última análise de IA do ponto reaproveitada na sessão", () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it("gera, desmonta e remonta sem nova chamada a ponto-insights", async () => {
    invoke.mockResolvedValue({ data: INSIGHT, error: null });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const first = renderCard(qc);
    fireEvent.click(screen.getByRole("button", { name: /Gerar insights/ }));
    await waitFor(() => expect(screen.getByText(INSIGHT.summary_line)).toBeTruthy());
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith("ponto-insights", expect.any(Object));
    cleanup();
    first.unmount();

    renderCard(qc);
    expect(screen.getByText(INSIGHT.summary_line)).toBeTruthy();
    expect(screen.getByText("Compense até sexta.")).toBeTruthy();
    expect(invoke).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it("gerar novamente substitui o valor guardado", async () => {
    invoke.mockResolvedValue({ data: INSIGHT, error: null });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    renderCard(qc);
    fireEvent.click(screen.getByRole("button", { name: /Gerar insights/ }));
    await waitFor(() => expect(screen.getByText(INSIGHT.summary_line)).toBeTruthy());

    const updated = { ...INSIGHT, summary_line: "Saldo positivo atualizado." };
    invoke.mockResolvedValue({ data: updated, error: null });
    fireEvent.click(screen.getByRole("button", { name: /Analisar novamente/ }));
    await waitFor(() => expect(screen.getByText(updated.summary_line)).toBeTruthy());
    cleanup();

    renderCard(qc);
    expect(screen.getByText(updated.summary_line)).toBeTruthy();
    expect(invoke).toHaveBeenCalledTimes(2);
    cleanup();
  });
});
