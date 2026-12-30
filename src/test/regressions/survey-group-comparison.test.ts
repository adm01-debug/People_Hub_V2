import { describe, expect, it } from "vitest";
import {
  GROUP_DIMENSIONS,
  GROUP_DIMENSION_LABELS,
  type GroupComparisonRow,
  type GroupDimension,
} from "@/hooks/useClimate";

describe("comparacao de grupos de pesquisa", () => {
  it("expoe as quatro dimensoes suportadas pela RPC", () => {
    expect(GROUP_DIMENSIONS).toEqual(["department", "job_title", "location", "manager"]);
  });

  it("tem rotulo em portugues para cada dimensao", () => {
    for (const dimension of GROUP_DIMENSIONS) {
      expect(GROUP_DIMENSION_LABELS[dimension]).toBeTruthy();
    }
    expect(GROUP_DIMENSION_LABELS.department).toBe("Departamento");
    expect(GROUP_DIMENSION_LABELS.job_title).toBe("Cargo");
    expect(GROUP_DIMENSION_LABELS.location).toBe("Localidade");
    expect(GROUP_DIMENSION_LABELS.manager).toBe("Gestor");
  });

  it("nao repete dimensao e cobre exatamente as chaves dos rotulos", () => {
    expect(new Set(GROUP_DIMENSIONS).size).toBe(GROUP_DIMENSIONS.length);
    expect([...GROUP_DIMENSIONS].sort()).toEqual(Object.keys(GROUP_DIMENSION_LABELS).sort());
  });

  it("mantem media nula quando o grupo esta suprimido", () => {
    const suppressed: GroupComparisonRow = {
      group: "RH",
      dimension: "department",
      avg_score: null,
      company_avg: 3.56,
      respondents: 2,
      responses: 2,
      suppressed: true,
    };
    expect(suppressed.avg_score).toBeNull();
    expect(suppressed.suppressed).toBe(true);
  });

  it("formata a media so quando existe valor", () => {
    const format = (row: GroupComparisonRow) =>
      row.avg_score === null ? "" : row.avg_score.toFixed(2);
    const base: GroupComparisonRow = {
      group: "TI",
      dimension: "department",
      avg_score: 4,
      company_avg: 3.56,
      respondents: 4,
      responses: 4,
      suppressed: false,
    };
    expect(format(base)).toBe("4.00");
    expect(format({ ...base, avg_score: null })).toBe("");
  });

  it("aceita apenas dimensoes do contrato", () => {
    const labels: Record<GroupDimension, string> = GROUP_DIMENSION_LABELS;
    expect(Object.keys(labels)).toHaveLength(4);
  });
});