import { describe, it, expect } from "vitest";
import { computeKRProgress, computeObjectiveProgress, KeyResult } from "./okr";

describe("computeKRProgress", () => {
  it("should calculate correct progress for positive growth", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      initial_value: 0,
      current_value: 50,
      target_value: 100
    };
    expect(computeKRProgress(kr)).toBe(50);
  });

  it("should handle initial value > 0", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      initial_value: 10,
      current_value: 20,
      target_value: 30
    };
    expect(computeKRProgress(kr)).toBe(50);
  });

  it("should cap progress at 100", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      initial_value: 0,
      current_value: 150,
      target_value: 100
    };
    expect(computeKRProgress(kr)).toBe(100);
  });

  it("should not have negative progress", () => {
    const kr: KeyResult = {
      id: "1",
      title: "Test KR",
      initial_value: 50,
      current_value: 40,
      target_value: 100
    };
    expect(computeKRProgress(kr)).toBe(0);
  });
});

describe("computeObjectiveProgress", () => {
  it("should calculate average progress of multiple KRs", () => {
    const krs: KeyResult[] = [
      { id: "1", title: "KR 1", initial_value: 0, current_value: 50, target_value: 100 },
      { id: "2", title: "KR 2", initial_value: 0, current_value: 100, target_value: 100 }
    ];
    expect(computeObjectiveProgress(krs)).toBe(75);
  });

  it("should return 0 if no KRs", () => {
    expect(computeObjectiveProgress([])).toBe(0);
  });
});
