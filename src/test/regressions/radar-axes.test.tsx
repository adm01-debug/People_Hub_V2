/**
 * Regression: Recharts Radar must locate PolarAngleAxis/PolarRadiusAxis by
 * type identity. If those axes are ever wrapped in forwardRef (e.g. someone
 * adds them to recharts-fixes.tsx), Radar throws:
 *   "Invariant failed: Specifying a(n) angleAxisId requires a corresponding
 *    angleAxisId on the targeted graphical component Radar"
 *
 * These tests mount both the standalone PerformanceRadarChart AND the full
 * Avaliacao page (which uses Radar inline) and fail if any console.error/warn
 * mentions angleAxisId/radiusAxisId or the invariant string.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { PerformanceRadarChart } from "@/components/charts/PerformanceRadarChart";
import Avaliacao from "@/pages/Avaliacao";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

describe("Radar axes regression", () => {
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

  function assertNoAxisInvariant(
    err: ReturnType<typeof vi.spyOn>,
    warn: ReturnType<typeof vi.spyOn>,
  ) {
    const allCalls = [...err.mock.calls, ...warn.mock.calls]
      .flat()
      .map((c) => (typeof c === "string" ? c : String(c)))
      .join("\n");

    expect(allCalls).not.toMatch(/angleAxisId/i);
    expect(allCalls).not.toMatch(/radiusAxisId/i);
    expect(allCalls).not.toMatch(/Invariant failed/i);
  }

  it("renders PerformanceRadarChart without axis-identity invariant", () => {
    render(
      <div style={{ width: 400, height: 300 }}>
        <PerformanceRadarChart
          data={[
            { subject: "A", score: 80, fullMark: 100 },
            { subject: "B", score: 60, fullMark: 100 },
            { subject: "C", score: 90, fullMark: 100 },
          ]}
        />
      </div>,
    );

    assertNoAxisInvariant(errorSpy, warnSpy);
  });

  it("renders Avaliacao page without axis-identity invariant", async () => {
    renderWithProviders(<Avaliacao />);

    // Wait for the page heading to ensure the page (and any Radar inside) has mounted
    await screen.findByRole(
      "heading",
      { name: /Avaliação de Desempenho/i, level: 1 },
      { timeout: 3000 },
    );

    assertNoAxisInvariant(errorSpy, warnSpy);
  });
});
