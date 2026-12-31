import "../mocks/supabase";

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SurveyCard } from "@/components/clima/SurveyCard";
import type { Survey } from "@/hooks/useClimate";

/**
 * Regressão CN-014 (E045): quando o sistema não sabe quantas pessoas deveriam
 * responder (totalProfiles === 0), o card NÃO pode exibir 100% de adesão.
 * Antes da correção, SurveysTab repassava `totalProfiles || respondent_count`,
 * o que fazia o denominador virar o próprio número de respondentes e o card
 * mostrar sempre 100%.
 */

function buildSurvey(overrides: Partial<Survey> = {}): Survey {
  return {
    id: "s-1",
    name: "Clima trimestral",
    description: null,
    start_date: "2099-01-01",
    end_date: "2099-12-31",
    status: "active",
    is_anonymous: true,
    survey_kind: "regular",
    recurrence: "none",
    created_by: null,
    created_at: "2099-01-01T00:00:00Z",
    parent_survey_id: null,
    sample_percent: 100,
    auto_recur: false,
    occurrence_number: 1,
    question_count: 5,
    response_count: 30,
    respondent_count: 3,
    ...overrides,
  } as Survey;
}

const noop = () => {};

function renderCard(totalProfiles: number, survey: Survey = buildSurvey()) {
  return render(
    <SurveyCard
      survey={survey}
      isAdmin={false}
      totalProfiles={totalProfiles}
      alreadyAnswered={false}
      onRespond={noop}
      onEditQuestions={noop}
      onActivate={noop}
      onClose={noop}
    />,
  );
}

describe("regressão: adesão sem base de pessoas", () => {
  it("com totalProfiles 0 e 3 respondentes não mostra 100%", () => {
    renderCard(0);

    expect(screen.queryByText("100%")).toBeNull();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("com totalProfiles 0 não inventa percentual com base nos respondentes", () => {
    renderCard(0, buildSurvey({ respondent_count: 7 }));

    expect(screen.queryByText("100%")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("com base conhecida calcula e exibe o percentual real", () => {
    renderCard(10, buildSurvey({ respondent_count: 3 }));

    expect(screen.getByText("30%")).toBeInTheDocument();
    expect(screen.queryByText("—")).toBeNull();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });
});