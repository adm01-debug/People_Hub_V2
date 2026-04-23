import { describe, it, expect } from "vitest";
import {
  compareSurveyDates,
  validateSavedSurveyDates,
} from "@/lib/surveyDates";
import { parseLocalDate } from "@/lib/dates";

describe("compareSurveyDates", () => {
  it("retorna ok quando o round-trip preserva as datas", () => {
    const saved = { start_date: "2026-04-22", end_date: "2026-05-22" };
    const startDate = parseLocalDate(saved.start_date)!;
    const endDate = parseLocalDate(saved.end_date)!;
    const r = compareSurveyDates(saved, { startDate, endDate });
    expect(r.ok).toBe(true);
    expect(r.diffs).toEqual([]);
  });

  it("detecta shift em start_date (ex.: dia 22 virou dia 21)", () => {
    const saved = { start_date: "2026-04-22", end_date: "2026-05-22" };
    // Simula um Date "errado" — dia 21 às 21h local (resultado clássico
    // de `new Date("2026-04-22")` em TZ negativos).
    const startDate = new Date(2026, 3, 21, 21, 0, 0);
    const endDate = parseLocalDate(saved.end_date)!;
    const r = compareSurveyDates(saved, { startDate, endDate });
    expect(r.ok).toBe(false);
    expect(r.diffs).toEqual([
      { field: "start_date", saved: "2026-04-22", recomputed: "2026-04-21" },
    ]);
  });

  it("detecta shift em ambos os campos", () => {
    const saved = { start_date: "2026-04-22", end_date: "2026-05-22" };
    const r = compareSurveyDates(saved, {
      startDate: new Date(2026, 3, 21),
      endDate: new Date(2026, 4, 21),
    });
    expect(r.ok).toBe(false);
    expect(r.diffs).toHaveLength(2);
    expect(r.diffs.map((d) => d.field)).toEqual(["start_date", "end_date"]);
  });

  it("ignora campo se o Date recalculado vier undefined (form ainda carregando)", () => {
    const saved = { start_date: "2026-04-22", end_date: "2026-05-22" };
    const r = compareSurveyDates(saved, { startDate: undefined, endDate: undefined });
    expect(r.ok).toBe(true);
    expect(r.diffs).toEqual([]);
  });

  it("ignora campo se a string salva vier vazia", () => {
    const r = compareSurveyDates(
      { start_date: "", end_date: "" },
      { startDate: new Date(2026, 3, 22), endDate: new Date(2026, 4, 22) },
    );
    expect(r.ok).toBe(true);
  });
});

describe("validateSavedSurveyDates", () => {
  it("usa parseLocalDate internamente — '2026-04-22' fica no dia 22", () => {
    const r = validateSavedSurveyDates({
      start_date: "2026-04-22",
      end_date: "2026-04-22",
    });
    expect(r.ok).toBe(true);
  });

  it("permanece estável em fusos negativos (smoke do bug original)", () => {
    // O fix de `parseLocalDate` é justamente o que mantém o round-trip
    // estável independente do TZ. Aqui só garantimos que NÃO usamos o
    // caminho ingênuo `new Date(value)` por dentro.
    const inputs = ["2026-01-01", "2026-04-22", "2026-12-31"];
    for (const d of inputs) {
      const r = validateSavedSurveyDates({ start_date: d, end_date: d });
      expect(r.ok, `dia ${d} deveria ser preservado`).toBe(true);
    }
  });
});
