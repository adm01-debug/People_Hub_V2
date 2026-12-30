import { describe, expect, it } from "vitest";
import {
  choicesOf,
  matrixOf,
  matrixAnswerOf,
  matrixValue,
  sliderOf,
  OPTION_TYPES,
  OPTIONAL_TYPES,
} from "@/lib/survey-config";

/**
 * Contrato da ampliacao de `question_type` (etapa C do roadmap): os 7 tipos
 * novos precisam de leitor de metadados e de regra de obrigatoriedade no
 * dialogo de resposta. O tipo no banco ja aceita os valores por migration.
 */
describe("etapa C - metadados das perguntas", () => {
  it("le opcoes do formato legado (array puro) e do formato com metadados", () => {
    expect(choicesOf(["A", "B"])).toEqual(["A", "B"]);
    expect(choicesOf({ choices: ["A", "B"] })).toEqual(["A", "B"]);
    expect(choicesOf(null)).toEqual([]);
    expect(choicesOf({ min: 1 })).toEqual([]);
  });

  it("deriva o slider com padrao 0-10 e respeita min/max/step informados", () => {
    expect(sliderOf(null)).toEqual({ min: 0, max: 10, step: 1 });
    expect(sliderOf({ min: 1, max: 5, step: 1 })).toEqual({ min: 1, max: 5, step: 1 });
    expect(sliderOf({ min: 10, max: 5 })).toEqual({ min: 10, max: 11, step: 1 });
    expect(sliderOf({ step: 0 })).toEqual({ min: 0, max: 10, step: 1 });
  });

  it("monta a matriz com colunas padrao quando so ha linhas", () => {
    const m = matrixOf({ matrix_rows: ["L1", "L2"] });
    expect(m.rows).toEqual(["L1", "L2"]);
    expect(m.cols.length).toBeGreaterThan(1);
    expect(matrixOf({ choices: ["X"], matrix_cols: ["Bom", "Ruim"] })).toEqual({
      rows: ["X"],
      cols: ["Bom", "Ruim"],
    });
  });

  it("grava e le a resposta da matriz sem colidir entre linhas", () => {
    const values = [matrixValue("L1", "Bom"), matrixValue("L2", "Ruim")];
    expect(matrixAnswerOf(values, "L1")).toBe("Bom");
    expect(matrixAnswerOf(values, "L2")).toBe("Ruim");
    expect(matrixAnswerOf(values, "L3")).toBeNull();
    expect(matrixAnswerOf(undefined, "L1")).toBeNull();
  });

  it("exige opcoes em single_choice, ranking e matrix e deixa text opcional", () => {
    expect(OPTION_TYPES).toEqual(["multiple_choice", "single_choice", "ranking", "matrix"]);
    expect(OPTIONAL_TYPES).toEqual(["text"]);
    for (const t of ["nps", "slider", "date", "boolean"] as const) {
      expect(OPTION_TYPES.includes(t)).toBe(false);
      expect(OPTIONAL_TYPES.includes(t)).toBe(false);
    }
  });
});
