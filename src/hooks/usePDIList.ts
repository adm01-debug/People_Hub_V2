import { useEffect, useId, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import type { PDIAction, PDIPlan } from "./pdi.types";

export type { PDIAction, PDIPlan };

export function usePDIList() {
  const { user } = useAuth();
  const channelId = useId();
  const [plans, setPlans] = useState<PDIPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data: plansData, error } = await supabase
      .from("pdi_plans")
      .select(
        `*, employee:profiles!pdi_plans_employee_id_fkey(id, full_name, avatar_url, job_title)`
      )
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Erro ao carregar PDIs", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }

    const ids = (plansData || []).map((p) => p.id);
    const actionsByPlan: Record<string, PDIAction[]> = {};
    if (ids.length > 0) {
      const { data: actions } = await supabase
        .from("pdi_actions")
        .select("*")
        .in("plan_id", ids)
        .order("created_at", { ascending: true });
      (actions || []).forEach((a) => {
        actionsByPlan[a.plan_id] = actionsByPlan[a.plan_id] || [];
        actionsByPlan[a.plan_id].push(a as PDIAction);
      });
    }

    setPlans(
      (plansData || []).map((p) => ({ ...(p as unknown as PDIPlan), actions: actionsByPlan[p.id] || [] }))
    );
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`pdi-list-rt-${user.id}-${channelId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pdi_plans" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "pdi_actions" }, () => fetchAll())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          console.warn("[pdi-list] realtime subscribe status:", status);
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchAll, channelId]);

  return { plans, loading, refetch: fetchAll };
}
