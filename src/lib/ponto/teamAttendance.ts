import { todaysWorkedMinutes, type WorkedMinutesEntry } from "./workedMinutes";

export interface TeamAttendanceProfileInput {
  id: string;
  full_name: string | null;
  email: string | null;
}

export interface TeamAttendanceEntryInput extends WorkedMinutesEntry {
  user_id: string;
}

export interface TeamAttendanceDay {
  date: string;
  workedMin: number;
}

export interface TeamAttendanceRow {
  userId: string;
  name: string;
  email: string;
  days: TeamAttendanceDay[];
  totalMin: number;
  avgMin: number;
  daysWorked: number;
}

export interface TeamAttendanceData {
  rows: TeamAttendanceRow[];
  days: string[];
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildDayList(windowDays: number, now: Date = new Date()): string[] {
  const days: string[] = [];
  const base = new Date(now);
  base.setHours(0, 0, 0, 0);
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(d.getDate() - i);
    days.push(toDayKey(d));
  }
  return days;
}

function workedMinutesForDate(
  entries: WorkedMinutesEntry[],
  date: Date,
  now: Date,
): number {
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  const ref = date.toDateString() === now.toDateString() ? now : endOfDay;
  return todaysWorkedMinutes(entries, ref);
}

/**
 * Função pura de agregação: dada lista de profiles do time e time_entries,
 * retorna o dataset do heatmap. Exposta separadamente do hook para permitir
 * testes de regressão sem mockar Supabase.
 */
export function aggregateTeamAttendance(args: {
  profiles: TeamAttendanceProfileInput[];
  entries: TeamAttendanceEntryInput[];
  windowDays: number;
  now?: Date;
}): TeamAttendanceData {
  const now = args.now ?? new Date();
  const days = buildDayList(args.windowDays, now);

  const byUser = new Map<string, WorkedMinutesEntry[]>();
  for (const e of args.entries) {
    const arr = byUser.get(e.user_id) ?? [];
    arr.push({ type: e.type, entry_at: e.entry_at });
    byUser.set(e.user_id, arr);
  }

  const rows: TeamAttendanceRow[] = args.profiles.map((p) => {
    const userEntries = byUser.get(p.id) ?? [];
    const dayCells: TeamAttendanceDay[] = days.map((iso) => {
      const [y, m, d] = iso.split("-").map(Number);
      const date = new Date(y, m - 1, d);
      return { date: iso, workedMin: workedMinutesForDate(userEntries, date, now) };
    });
    const total = dayCells.reduce((s, c) => s + c.workedMin, 0);
    const worked = dayCells.filter((c) => c.workedMin > 0).length;
    return {
      userId: p.id,
      name: p.full_name ?? p.email ?? "Sem nome",
      email: p.email ?? "",
      days: dayCells,
      totalMin: total,
      avgMin: worked > 0 ? Math.round(total / worked) : 0,
      daysWorked: worked,
    };
  });

  rows.sort((a, b) => b.totalMin - a.totalMin);
  return { rows, days };
}
