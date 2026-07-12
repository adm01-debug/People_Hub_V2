import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  aggregateTeamAttendance,
  buildDayList,
  type TeamAttendanceData,
} from "@/lib/ponto/teamAttendance";

export type {
  TeamAttendanceDay,
  TeamAttendanceRow,
  TeamAttendanceData,
} from "@/lib/ponto/teamAttendance";

/**
 * Retorna o heatmap de assiduidade do time do gestor autenticado para os
 * últimos `windowDays` dias. Admins veem toda a empresa. RLS já filtra
 * `time_entries` conforme papel — este hook apenas orquestra a busca e
 * delega a agregação à função pura `aggregateTeamAttendance`.
 */
export function useTeamAttendance(windowDays: number = 30) {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");

  return useQuery<TeamAttendanceData>({
    queryKey: ["team_attendance", user?.id, windowDays, isAdmin],
    queryFn: async () => {
      if (!user) return { rows: [], days: [] };

      let profilesQuery = supabase.from("profiles").select("id, full_name, email");
      if (!isAdmin) profilesQuery = profilesQuery.eq("manager_id", user.id);
      const { data: profs, error: profErr } = await profilesQuery;
      if (profErr) throw profErr;
      const reports = (profs ?? []).filter((p) => p.id !== user.id);
      if (reports.length === 0) {
        return { rows: [], days: buildDayList(windowDays) };
      }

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

      return aggregateTeamAttendance({
        profiles: reports,
        entries: entries ?? [],
        windowDays,
      });
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}
