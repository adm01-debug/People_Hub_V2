import { describe, it, expect } from "vitest";
import { evaluatePontoGuard } from "../pontoGuard";

describe("evaluatePontoGuard", () => {
  it("permite quando require_location=false, mesmo sem GPS", () => {
    const r = evaluatePontoGuard({
      requireLocation: false,
      hasGpsSignal: false,
      perimeter: "unknown",
      distanceMeters: null,
    });
    expect(r.ok).toBe(true);
  });

  it("permite quando require_location=false e fora do perímetro", () => {
    const r = evaluatePontoGuard({
      requireLocation: false,
      hasGpsSignal: true,
      perimeter: "outside",
      distanceMeters: 5000,
    });
    expect(r.ok).toBe(true);
  });

  it("bloqueia com missing_location quando exige GPS mas não tem sinal", () => {
    const r = evaluatePontoGuard({
      requireLocation: true,
      hasGpsSignal: false,
      perimeter: "unknown",
      distanceMeters: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("missing_location");
      expect(r.message).toMatch(/GPS/i);
    }
  });

  it("bloqueia com outside_perimeter quando fora e exige local", () => {
    const r = evaluatePontoGuard({
      requireLocation: true,
      hasGpsSignal: true,
      perimeter: "outside",
      distanceMeters: 350.7,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("outside_perimeter");
      expect(r.message).toContain("351m");
    }
  });

  it("mensagem de outside sem distância cai no fallback genérico", () => {
    const r = evaluatePontoGuard({
      requireLocation: true,
      hasGpsSignal: true,
      perimeter: "outside",
      distanceMeters: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/aproxime-se/i);
  });

  it("permite quando perímetro é unknown (sem sede cadastrada) mesmo exigindo local", () => {
    const r = evaluatePontoGuard({
      requireLocation: true,
      hasGpsSignal: true,
      perimeter: "unknown",
      distanceMeters: null,
    });
    expect(r.ok).toBe(true);
  });

  it("permite quando dentro do perímetro e exige local", () => {
    const r = evaluatePontoGuard({
      requireLocation: true,
      hasGpsSignal: true,
      perimeter: "inside",
      distanceMeters: 42,
    });
    expect(r.ok).toBe(true);
  });

  it("arredonda a distância para inteiro (sem casas decimais na UI)", () => {
    const r = evaluatePontoGuard({
      requireLocation: true,
      hasGpsSignal: true,
      perimeter: "outside",
      distanceMeters: 123.49,
    });
    if (!r.ok) expect(r.message).toContain("123m");
  });
});
