import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { todaysWorkedMinutes, type WorkedMinutesEntry } from "@/lib/ponto/workedMinutes";

export interface TeamAttendanceDay {
  date: string; // yyyy-mm-dd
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
  days: string[]; // yyyy-mm-dd, ordenado asc
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Calcula minutos trabalhados por dia usando a MESMA lógica do dashboard
 * individual (`todaysWorkedMinutes`). Para dias passados, usa o final do dia
 * como "now" para fechar qualquer intervalo aberto de forma conservadora.
 */
function workedMinutesForDate(entries: WorkedMinutesEntry[], date: Date): number {
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  const today = new Date();
  const ref = date.toDateString() === today.toDateString() ? today : endOfDay;
  return todaysWorkedMinutes(entries, ref);
}

/**
 * Retorna o heatmap de assiduidade do time do gestor autenticado para os
 * últimos `windowDays` dias. Admins veem toda a empresa. RLS já filtra
 * `time_entries` conforme papel — este hook apenas agrupa.
 */
export function useTeamAttendance(windowDays: number = 30) {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");

  return useQuery<TeamAttendanceData>({
    queryKey: ["team_attendance", user?.id, windowDays, isAdmin],
    queryFn: async () => {
      if (!user) return { rows: [], days: [] };

      // 1. Determinar universo de colaboradores (reports diretos ou empresa).
      let profilesQuery = supabase.from("profiles").select("id, full_name, email");
      if (!isAdmin) profilesQuery = profilesQuery.eq("manager_id", user.id);
      const { data: profs, error: profErr } = await profilesQuery;
      if (profErr) throw profErr;
      const reports = (profs ?? []).filter((p) => p.id !== user.id);
      if (reports.length === 0) {
        return { rows: [], days: buildDayList(windowDays) };
      }

      // 2. Fetch time_entries dos últimos windowDays para esses users.
      const since = new Date();
      since.setDate(since.getDate() - (windowDays - 1));
      since.setHours(0, 0, 0, 0);
      const userIds = reports.map((r) => r.id);
      const { data: entries, error: entriesErr } = await supabase
        .from("time_entries")
        .select("user_id, type, entry_at")
        .in("user_id", userIds)
        .gte("entry_at", since.toISOString());
      if (entriesErr) throw entriesErr;

      // 3. Agrupar por usuário e por dia.
      const byUser = new Map<string, WorkedMinutesEntry[]>();
      for (const e of entries ?? []) {
        const arr = byUser.get(e.user_id) ?? [];
        arr.push({ type: e.type, entry_at: e.entry_at });
        byUser.set(e.user_id, arr);
      }

      const days = buildDayList(windowDays);

      const rows: TeamAttendanceRow[] = reports.map((p) => {
        const userEntries = byUser.get(p.id) ?? [];
        const dayCells: TeamAttendanceDay[] = days.map((iso) => {
          const [y, m, d] = iso.split("-").map(Number);
          const date = new Date(y, m - 1, d);
          const worked = workedMinutesForDate(userEntries, date);
          return { date: iso, workedMin: worked };
        });
        const total = dayCells.reduce((sum, c) => sum + c.workedMin, 0);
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

      // Ordena por total desc para destacar quem mais entrega horas.
      rows.sort((a, b) => b.totalMin - a.totalMin);

      return { rows, days };
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

function buildDayList(windowDays: number): string[] {
  const days: string[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(toDayKey(d));
  }
  return days;
}
