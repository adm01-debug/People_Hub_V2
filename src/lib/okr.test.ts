import { describe, it, expect } from "vitest";
import { computeKRProgress, computeObjectiveProgress, getCurrentPeriod, getPeriodOptions, KeyResult } from "./okr";

describe("computeKRProgress", () => {
  it("should calculate correct progress for positive growth", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      start_value: 0,
      current_value: 50,
      target_value: 100
    };
    expect(computeKRProgress(kr)).toBe(50);
  });

  it("should handle start value > 0", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      start_value: 10,
      current_value: 20,
      target_value: 30
    };
    expect(computeKRProgress(kr)).toBe(50);
  });

  it("should cap progress at 100", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      start_value: 0,
      current_value: 150,
      target_value: 100
    };
    expect(computeKRProgress(kr)).toBe(100);
  });

  it("should not have negative progress", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      start_value: 50,
      current_value: 40,
      target_value: 100
    };
    expect(computeKRProgress(kr)).toBe(0);
  });
});

describe("computeObjectiveProgress", () => {
  it("should calculate average progress of multiple KRs", () => {
    const krs: KeyResult[] = [
      { id: "1", title: "KR 1", start_value: 0, current_value: 50, target_value: 100 },
      { id: "2", title: "KR 2", start_value: 0, current_value: 100, target_value: 100 }
    ];
    expect(computeObjectiveProgress(krs)).toBe(75);
  });

  it("should return 0 if no KRs", () => {
    expect(computeObjectiveProgress([])).toBe(0);
  });
});

describe("getPeriodOptions", () => {
  it("inclui 2027 quando a data e 31/12/2026", () => {
    const options = getPeriodOptions(new Date(2026, 11, 31));
    expect(options).toContain("Q1 2027");
    expect(options).toContain("Q4 2027");
    expect(options).toHaveLength(12);
    expect(options[0]).toBe("Q1 2025");
    expect(options[options.length - 1]).toBe("Q4 2027");
  });

  it("oferece o trimestre corrente em 01/01/2027", () => {
    const options = getPeriodOptions(new Date(2027, 0, 1));
    expect(options).toContain("Q1 2027");
    expect(options[0]).toBe("Q1 2026");
    expect(options[options.length - 1]).toBe("Q4 2028");
  });

  it("alcanca 2029 quando a data e 15/07/2028", () => {
    const options = getPeriodOptions(new Date(2028, 6, 15));
    expect(options).toContain("Q4 2029");
    expect(options[0]).toBe("Q1 2027");
  });
});

describe("getCurrentPeriod", () => {
  it("devolve Q4 2026 em 31/12/2026", () => {
    expect(getCurrentPeriod(new Date(2026, 11, 31))).toBe("Q4 2026");
  });

  it("devolve Q1 2027 em 01/01/2027", () => {
    expect(getCurrentPeriod(new Date(2027, 0, 1))).toBe("Q1 2027");
  });

  it("devolve Q3 2028 em 15/07/2028", () => {
    expect(getCurrentPeriod(new Date(2028, 6, 15))).toBe("Q3 2028");
  });
});
