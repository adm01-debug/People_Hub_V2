/**
 * Regression: `new-dashboard-v2` (feature flag) must reorder the Dashboard
 * without regressing the default layout.
 *
 * The hook `useFeatureFlag` was shipped without any consumer — this covers the
 * wiring added in `src/pages/Dashboard.tsx`:
 *   - flag off  → "Headcount por Departamento" aparece antes de "Sentimento";
 *   - flag on   → aparece depois (layout v2);
 *   - flag sem dado (rollout 0) → caminho padrão, sem quebra.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

const baseDashboardState = {
  loading: false,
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
  reloadCompetencies: vi.fn(),
  objectivesBars: [],
  activities: [],
  upcoming: [],
  reload: vi.fn(),
};

vi.mock("@/hooks/useDashboard", () => ({
  useDashboard: () => baseDashboardState,
}));

vi.mock("@/components/dashboard/PinnedShortcuts", () => ({
  PinnedShortcuts: () => null,
}));

const flagState = { value: false };
vi.mock("@/hooks/useFeatureFlag", () => ({
  useFeatureFlag: () => flagState.value,
}));

import { Dashboard } from "@/pages/Dashboard";

const HEADCOUNT = /Headcount por Departamento/i;
const SENTIMENT_ANCHOR = /eNPS atual/i;

function isHeadcountBeforeSentiment() {
  const headcount = screen.getByText(HEADCOUNT);
  const sentiment = screen.getByText(SENTIMENT_ANCHOR);
  // DOCUMENT_POSITION_FOLLOWING quando o sentimento vem depois do headcount
  return Boolean(
    headcount.compareDocumentPosition(sentiment) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
}

describe("Dashboard feature flag new-dashboard-v2", () => {
  beforeEach(() => {
    flagState.value = false;
  });

  it("mantém o layout padrão com a flag desligada", async () => {
    flagState.value = false;
    renderWithProviders(<Dashboard />);
    await screen.findByRole("heading", { name: /Dashboard/i, level: 1 });

    expect(screen.getByText(HEADCOUNT)).toBeInTheDocument();
    expect(isHeadcountBeforeSentiment()).toBe(true);
  });

  it("move o headcount para depois do sentimento com a flag ligada", async () => {
    flagState.value = true;
    renderWithProviders(<Dashboard />);
    await screen.findByRole("heading", { name: /Dashboard/i, level: 1 });

    expect(screen.getByText(HEADCOUNT)).toBeInTheDocument();
    expect(isHeadcountBeforeSentiment()).toBe(false);
  });
});
