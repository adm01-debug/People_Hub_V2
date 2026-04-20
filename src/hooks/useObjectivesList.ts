import { useEffect, useId, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import type { Objective } from "./objectives.types";

export type { Objective, KeyResult, KRUpdate, ObjectiveScope, ObjectiveStatus } from "./objectives.types";

export function useObjectivesList(filters?: { scope?: "mine" | "team" | "company" | "all"; period?: string }) {
  const { user } = useAuth();
  const channelId = useId();
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [periods, setPeriods] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let query = supabase
      .from("objectives")
      .select("*, owner:profiles!objectives_owner_id_fkey(id, full_name, avatar_url), key_results(*)")
      .order("created_at", { ascending: false });

    if (filters?.scope === "mine") query = query.eq("owner_id", user.id);
    else if (filters?.scope === "team") query = query.eq("scope", "team");
    else if (filters?.scope === "company") query = query.eq("scope", "company");

    if (filters?.period) query = query.eq("period", filters.period);

    const { data, error } = await query;
    if (error) {
      toast({ title: "Erro ao carregar objetivos", description: error.message, variant: "destructive" });
      setLoading(false);
      return;
    }
    setObjectives((data ?? []) as unknown as Objective[]);

    const { data: periodsData } = await supabase.from("objectives").select("period");
    const uniq = Array.from(new Set((periodsData ?? []).map((p: any) => p.period))).sort().reverse();
    setPeriods(uniq);
    setLoading(false);
  }, [user, filters?.scope, filters?.period]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`objectives-rt-${user.id}-${channelId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "objectives" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "key_results" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "key_result_updates" }, () => fetchAll())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          console.warn(`[objectives-rt-${user.id}] realtime subscribe status:`, status);
        }
      });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, filters?.scope, filters?.period, fetchAll, channelId]);

  return { objectives, periods, loading, refetch: fetchAll };
}
