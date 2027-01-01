/**
 * Regressão: a aba "Pilares" (/clima) precisa exibir a pontuação por pilar e
 * fator, mostrar estados vazios/sem pesquisa, ocultar células suprimidas pelo
 * k-anonimato (sem nenhum número de média na tela) e oferecer "Criar plano"
 * apenas para fator crítico visível.
 */
import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach } from "vitest";
import { waitFor, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithProviders } from "../utils/renderWithProviders";

const scoresMock = vi.hoisted(() => ({
  scores: { minN: 3, pillars: [] as unknown[], factors: [] as unknown[] },
  loading: false,
  error: null as string | null,
}));

const useScoresSpy = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useEngagement", () => ({
  useEngagementScores: (...args: unknown[]) => {
    useScoresSpy(...args);
    return scoresMock;
  },
}));

import { PillarsTab } from "@/components/clima/PillarsTab";
import type { Survey } from "@/hooks/useClimate";

function makeSurvey(overrides: Partial<Survey> & { id: string }): Survey {
  return {
    name: "Clima organizacional",
    description: null,
    start_date: "2026-01-05",
    end_date: "2026-01-20",
    is_anonymous: true,
    status: "closed",
    created_at: "2026-01-05T00:00:00.000Z",
    updated_at: "2026-01-05T00:00:00.000Z",
    created_by: null,
    survey_kind: "full",
    recurrence: "none",
    parent_survey_id: null,
    sample_percent: 100,
    auto_recur: false,
    last_generated_at: null,
    respondent_count: 0,
    response_count: 0,
    question_count: 3,
    ...overrides,
  } as unknown as Survey;
}

const SURVEY_ID = "aaaaaaaa-1111-4111-8111-111111111111";
const SURVEYS = [makeSurvey({ id: SURVEY_ID, status: "closed" })];

const PILLAR_OK = {
  pillar_id: "p1",
  pillar_code: "lideranca",
  pillar_name: "Liderança",
  color: "#123456",
  n: 12,
  score: 4.2,
  suppressed: false,
};

const PILLAR_LOW = {
  pillar_id: "p2",
  pillar_code: "bem-estar",
  pillar_name: "Bem-estar",
  color: "#654321",
  n: 10,
  score: 2.4,
  suppressed: false,
};

const PILLAR_SUPPRESSED = {
  pillar_id: "p3",
  pillar_code: "carreira",
  pillar_name: "Carreira",
  color: "#abcdef",
  n: 2,
  score: null,
  suppressed: true,
};

const FACTOR_OK = {
  factor_id: "f1",
  factor_code: "f1",
  factor_name: "Feedback",
  pillar_id: "p1",
  pillar_code: "lideranca",
  pillar_name: "Liderança",
  n: 12,
  score: 4.45,
  suppressed: false,
};

const FACTOR_CRITICAL = {
  factor_id: "f2",
  factor_code: "f2",
  factor_name: "Sobrecarga",
  pillar_id: "p2",
  pillar_code: "bem-estar",
  pillar_name: "Bem-estar",
  n: 10,
  score: 2.4,
  suppressed: false,
};

const FACTOR_SUPPRESSED = {
  factor_id: "f3",
  factor_code: "f3",
  factor_name: "Segurança",
  pillar_id: "p3",
  pillar_code: "carreira",
  pillar_name: "Carreira",
  n: 2,
  score: null,
  suppressed: true,
};

