import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface CompensationAlertEntry {
  id: string;
  created_at: string;
  severity: string;
  balance_min: number;
  over_cap_min: number;
  under_cap_min: number;
  notified: boolean;
  notes: string | null;
}

export interface CompensationAlertsPage {
  entries: CompensationAlertEntry[];
  total: number;
}

interface Params {
  userId: string | null | undefined;
  severity?: string | null;
  limit?: number;
  offset?: number;
  enabled?: boolean;
}

export function useCompensationAlertsByUser({
  userId,
  severity = null,
  limit = 50,
  offset = 0,
  enabled = true,
}: Params) {
  return useQuery<CompensationAlertsPage>({
    queryKey: ["compensation-alerts-by-user", userId, severity, limit, offset],
    enabled: Boolean(enabled && userId),
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_compensation_alerts_by_user", {
        _user_id: userId as string,
        _severity: severity ?? undefined,
        _limit: limit,
        _offset: offset,
      });
      if (error) throw error;
      const rows = (data ?? []) as Array<Record<string, unknown>>;
      return {
        total: Number(rows[0]?.out_total_count ?? 0),
        entries: rows.map((r) => ({
          id: String(r.out_id),
          created_at: r.out_created_at as string,
          severity: r.out_severity as string,
          balance_min: Number(r.out_balance_min ?? 0),
          over_cap_min: Number(r.out_over_cap_min ?? 0),
          under_cap_min: Number(r.out_under_cap_min ?? 0),
          notified: Boolean(r.out_notified),
          notes: (r.out_notes as string | null) ?? null,
        })),
      };
    },
  });
}
