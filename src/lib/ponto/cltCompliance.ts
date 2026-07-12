/**
 * Validador de conformidade CLT sobre marcações de ponto.
 *
 * Regras aplicadas (Consolidação das Leis do Trabalho):
 *  - Interjornada: mínimo de 11h contínuas entre o `check_out` de um dia
 *    e o `check_in` do dia seguinte (Art. 66).
 *  - Intervalo intrajornada: jornadas > 6h exigem no mínimo 1h de pausa
 *    (`break_start` → `break_end`). Jornadas entre 4h e 6h exigem 15min
 *    (Art. 71).
 *  - Jornada máxima: 8h regulares + até 2h extra = 10h/dia (Art. 59).
 *
 * Função pura, isolada de I/O — recebe entradas e retorna violações
 * ordenadas cronologicamente (mais recente primeiro).
 */

import type { TimeEntry } from "@/hooks/ponto/usePonto";

export type CltViolationCode =
  | "interjornada_below_11h"
  | "intraday_break_missing"
  | "intraday_break_too_short"
  | "daily_hours_exceeded";

export type CltSeverity = "warning" | "critical";

export interface CltViolation {
  code: CltViolationCode;
  severity: CltSeverity;
  date: string; // YYYY-MM-DD
  message: string;
  actualMinutes: number;
  requiredMinutes: number;
}

interface DaySummary {
  date: string;
  checkIn: Date | null;
  checkOut: Date | null;
  workedMin: number;
  breakMin: number;
  hadBreakStart: boolean;
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function summarizeByDay(entries: TimeEntry[]): DaySummary[] {
  const byDay = new Map<string, DaySummary>();
  const sorted = [...entries].sort(
    (a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime(),
  );
  for (const e of sorted) {
    const d = new Date(e.entry_at);
    const k = dayKey(d);
    let s = byDay.get(k);
    if (!s) {
      s = {
        date: k,
        checkIn: null,
        checkOut: null,
        workedMin: 0,
        breakMin: 0,
        hadBreakStart: false,
      };
      byDay.set(k, s);
    }
    if (e.type === "check_in" && !s.checkIn) s.checkIn = d;
    if (e.type === "check_out") s.checkOut = d;
    if (e.type === "break_start") s.hadBreakStart = true;
  }
  // segunda passada para calcular blocos
  for (const s of byDay.values()) {
    const day = sorted.filter((e) => dayKey(new Date(e.entry_at)) === s.date);
    let lastBreakStart: Date | null = null;
    for (const e of day) {
      const t = new Date(e.entry_at);
      if (e.type === "break_start") lastBreakStart = t;
      if (e.type === "break_end" && lastBreakStart) {
        s.breakMin += Math.max(0, (t.getTime() - lastBreakStart.getTime()) / 60000);
        lastBreakStart = null;
      }
    }
    if (s.checkIn && s.checkOut) {
      const gross = (s.checkOut.getTime() - s.checkIn.getTime()) / 60000;
      s.workedMin = Math.max(0, gross - s.breakMin);
    }
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Analisa a conformidade CLT sobre um conjunto de marcações.
 * Considera somente dias com jornada encerrada (`check_out` presente)
 * para não gerar falso-positivo em jornada em curso.
 */
export function analyzeCltCompliance(entries: TimeEntry[]): CltViolation[] {
  const days = summarizeByDay(entries);
  const violations: CltViolation[] = [];

  for (let i = 0; i < days.length; i++) {
    const s = days[i];
    if (!s.checkOut) continue; // jornada em curso — não avalia

    // Intervalo intrajornada
    if (s.workedMin > 360) {
      // > 6h → 60min obrigatórios
      if (!s.hadBreakStart) {
        violations.push({
          code: "intraday_break_missing",
          severity: "critical",
          date: s.date,
          message: "Jornada acima de 6h exige intervalo mínimo de 1h. Nenhuma pausa registrada.",
          actualMinutes: 0,
          requiredMinutes: 60,
        });
      } else if (s.breakMin < 60) {
        violations.push({
          code: "intraday_break_too_short",
          severity: "warning",
          date: s.date,
          message: `Intervalo de ${Math.round(s.breakMin)}min é inferior ao mínimo legal de 60min.`,
          actualMinutes: Math.round(s.breakMin),
          requiredMinutes: 60,
        });
      }
    } else if (s.workedMin > 240 && s.breakMin < 15) {
      // 4h–6h → 15min
      violations.push({
        code: "intraday_break_too_short",
        severity: "warning",
        date: s.date,
        message: `Jornada entre 4h e 6h exige pausa mínima de 15min. Registrado: ${Math.round(s.breakMin)}min.`,
        actualMinutes: Math.round(s.breakMin),
        requiredMinutes: 15,
      });
    }

    // Jornada máxima diária
    if (s.workedMin > 600) {
      violations.push({
        code: "daily_hours_exceeded",
        severity: "critical",
        date: s.date,
        message: `Jornada de ${(s.workedMin / 60).toFixed(1)}h ultrapassa o limite legal de 10h (8h + 2h extra).`,
        actualMinutes: Math.round(s.workedMin),
        requiredMinutes: 600,
      });
    }

    // Interjornada: comparar check_out atual com check_in do próximo dia com jornada
    const next = days.slice(i + 1).find((d) => d.checkIn);
    if (next && next.checkIn && s.checkOut) {
      const gapMin = (next.checkIn.getTime() - s.checkOut.getTime()) / 60000;
      if (gapMin < 660) {
        violations.push({
          code: "interjornada_below_11h",
          severity: "critical",
          date: next.date,
          message: `Descanso entre jornadas de ${(gapMin / 60).toFixed(1)}h — mínimo legal é 11h.`,
          actualMinutes: Math.round(gapMin),
          requiredMinutes: 660,
        });
      }
    }
  }

  return violations.sort((a, b) => b.date.localeCompare(a.date));
}