describe("PillarsTab (pontuação por pilar)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    scoresMock.scores = { minN: 3, pillars: [], factors: [] };
    scoresMock.loading = false;
    scoresMock.error = null;
  });

  it("mostra estado vazio quando não há pesquisa ativa ou encerrada", () => {
    const { container } = renderWithProviders(
      <PillarsTab surveys={[makeSurvey({ id: SURVEY_ID, status: "draft" })]} />,
    );
    expect(container.textContent).toContain(
      "Nenhuma pesquisa ativa ou encerrada para calcular pilares de engajamento.",
    );
    expect(useScoresSpy).toHaveBeenCalledWith(null);
  });

  it("mostra orientação quando a pesquisa não tem pilares vinculados", () => {
    renderWithProviders(<PillarsTab surveys={SURVEYS} />);
    expect(useScoresSpy).toHaveBeenCalledWith(SURVEY_ID);
    expect(screen.getByText("Pilares de engajamento")).toBeInTheDocument();
    expect(
      screen.getByText(/Nenhuma pergunta desta pesquisa está vinculada a um fator de engajamento/i),
    ).toBeInTheDocument();
    expect(screen.queryByText("Mapa de calor de fatores")).toBeNull();
  });

  it("exibe pilares, faixas, mapa de calor e oferece plano só para fator crítico visível", async () => {
    scoresMock.scores = {
      minN: 3,
      pillars: [PILLAR_OK, PILLAR_LOW],
      factors: [FACTOR_OK, FACTOR_CRITICAL],
    };
    const onCreatePlan = vi.fn();
    renderWithProviders(<PillarsTab surveys={SURVEYS} onCreatePlan={onCreatePlan} />);

    const lideranca = screen.getByRole("region", { name: "Pilar Liderança" });
    const bemEstar = screen.getByRole("region", { name: "Pilar Bem-estar" });
    expect(within(lideranca).getByText("Liderança")).toBeInTheDocument();
    expect(within(bemEstar).getByText("Bem-estar")).toBeInTheDocument();
    expect(within(lideranca).getByText("4.20")).toBeInTheDocument();
    expect(within(bemEstar).getByText("2.40")).toBeInTheDocument();
    expect(within(lideranca).getByText("Forte")).toBeInTheDocument();
    expect(within(bemEstar).getByText("Crítico")).toBeInTheDocument();
    expect(within(lideranca).getByText("12 respostas")).toBeInTheDocument();
    expect(within(bemEstar).getByText("10 respostas")).toBeInTheDocument();
    expect(screen.getByText(/Resultados com menos de 3 respostas ficam ocultos/i)).toBeInTheDocument();

    expect(screen.getByText("Mapa de calor de fatores")).toBeInTheDocument();
    const tabela = screen.getByRole("table", { name: /mapa de calor/i });
    expect(within(tabela).getAllByRole("rowheader").map((th) => th.textContent)).toEqual([
      "Liderança",
      "Bem-estar",
    ]);
    expect(within(tabela).getByText("Feedback")).toBeInTheDocument();
    expect(within(tabela).getByText("Sobrecarga")).toBeInTheDocument();
    expect(within(tabela).getByText("4.45")).toBeInTheDocument();
    expect(within(tabela).getByText("2.40")).toBeInTheDocument();

    const planButtons = screen.getAllByRole("button", { name: /criar plano/i });
    expect(planButtons).toHaveLength(1);
    await userEvent.click(planButtons[0]);
    await waitFor(() =>
      expect(onCreatePlan).toHaveBeenCalledWith(SURVEY_ID, FACTOR_CRITICAL.factor_id),
    );
  });

  it("não mostra números de média em célula suprimida (pilar, fator e mapa de calor)", () => {
    scoresMock.scores = {
      minN: 3,
      pillars: [PILLAR_SUPPRESSED],
      factors: [FACTOR_SUPPRESSED],
    };
    const onCreatePlan = vi.fn();
    const { container } = renderWithProviders(
      <PillarsTab surveys={SURVEYS} onCreatePlan={onCreatePlan} />,
    );

    const carreira = screen.getByRole("region", { name: "Pilar Carreira" });
    expect(within(carreira).getByText("Carreira")).toBeInTheDocument();
    expect(
      screen.getByText("Amostra insuficiente para exibir a média."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Crítico")).toBeNull();
    expect(screen.queryByText("Atenção")).toBeNull();
    expect(screen.queryByText(/criar plano/i)).toBeNull();
    // Pilar suprimido, fator suprimido e célula suprimida do mapa de calor.
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(screen.queryByText("4.20")).toBeNull();
    // Não há nenhum número de média na tela (as faixas de referência usam uma casa decimal).
    expect(container.textContent ?? "").not.toMatch(/\d+[.,]\d{2}/);
    expect(within(carreira).queryByText(/^\d+[.,]\d+$/)).toBeNull();
    // O mapa de calor também mostra a célula suprimida sem média.
    const heatmapCells = container.querySelectorAll("td [title]");
    expect(heatmapCells).toHaveLength(1);
    expect(heatmapCells[0].textContent).toContain("—");
    expect(heatmapCells[0].getAttribute("title")).toMatch(/suprimido/i);
  });

  it("exibe as células suprimidas sem número ao lado de uma célula com média", () => {
    scoresMock.scores = {
      minN: 3,
      pillars: [PILLAR_OK, PILLAR_SUPPRESSED],
      factors: [FACTOR_OK, FACTOR_SUPPRESSED],
    };
    const { container } = renderWithProviders(<PillarsTab surveys={SURVEYS} />);

    expect(screen.getByText("4.20")).toBeInTheDocument();
    expect(screen.getByText("Amostra insuficiente para exibir a média.")).toBeInTheDocument();
    // Pilar e fator suprimidos usam travessão; a célula suprimida do mapa também.
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(screen.queryByText("3.50")).toBeNull();
    expect(screen.queryByText("0.00")).toBeNull();
    const heatmapCells = container.querySelectorAll("td [title]");
    const suppressedCells = Array.from(heatmapCells).filter((cell) =>
      cell.textContent?.includes("—"),
    );
    expect(suppressedCells).toHaveLength(1);
  });

  it("exibe alerta acessível quando a carga dos pilares falha", () => {
    scoresMock.error = "servidor indisponível";
    renderWithProviders(<PillarsTab surveys={SURVEYS} />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Não foi possível carregar os pilares");
    expect(alert.textContent).toContain("servidor indisponível");
  });
});
