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

vi.mock("@/hooks/useDashboard", () => ({
  useDashboard: () => ({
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
    competencies: [
      { subject: "Liderança", score: 80, fullMark: 100 },
      { subject: "Comunicação", score: 70, fullMark: 100 },
      { subject: "Técnico", score: 90, fullMark: 100 },
    ],
    objectivesBars: [],
    activities: [],
    upcoming: [],
  }),
}));

// PinnedShortcuts pulls from its own hook; stub to avoid noise.
vi.mock("@/components/dashboard/PinnedShortcuts", () => ({
  PinnedShortcuts: () => null,
}));

import Dashboard from "@/pages/Dashboard";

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

  it("renders Dashboard without axis-identity invariant in the Competências radar", async () => {
    renderWithProviders(<Dashboard />);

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
  });
});
