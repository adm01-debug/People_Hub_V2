/**
 * Regression (HK-007): o Dashboard engolia falhas das consultas principais.
 *
 * `fetchDashboardMain` dispara 10 consultas em `Promise.all` e nenhuma delas
 * lia `.error`. Quando a RLS, a rede ou uma permissão falhava, o Supabase
 * devolvia `data: null` e a tela renderizava KPIs zerados como se estivesse
 * tudo certo — o usuário via "0 feedbacks", "0 objetivos" sem saber que era
 * erro. Agora o hook expõe `mainError` + `reloadMain` e a página mostra um
 * aviso com botão de retry.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

const baseDashboardState = {
  loading: false,
  mainError: null as string | null,
  reloadMain: vi.fn(),
  kpis: {
    objectivesAvgProgress: 0,
    objectivesCount: 0,
    feedbacksMonth: 0,
    feedbacksMonthDelta: 0,
    oneOnOnesUpcoming: 0,
    oneOnOnesCompleted: 0,
    trainingsInProgress: 0,
    trainingsCompleted: 0,
    enps: null,
    evaluationsAvgScore: null,
    evaluationsPending: 0,
  },
  feedbackTrend: [],
  oneOnOneFreq: [],
  competencies: [] as Array<{ subject: string; score: number; fullMark: number }>,
  competenciesError: null,
  competenciesLoading: false,
  competenciesPeriod: 90,
  setCompetenciesPeriod: vi.fn(),
  reloadCompetencies: vi.fn(),
  objectivesBars: [],
  activities: [],
  upcoming: [],
  reload: vi.fn(),
};

const mockState = { ...baseDashboardState };

vi.mock("@/hooks/useDashboard", () => ({
  useDashboard: () => mockState,
}));

vi.mock("@/components/dashboard/PinnedShortcuts", () => ({
  PinnedShortcuts: () => null,
}));

import { Dashboard } from "@/pages/Dashboard";

describe("Dashboard main error regression (HK-007)", () => {
  beforeEach(() => {
    Object.assign(mockState, { ...baseDashboardState, reloadMain: vi.fn() });
  });

  it("exibe aviso com botão de retry quando as consultas principais falham", async () => {
    Object.assign(mockState, {
      ...baseDashboardState,
      mainError: "Falha ao carregar o painel",
      reloadMain: vi.fn(),
    });

    renderWithProviders(<Dashboard />);

    expect(
      await screen.findByText(/Não conseguimos carregar os indicadores do painel/i),
    ).toBeInTheDocument();

    const retry = await screen.findByRole("button", { name: /Tentar carregar os indicadores/i });
    await userEvent.click(retry);
    expect(mockState.reloadMain).toHaveBeenCalledTimes(1);
  });

  it("não exibe o aviso quando as consultas principais funcionam", async () => {
    renderWithProviders(<Dashboard />);

    await screen.findByRole("heading", { name: /Dashboard/i, level: 1 });

    expect(
      screen.queryByText(/Não conseguimos carregar os indicadores do painel/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Tentar carregar os indicadores/i }),
    ).not.toBeInTheDocument();
    expect(mockState.reloadMain).not.toHaveBeenCalled();
  });
});