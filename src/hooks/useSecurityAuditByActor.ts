import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface SecurityAuditByActorEntry {
  id: string;
  created_at: string;
  action: string;
  target_table: string | null;
  target_id: string | null;
  target_user_id: string | null;
  target_user_name: string | null;
  target_user_email: string | null;
  old_data: unknown;
  new_data: unknown;
}

export interface SecurityAuditByActorPage {
  entries: SecurityAuditByActorEntry[];
  total: number;
}

interface Params {
  actorId: string | null | undefined;
  action?: string | null;
  since?: string | null;
  until?: string | null;
  limit?: number;
  offset?: number;
  enabled?: boolean;
}

export function useSecurityAuditByActor({
  actorId,
  action = null,
  since = null,
  until = null,
  limit = 50,
  offset = 0,
  enabled = true,
}: Params) {
  return useQuery<SecurityAuditByActorPage>({
    queryKey: ["security-audit-by-actor", actorId, action, since, until, limit, offset],
    enabled: Boolean(enabled && actorId),
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_security_audit_by_actor", {
        _actor_id: actorId as string,
        _action: action ?? undefined,
        _since: since ?? undefined,
        _until: until ?? undefined,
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
          action: r.out_action as string,
          target_table: (r.out_target_table as string | null) ?? null,
          target_id: (r.out_target_id as string | null) ?? null,
          target_user_id: (r.out_target_user_id as string | null) ?? null,
          target_user_name: (r.out_target_user_name as string | null) ?? null,
          target_user_email: (r.out_target_user_email as string | null) ?? null,
          old_data: r.out_old_data,
          new_data: r.out_new_data,
        })),
      };
    },
  });
}
