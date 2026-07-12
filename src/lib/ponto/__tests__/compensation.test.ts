import { describe, it, expect } from "vitest";
import { evaluateCompensation, type CompensationRules } from "../compensation";
import type { HoursBankSummary } from "../hoursBank";

const emptySummary = (balanceMin: number): HoursBankSummary => ({
  days: [],
  totalWorkedMin: 0,
  totalTargetMin: 0,
  balanceMin,
  positiveMin: balanceMin > 0 ? balanceMin : 0,
  negativeMin: balanceMin < 0 ? -balanceMin : 0,
  daysWorked: 0,
  daysExpected: 0,
});

const rules: CompensationRules = {
  windowDays: 180,
  maxPositiveHours: 40,
  maxNegativeHours: 20,
};

const FIXED_NOW = new Date("2026-07-12T12:00:00Z");

describe("evaluateCompensation", () => {
  it("saldo zero → ok e mensagem neutra", () => {
    const r = evaluateCompensation(emptySummary(0), rules, FIXED_NOW);
    expect(r.severity).toBe("ok");
    expect(r.overCapMin).toBe(0);
    expect(r.underCapMin).toBe(0);
    expect(r.messages.join(" ")).toMatch(/dentro dos limites/i);
  });

  it("saldo positivo < 80% → ok", () => {
    const r = evaluateCompensation(emptySummary(60 * 20), rules, FIXED_NOW); // 20h de 40h
    expect(r.severity).toBe("ok");
    expect(r.utilizationPct).toBeCloseTo(50, 5);
  });

  it("saldo positivo entre 80% e 100% → warning", () => {
    const r = evaluateCompensation(emptySummary(60 * 35), rules, FIXED_NOW);
    expect(r.severity).toBe("warning");
    expect(r.overCapMin).toBe(0);
  });

  it("saldo positivo acima do teto → critical + overCap", () => {
    const r = evaluateCompensation(emptySummary(60 * 50), rules, FIXED_NOW);
    expect(r.severity).toBe("critical");
    expect(r.overCapMin).toBe(60 * 10);
  });

  it("débito acima do teto → critical + underCap", () => {
    const r = evaluateCompensation(emptySummary(-60 * 25), rules, FIXED_NOW);
    expect(r.severity).toBe("critical");
    expect(r.underCapMin).toBe(60 * 5);
  });

  it("deadline respeita windowDays", () => {
    const r = evaluateCompensation(emptySummary(60), rules, FIXED_NOW);
    const expected = new Date(FIXED_NOW);
    expected.setDate(expected.getDate() + 180);
    expect(r.deadline.toDateString()).toBe(expected.toDateString());
  });

  it("windowDays inválido (0) usa mínimo de 1 dia", () => {
    const r = evaluateCompensation(
      emptySummary(60),
      { ...rules, windowDays: 0 },
      FIXED_NOW,
    );
    const expected = new Date(FIXED_NOW);
    expected.setDate(expected.getDate() + 1);
    expect(r.deadline.toDateString()).toBe(expected.toDateString());
  });

  it("maxPositive=0 não divide por zero", () => {
    const r = evaluateCompensation(
      emptySummary(120),
      { ...rules, maxPositiveHours: 0 },
      FIXED_NOW,
    );
    expect(r.severity).toBe("critical");
    expect(r.overCapMin).toBe(120);
    expect(Number.isFinite(r.utilizationPct)).toBe(true);
  });
});
