import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

export type ObjectiveScope = "individual" | "team" | "company";
export type ObjectiveStatus = "not_started" | "in_progress" | "at_risk" | "completed" | "cancelled";

export type KeyResult = {
  id: string;
  objective_id: string;
  title: string;
  metric: string | null;
  start_value: number;
  current_value: number;
  target_value: number;
  progress: number;
};

export type Objective = {
  id: string;
  title: string;
  description: string | null;
  owner_id: string;
  scope: ObjectiveScope;
  period: string;
  team: string | null;
  status: ObjectiveStatus;
  progress: number;
  created_at: string;
  updated_at: string;
  owner?: { id: string; full_name: string; avatar_url: string | null };
  key_results: KeyResult[];
};

export type KRUpdate = {
  id: string;
  key_result_id: string;
  user_id: string;
  previous_value: number;
  new_value: number;
  comment: string | null;
  created_at: string;
};

export function useObjectives(filters?: { scope?: "mine" | "team" | "company" | "all"; period?: string }) {
  const { user } = useAuth();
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
    const list = (data ?? []) as unknown as Objective[];
    setObjectives(list);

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
    const scopeKey = filters?.scope ?? "all";
    const periodKey = filters?.period ?? "all";
    const ch = supabase
      .channel(`objectives-rt-${user.id}-${scopeKey}-${periodKey}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "objectives" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "key_results" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "key_result_updates" }, () => fetchAll())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, filters?.scope, filters?.period, fetchAll]);

  const createObjective = async (input: {
    title: string;
    description?: string;
    scope: ObjectiveScope;
    period: string;
    team?: string;
  }) => {
    if (!user) return;
    const { error } = await supabase.from("objectives").insert({
      title: input.title,
      description: input.description ?? null,
      scope: input.scope,
      period: input.period,
      team: input.team ?? null,
      owner_id: user.id,
      status: "in_progress",
    });
    if (error) {
      toast({ title: "Erro ao criar objetivo", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Objetivo criado!" });
    fetchAll();
  };

  const updateObjective = async (id: string, patch: Partial<Pick<Objective, "title" | "description" | "status" | "period" | "team" | "scope">>) => {
    const { error } = await supabase.from("objectives").update(patch).eq("id", id);
    if (error) toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
    else fetchAll();
  };

  const deleteObjective = async (id: string) => {
    const { error } = await supabase.from("objectives").delete().eq("id", id);
    if (error) toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Objetivo excluído" });
      fetchAll();
    }
  };

  const createKeyResult = async (input: {
    objective_id: string;
    title: string;
    metric?: string;
    start_value: number;
    target_value: number;
    current_value?: number;
  }) => {
    const { error } = await supabase.from("key_results").insert({
      objective_id: input.objective_id,
      title: input.title,
      metric: input.metric ?? null,
      start_value: input.start_value,
      target_value: input.target_value,
      current_value: input.current_value ?? input.start_value,
    });
    if (error) toast({ title: "Erro ao criar Key Result", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Key Result criado!" });
      fetchAll();
    }
  };

  const deleteKeyResult = async (id: string) => {
    const { error } = await supabase.from("key_results").delete().eq("id", id);
    if (error) toast({ title: "Erro ao excluir KR", description: error.message, variant: "destructive" });
    else fetchAll();
  };

  const updateKeyResultProgress = async (input: { kr_id: string; previous_value: number; new_value: number; comment?: string }) => {
    if (!user) return;
    const { error: insertErr } = await supabase.from("key_result_updates").insert({
      key_result_id: input.kr_id,
      user_id: user.id,
      previous_value: input.previous_value,
      new_value: input.new_value,
      comment: input.comment ?? null,
    });
    if (insertErr) {
      toast({ title: "Erro ao registrar atualização", description: insertErr.message, variant: "destructive" });
      return;
    }
    const { error: updErr } = await supabase
      .from("key_results")
      .update({ current_value: input.new_value })
      .eq("id", input.kr_id);
    if (updErr) {
      toast({ title: "Erro ao atualizar progresso", description: updErr.message, variant: "destructive" });
      return;
    }
    toast({ title: "Progresso atualizado!" });
    fetchAll();
  };

  const getKRUpdates = async (kr_id: string): Promise<KRUpdate[]> => {
    const { data, error } = await supabase
      .from("key_result_updates")
      .select("*")
      .eq("key_result_id", kr_id)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) return [];
    return (data ?? []) as KRUpdate[];
  };

  return {
    objectives,
    periods,
    loading,
    refetch: fetchAll,
    createObjective,
    updateObjective,
    deleteObjective,
    createKeyResult,
    deleteKeyResult,
    updateKeyResultProgress,
    getKRUpdates,
  };
}
