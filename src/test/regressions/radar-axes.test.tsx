/**
 * Regression: Recharts Radar must locate PolarAngleAxis/PolarRadiusAxis by
 * type identity. If those axes are ever wrapped in forwardRef (e.g. someone
 * adds them to recharts-fixes.tsx), Radar throws:
 *   "Invariant failed: Specifying a(n) angleAxisId requires a corresponding
 *    angleAxisId on the targeted graphical component Radar"
 *
 * This test mounts PerformanceRadarChart and fails if any console.error
 * mentions angleAxisId/radiusAxisId or the invariant string.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";
import { PerformanceRadarChart } from "@/components/charts/PerformanceRadarChart";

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

    const allCalls = [...errorSpy.mock.calls, ...warnSpy.mock.calls]
      .flat()
      .map((c) => (typeof c === "string" ? c : String(c)))
      .join("\n");

    expect(allCalls).not.toMatch(/angleAxisId/i);
    expect(allCalls).not.toMatch(/radiusAxisId/i);
    expect(allCalls).not.toMatch(/Invariant failed/i);
  });
});
