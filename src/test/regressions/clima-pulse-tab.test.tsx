/**
 * Regressão: a aba "Pesquisa contínua" (/clima) precisa mostrar a série de
 * pulso com sua linha do tempo, exibir o estado vazio quando não há série e
 * disparar `generatePulseOccurrence` no botão de nova rodada.
 */
import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect, vi, beforeEach } from "vitest";
import { waitFor, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { renderWithProviders } from "../utils/renderWithProviders";

const pulseTrendMock = vi.hoisted(() => ({
  points: [] as unknown[],
  hasData: false,
  loading: false,
  error: null as string | null,
}));

const usePulseTrendSpy = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/usePulseTrend", () => ({
  usePulseTrend: (...args: unknown[]) => {
    usePulseTrendSpy(...args);
    return pulseTrendMock;
  },
}));

const taxonomyMock = vi.hoisted(() => ({
  factors: [] as { id: string; name: string }[],
}));

vi.mock("@/hooks/useEngagement", () => ({
  useEngagementTaxonomy: () => ({
    pillars: [],
    factors: taxonomyMock.factors,
    loading: false,
    error: null,
  }),
}));

// O gráfico usa Recharts + ResponsiveContainer, que mede o DOM (zero no jsdom).
vi.mock("@/components/charts/PulseTrendChart", () => ({
  PulseTrendChart: ({ data }: { data: { label: string; score: number | null }[] }) => (
    <div data-testid="pulse-chart">
      {data.map((d) => (
        <span key={d.label}>
          {d.label}:{d.score ?? "oculto"}
        </span>
      ))}
    </div>
  ),
}));

import { PulseSurveysTab } from "@/components/clima/PulseSurveysTab";
import type { Survey } from "@/hooks/useClimate";

function makePulse(overrides: Partial<Survey> & { id: string; occurrence_number: number }): Survey {
  return {
    name: "Pulso de engajamento",
    description: null,
    start_date: "2026-01-05",
    end_date: "2026-01-11",
    is_anonymous: true,
    status: "closed",
    created_at: "2026-01-05T00:00:00.000Z",
    updated_at: "2026-01-05T00:00:00.000Z",
    created_by: null,
    survey_kind: "pulse",
    recurrence: "monthly",
    parent_survey_id: null,
    sample_percent: 100,
    auto_recur: true,
    last_generated_at: null,
    respondent_count: 0,
    response_count: 0,
    question_count: 3,
    ...overrides,
  } as unknown as Survey;
}

const ROOT_ID = "aaaaaaaa-1111-4111-8111-111111111111";

const SERIES = [
  makePulse({ id: ROOT_ID, occurrence_number: 1, start_date: "2026-01-05", end_date: "2026-01-11" }),
  makePulse({
    id: "bbbbbbbb-1111-4111-8111-111111111111",
    occurrence_number: 2,
    parent_survey_id: ROOT_ID,
    start_date: "2026-02-02",
    end_date: "2026-02-08",
    status: "active",
  }),
];

describe("E2E: aba Pesquisa contínua", () => {
  beforeEach(() => {
    usePulseTrendSpy.mockClear();
    taxonomyMock.factors = [];
    pulseTrendMock.points = [
      {
        surveyId: ROOT_ID,
        surveyName: "Pulso de engajamento",
        seriesRoot: ROOT_ID,
        occurrenceNumber: 1,
        startDate: "2026-01-05",
        endDate: "2026-01-11",
        respondents: 12,
        score: 3.9,
        suppressed: false,
      },
      {
        surveyId: "bbbbbbbb-1111-4111-8111-111111111111",
        surveyName: "Pulso de engajamento",
        seriesRoot: ROOT_ID,
        occurrenceNumber: 2,
        startDate: "2026-02-02",
        endDate: "2026-02-08",
        respondents: 2,
        score: null,
        suppressed: true,
      },
    ];
    pulseTrendMock.hasData = true;
  });

  it("mostra estado vazio quando não existe pesquisa de pulso", () => {
    const { container } = renderWithProviders(<PulseSurveysTab surveys={[]} />);
    const text = container.textContent ?? "";
    expect(text).toContain("Nenhuma pesquisa de pulso ainda");
    expect(container.querySelector("table")).toBeNull();
  });

  it("lista as rodadas da série e respeita o k-anonimato no gráfico", async () => {
    const { container } = renderWithProviders(<PulseSurveysTab surveys={SERIES} />);

    const text = container.textContent ?? "";
    expect(text).toContain("Rodadas desta série");
    // Duas ocorrências na timeline.
    expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(text).toContain("#1");
    expect(text).toContain("#2");
    expect(text).toContain("Em andamento");
    // Score suprimido (menos de 3 respostas) não vaza a média.
    const chart = await screen.findByTestId("pulse-chart");
    expect(chart.textContent).toContain("#2:oculto");
    expect(chart.textContent).toContain("#1:3.9");
  });

  it("dispara generatePulseOccurrence com a última ocorrência da série", async () => {
    const onGenerateNext = vi.fn().mockResolvedValue("nova-rodada-id");
    renderWithProviders(<PulseSurveysTab surveys={SERIES} onGenerateNext={onGenerateNext} />);

    const button = await screen.findByRole("button", { name: /gerar próxima rodada/i });
    await userEvent.click(button);

    await waitFor(() => expect(onGenerateNext).toHaveBeenCalledTimes(1));
    expect(onGenerateNext).toHaveBeenCalledWith(
      "bbbbbbbb-1111-4111-8111-111111111111",
    );
  });

  it("oculta o seletor de fator quando não há fatores cadastrados", () => {
    renderWithProviders(<PulseSurveysTab surveys={SERIES} />);
    expect(screen.queryByRole("combobox", { name: /selecionar fator/i })).toBeNull();
    expect(usePulseTrendSpy).toHaveBeenLastCalledWith(12, null);
  });

  it("trocar de fator consulta a tendência com o fator escolhido", async () => {
    taxonomyMock.factors = [
      { id: "f-lideranca", name: "Liderança" },
      { id: "f-reconhecimento", name: "Reconhecimento" },
    ];
    renderWithProviders(<PulseSurveysTab surveys={SERIES} />);

    const select = await screen.findByRole("combobox", { name: /selecionar fator/i });
    expect(select).toHaveTextContent("Média geral");
    expect(usePulseTrendSpy).toHaveBeenLastCalledWith(12, null);

    await userEvent.selectOptions(select, "f-lideranca");
    await waitFor(() => expect(usePulseTrendSpy).toHaveBeenLastCalledWith(12, "f-lideranca"));

    await userEvent.selectOptions(select, "");
    await waitFor(() => expect(usePulseTrendSpy).toHaveBeenLastCalledWith(12, null));
  });

  it("não oferece o botão de nova rodada para quem não é admin", () => {
    renderWithProviders(<PulseSurveysTab surveys={SERIES} />);
    expect(screen.queryByRole("button", { name: /gerar próxima rodada/i })).toBeNull();
  });
});
