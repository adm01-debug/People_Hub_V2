import { describe, it, expect } from "vitest";
import {
  aggregateTeamAttendance,
  buildDayList,
} from "@/lib/ponto/teamAttendance";

// "Now" fixo para determinismo — quarta-feira, 15/07/2026 às 14:00 local.
const NOW = new Date(2026, 6, 15, 14, 0, 0, 0);

function iso(d: Date, h: number, m: number = 0): string {
  const x = new Date(d);
  x.setHours(h, m, 0, 0);
  return x.toISOString();
}

function daysAgo(n: number): Date {
  const d = new Date(NOW);
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

describe("aggregateTeamAttendance", () => {
  it("retorna janela de dias na ordem cronológica ascendente", () => {
    const days = buildDayList(7, NOW);
    expect(days).toHaveLength(7);
    expect(days[6]).toBe("2026-07-15"); // último = hoje
    expect(new Date(days[0]).getTime()).toBeLessThan(new Date(days[6]).getTime());
  });

  it("sem colaboradores retorna rows vazio mas mantém eixo de dias", () => {
    const data = aggregateTeamAttendance({
      profiles: [],
      entries: [],
      windowDays: 14,
      now: NOW,
    });
    expect(data.rows).toEqual([]);
    expect(data.days).toHaveLength(14);
  });

  it("calcula minutos por dia com par check_in/check_out completo", () => {
    const d = daysAgo(2);
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "ana@x.com" }],
      entries: [
        { user_id: "u1", type: "check_in", entry_at: iso(d, 9) },
        { user_id: "u1", type: "check_out", entry_at: iso(d, 17) },
      ],
      windowDays: 7,
      now: NOW,
    });
    expect(data.rows).toHaveLength(1);
    const row = data.rows[0];
    const cell = row.days.find((c) => c.date === "2026-07-13");
    expect(cell?.workedMin).toBe(480); // 8h
    expect(row.totalMin).toBe(480);
    expect(row.daysWorked).toBe(1);
    expect(row.avgMin).toBe(480);
  });

  it("desconta intervalo (break_start/break_end)", () => {
    const d = daysAgo(1);
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "a@x" }],
      entries: [
        { user_id: "u1", type: "check_in", entry_at: iso(d, 9) },
        { user_id: "u1", type: "break_start", entry_at: iso(d, 12) },
        { user_id: "u1", type: "break_end", entry_at: iso(d, 13) },
        { user_id: "u1", type: "check_out", entry_at: iso(d, 18) },
      ],
      windowDays: 3,
      now: NOW,
    });
    const cell = data.rows[0].days.find((c) => c.date === "2026-07-14");
    // 9→12 (180) + 13→18 (300) = 480
    expect(cell?.workedMin).toBe(480);
  });

  it("dia sem marcação fica com 0 minutos e não conta como daysWorked", () => {
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "a@x" }],
      entries: [],
      windowDays: 5,
      now: NOW,
    });
    const row = data.rows[0];
    expect(row.days.every((c) => c.workedMin === 0)).toBe(true);
    expect(row.daysWorked).toBe(0);
    expect(row.avgMin).toBe(0);
    expect(row.totalMin).toBe(0);
  });

  it("intervalo aberto no dia atual soma até `now`", () => {
    // check_in às 9h de hoje, sem check_out → deve somar 5h até 14h
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "a@x" }],
      entries: [{ user_id: "u1", type: "check_in", entry_at: iso(NOW, 9) }],
      windowDays: 3,
      now: NOW,
    });
    const cell = data.rows[0].days.find((c) => c.date === "2026-07-15");
    expect(cell?.workedMin).toBe(300); // 5h
  });

  it("intervalo aberto em dia PASSADO fecha no fim do dia (23:59)", () => {
    const d = daysAgo(3);
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "a@x" }],
      entries: [{ user_id: "u1", type: "check_in", entry_at: iso(d, 9) }],
      windowDays: 7,
      now: NOW,
    });
    const cell = data.rows[0].days.find((c) => c.date === "2026-07-12");
    // 9h → 23:59:59 ≈ 14h 59m = 899 min
    expect(cell?.workedMin).toBeGreaterThanOrEqual(898);
    expect(cell?.workedMin).toBeLessThanOrEqual(900);
  });

  it("ordena rows por totalMin desc", () => {
    const d = daysAgo(1);
    const data = aggregateTeamAttendance({
      profiles: [
        { id: "u1", full_name: "Menos", email: "a@x" },
        { id: "u2", full_name: "Mais", email: "b@x" },
      ],
      entries: [
        { user_id: "u1", type: "check_in", entry_at: iso(d, 9) },
        { user_id: "u1", type: "check_out", entry_at: iso(d, 11) },
        { user_id: "u2", type: "check_in", entry_at: iso(d, 8) },
        { user_id: "u2", type: "check_out", entry_at: iso(d, 18) },
      ],
      windowDays: 3,
      now: NOW,
    });
    expect(data.rows[0].userId).toBe("u2");
    expect(data.rows[1].userId).toBe("u1");
  });

  it("ignora entradas de outros usuários por segurança de agrupamento", () => {
    const d = daysAgo(1);
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "a@x" }],
      entries: [
        { user_id: "u1", type: "check_in", entry_at: iso(d, 9) },
        { user_id: "u1", type: "check_out", entry_at: iso(d, 10) },
        { user_id: "outro", type: "check_in", entry_at: iso(d, 8) },
        { user_id: "outro", type: "check_out", entry_at: iso(d, 20) },
      ],
      windowDays: 3,
      now: NOW,
    });
    expect(data.rows[0].totalMin).toBe(60);
  });

  it("fallback de nome usa email quando full_name é null", () => {
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: null, email: "sem-nome@x.com" }],
      entries: [],
      windowDays: 3,
      now: NOW,
    });
    expect(data.rows[0].name).toBe("sem-nome@x.com");
  });

  it("entradas duplicadas (dois check_in seguidos) não inflacionam total", () => {
    const d = daysAgo(1);
    const data = aggregateTeamAttendance({
      profiles: [{ id: "u1", full_name: "Ana", email: "a@x" }],
      entries: [
        { user_id: "u1", type: "check_in", entry_at: iso(d, 9) },
        { user_id: "u1", type: "check_in", entry_at: iso(d, 9, 30) },
        { user_id: "u1", type: "check_out", entry_at: iso(d, 17) },
      ],
      windowDays: 3,
      now: NOW,
    });
    const cell = data.rows[0].days.find((c) => c.date === "2026-07-14");
    // primeiro check_in às 9h vale, segundo é ignorado; 9→17 = 480
    expect(cell?.workedMin).toBe(480);
  });
});
