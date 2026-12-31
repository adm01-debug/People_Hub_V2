import { describe, it, expect } from "vitest";
import { compensationWindowStart, evaluateCompensation, type CompensationRules } from "../compensation";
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

describe("compensationWindowStart", () => {
  const NOW = new Date(2026, 6, 15, 12, 0, 0); // 15/07/2026 local

  const monthsBack = (months: number) => {
    const expected = new Date(2026, 6 - months, 1);
    return `${expected.getFullYear()}-${String(expected.getMonth() + 1).padStart(2, "0")}-${String(expected.getDate()).padStart(2, "0")}`;
  };
  const asKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  it("90 dias → mínimo de 6 meses (fevereiro de 2026)", () => {
    expect(asKey(compensationWindowStart(NOW, 90))).toBe(monthsBack(6));
  });

  it("180 dias → 6 meses (fevereiro de 2026)", () => {
    expect(asKey(compensationWindowStart(NOW, 180))).toBe(monthsBack(6));
  });

  it("365 dias → 13 meses arredondados para cima (junho de 2025)", () => {
    expect(asKey(compensationWindowStart(NOW, 365))).toBe(monthsBack(13));
  });

  it("12 meses (360 dias) → 12 meses", () => {
    expect(asKey(compensationWindowStart(NOW, 360))).toBe(monthsBack(12));
  });

  it("sem janela informada usa padrão de 180 dias", () => {
    expect(asKey(compensationWindowStart(NOW))).toBe(monthsBack(6));
  });

  it("janela inválida (0 ou NaN) cai no padrão de 180 dias", () => {
    expect(asKey(compensationWindowStart(NOW, 0))).toBe(monthsBack(6));
    expect(asKey(compensationWindowStart(NOW, Number.NaN))).toBe(monthsBack(6));
  });

  it("vira o ano corretamente (março de 2026 - 6 meses → setembro de 2025)", () => {
    const mar = new Date(2026, 2, 10);
    expect(asKey(compensationWindowStart(mar, 180))).toBe("2025-09-01");
  });
});
