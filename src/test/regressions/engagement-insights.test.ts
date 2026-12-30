/**
 * Regressão da Etapa G: os mapeadores do hook da IA de clima precisam aceitar
 * tanto snake_case (RPC/PostgREST) quanto camelCase (cache do React Query) e
 * nunca vazar valor fora da faixa para a UI.
 */
import { describe, it, expect } from "vitest";

import {
  INSIGHT_MIN_N,
  mapLeadershipRows,
  mapRiskRows,
  riskLevelLabel,
  riskLevelOrder,
  toIsoDate,
} from "@/hooks/useEngagementInsights";

describe("mapRiskRows", () => {
  it("lê snake_case vindo da RPC", () => {
    const [row] = mapRiskRows([
      {
        department_id: "d1",
        department_name: "Comercial",
        respondentes: 4,
        enps_atual: 40,
        enps_anterior: 97,
        delta_enps: -57,
        dias_ausencia: 0,
        one_on_ones: 1,
        score_risco: 44.25,
        risco: "medio",
      },
    ]);

    expect(row.departmentId).toBe("d1");
    expect(row.respondentes).toBe(4);
    expect(row.deltaEnps).toBe(-57);
    expect(row.oneOnOnes).toBe(1);
    expect(row.scoreRisco).toBe(44.25);
    expect(row.risco).toBe("medio");
  });

  it("aceita camelCase e tolera nulos e risco desconhecido", () => {
    const [row] = mapRiskRows([
      {
        departmentId: "d2",
        departmentName: "Operações",
        respondentes: null,
        enpsAtual: null,
        deltaEnps: "10",
        risco: "explodiu",
      },
    ]);

    expect(row.respondentes).toBe(0);
    expect(row.enpsAtual).toBeNull();
    expect(row.deltaEnps).toBe(10);
    expect(row.diasAusencia).toBe(0);
    expect(row.oneOnOnes).toBe(0);
    expect(row.risco).toBe("sem_amostra");
  });

  it("ignora payload que não é lista", () => {
    expect(mapRiskRows(null)).toEqual([]);
    expect(mapRiskRows({ department_name: "x" })).toEqual([]);
  });
});

describe("mapLeadershipRows", () => {
  it("lê snake_case e cai no padrão quando faltam campos", () => {
    const rows = mapLeadershipRows([
      {
        manager_id: "m1",
        manager_name: "Ana Gestora",
        department: "Comercial",
        liderados: 3,
        media_clima: 40,
        one_on_ones_realizados: 1,
        feedbacks_enviados: 1,
        score_lideranca: 26,
      },
      { managerName: "Bruno Lider" },
    ]);

    expect(rows[0].managerName).toBe("Ana Gestora");
    expect(rows[0].mediaClima).toBe(40);
    expect(rows[0].scoreLideranca).toBe(26);
    expect(rows[1].department).toBeNull();
    expect(rows[1].liderados).toBe(0);
    expect(rows[1].scoreLideranca).toBeNull();
  });
});

describe("risco", () => {
  it("ordena do mais grave para o menos grave", () => {
    expect(riskLevelOrder("critico")).toBeLessThan(riskLevelOrder("alto"));
    expect(riskLevelOrder("alto")).toBeLessThan(riskLevelOrder("medio"));
    expect(riskLevelOrder("baixo")).toBeLessThan(riskLevelOrder("sem_amostra"));
  });

  it("rotula todos os níveis conhecidos", () => {
    expect(riskLevelLabel("critico")).toBeTruthy();
    expect(riskLevelLabel("sem_amostra")).toBeTruthy();
    expect(INSIGHT_MIN_N).toBeGreaterThanOrEqual(3);
  });
});

describe("toIsoDate", () => {
  it("devolve YYYY-MM-DD", () => {
    const iso = toIsoDate(new Date(2026, 0, 5));
    expect(iso).toBe("2026-01-05");
  });
});
