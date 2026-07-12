import { describe, it, expect } from "vitest";
import { computeHoursBank } from "@/lib/ponto/hoursBank";

// Quarta-feira, 15/07/2026 às 14:00 local
const NOW = new Date(2026, 6, 15, 14, 0, 0, 0);
const TARGET = 480; // 8h

function iso(date: Date, h: number, m = 0): string {
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

function daysAgo(n: number): Date {
  const d = new Date(NOW);
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

describe("computeHoursBank", () => {
  it("sem marcações, saldo é integralmente negativo pelos dias úteis", () => {
    const r = computeHoursBank({ entries: [], targetMinPerDay: TARGET, windowDays: 7, now: NOW });
    // 7 dias terminando em qua 15/07 → seg-sex + sab/dom. Dias úteis na janela:
    // qui 9, sex 10, seg 13, ter 14, qua 15 = 5 dias úteis
    expect(r.daysExpected).toBe(5);
    expect(r.totalTargetMin).toBe(5 * TARGET);
    expect(r.balanceMin).toBe(-5 * TARGET);
    expect(r.negativeMin).toBe(5 * TARGET);
    expect(r.positiveMin).toBe(0);
    expect(r.daysWorked).toBe(0);
  });

  it("meta cumprida exatamente em todos os dias úteis zera saldo", () => {
    const entries = [];
    for (let i = 6; i >= 0; i--) {
      const d = daysAgo(i);
      const dow = d.getDay();
      if (dow === 0 || dow === 6) continue;
      const ref = i === 0 ? new Date(NOW) : d;
      // Se for hoje, encaixa 8h antes das 14h: 6h-14h = 8h
      const startH = i === 0 ? 6 : 9;
      const endH = i === 0 ? 14 : 17;
      entries.push({ type: "check_in", entry_at: iso(ref, startH) });
      entries.push({ type: "check_out", entry_at: iso(ref, endH) });
    }
    const r = computeHoursBank({ entries, targetMinPerDay: TARGET, windowDays: 7, now: NOW });
    expect(r.balanceMin).toBe(0);
    expect(r.positiveMin).toBe(0);
    expect(r.negativeMin).toBe(0);
  });

  it("horas extras em fim de semana contam como positivas", () => {
    // Sábado 11/07/2026 é dia 4 atrás (NOW=qua 15/07). Vamos usar dia 4 atrás.
    // 15 - 4 = 11/07 (sábado)
    const d = daysAgo(4);
    expect(d.getDay()).toBe(6); // sanity
    const entries = [
      { type: "check_in", entry_at: iso(d, 10) },
      { type: "check_out", entry_at: iso(d, 14) },
    ];
    const r = computeHoursBank({ entries, targetMinPerDay: TARGET, windowDays: 7, now: NOW });
    // Meta do sábado = 0, worked = 240 → +240 positivo
    const sab = r.days.find((x) => x.date === "2026-07-11")!;
    expect(sab.targetMin).toBe(0);
    expect(sab.workedMin).toBe(240);
    expect(sab.deltaMin).toBe(240);
    // Saldo = +240 sábado - 5*480 dias úteis sem trabalho
    expect(r.positiveMin).toBe(240);
  });

  it("dia parcial atual não gera débito extra além do esperado", () => {
    // Hoje só tem 4h trabalhadas (das 9h às 13h). Delta = -240.
    const entries = [
      { type: "check_in", entry_at: iso(NOW, 9) },
      { type: "check_out", entry_at: iso(NOW, 13) },
    ];
    const r = computeHoursBank({ entries, targetMinPerDay: TARGET, windowDays: 1, now: NOW });
    expect(r.days).toHaveLength(1);
    expect(r.days[0].workedMin).toBe(240);
    expect(r.days[0].deltaMin).toBe(-240);
  });

  it("janela de 30 dias sempre tem entre 20 e 23 dias úteis", () => {
    const r = computeHoursBank({ entries: [], targetMinPerDay: TARGET, windowDays: 30, now: NOW });
    expect(r.daysExpected).toBeGreaterThanOrEqual(20);
    expect(r.daysExpected).toBeLessThanOrEqual(23);
  });

  it("balanço = positive - negative", () => {
    const seg = daysAgo(2); // segunda 13/07
    const sab = daysAgo(4); // sábado 11/07
    const entries = [
      // Segunda com 10h → +120 extra
      { type: "check_in", entry_at: iso(seg, 8) },
      { type: "check_out", entry_at: iso(seg, 18) },
      // Sábado com 3h → +180 extra
      { type: "check_in", entry_at: iso(sab, 9) },
      { type: "check_out", entry_at: iso(sab, 12) },
    ];
    const r = computeHoursBank({ entries, targetMinPerDay: TARGET, windowDays: 7, now: NOW });
    expect(r.balanceMin).toBe(r.positiveMin - r.negativeMin);
  });
});
