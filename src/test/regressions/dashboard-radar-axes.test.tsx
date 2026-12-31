/**
 * Regression: Dashboard route must render the "Competências" radar without
 * triggering the Recharts axis-identity invariant.
 *
 * See docs/repro-radar-axes.md for the full bug history and manual repro.
 *
 * Complements src/test/regressions/radar-axes.test.tsx (which covers the
 * standalone PerformanceRadarChart + Avaliacao page) by exercising the
 * Dashboard → PerformanceRadarChart code path specifically.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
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

async function assertNoRadarInvariantErrors(
  errorSpy: ReturnType<typeof vi.spyOn>,
  warnSpy: ReturnType<typeof vi.spyOn>,
) {
  await screen.findByRole(
    "heading",
    { name: /Dashboard/i, level: 1 },
    { timeout: 3000 },
  );

  const allCalls = [...errorSpy.mock.calls, ...warnSpy.mock.calls]
    .flat()
    .map((c) => (typeof c === "string" ? c : String(c)))
    .join("\n");

  expect(allCalls).not.toMatch(/angleAxisId/i);
  expect(allCalls).not.toMatch(/radiusAxisId/i);
  expect(allCalls).not.toMatch(/Invariant failed/i);
}

describe("Dashboard radar axes regression", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it("renders without axis-identity invariant when competencies have data", async () => {
    Object.assign(mockState, {
      ...baseDashboardState,
      competencies: [
        { subject: "Liderança", score: 80, fullMark: 100 },
        { subject: "Comunicação", score: 70, fullMark: 100 },
        { subject: "Técnico", score: 90, fullMark: 100 },
      ],
    });

    renderWithProviders(<Dashboard />);
    await assertNoRadarInvariantErrors(errorSpy, warnSpy);
  });

  it("renders without axis-identity invariant when competencies are empty (Dashboard guards radar with empty state)", async () => {
    Object.assign(mockState, {
      ...baseDashboardState,
      competencies: [],
    });

    renderWithProviders(<Dashboard />);
    await assertNoRadarInvariantErrors(errorSpy, warnSpy);

    // Dashboard short-circuits to an empty state instead of mounting the radar
    // when there are no competencies — this is what prevents any axis-id error.
    expect(
      await screen.findByText(/Aguardando as primeiras avaliações/i),
    ).toBeInTheDocument();

  });

  it("renders without axis-identity invariant when only 1 competency is returned (PerformanceRadarChart fallback overlay)", async () => {
    Object.assign(mockState, {
      ...baseDashboardState,
      competencies: [{ subject: "Liderança", score: 80, fullMark: 100 }],
    });

    renderWithProviders(<Dashboard />);
    await assertNoRadarInvariantErrors(errorSpy, warnSpy);

    // With 1 competency, Dashboard renders PerformanceRadarChart which falls
    // back to zeroed axes + an overlay message.
    expect(
      await screen.findByText(/Ainda não há avaliações/i),
    ).toBeInTheDocument();
  });
});
