import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

export type PDIAction = {
  id: string;
  plan_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
};

export type PDIPlan = {
  id: string;
  employee_id: string;
  title: string;
  focus_area: string | null;
  start_date: string;
  end_date: string;
  status: "draft" | "active" | "completed" | "cancelled";
  progress: number;
  created_at: string;
  updated_at: string;
  employee?: { id: string; full_name: string; avatar_url: string | null; job_title: string | null };
  actions?: PDIAction[];
};

export function usePDI() {
  const { user } = useAuth();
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
    let actionsByPlan: Record<string, PDIAction[]> = {};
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
      .channel(`pdi-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pdi_plans" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "pdi_actions" }, () => fetchAll())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchAll]);

  const createPlan = useCallback(
    async (input: {
      title: string;
      focus_area?: string | null;
      start_date: string;
      end_date: string;
      employee_id?: string;
      status?: PDIPlan["status"];
    }) => {
      if (!user) return false;
      const { error } = await supabase.from("pdi_plans").insert({
        title: input.title,
        focus_area: input.focus_area || null,
        start_date: input.start_date,
        end_date: input.end_date,
        employee_id: input.employee_id || user.id,
        status: input.status || "active",
      });
      if (error) {
        toast({ title: "Erro ao criar PDI", description: error.message, variant: "destructive" });
        return false;
      }
      toast({ title: "PDI criado!", description: "Adicione ações para começar." });
      fetchAll();
      return true;
    },
    [user, fetchAll]
  );

  const updatePlan = useCallback(
    async (id: string, patch: Partial<Pick<PDIPlan, "title" | "focus_area" | "start_date" | "end_date" | "status">>) => {
      const { error } = await supabase.from("pdi_plans").update(patch).eq("id", id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        return false;
      }
      fetchAll();
      return true;
    },
    [fetchAll]
  );

  const deletePlan = useCallback(
    async (id: string) => {
      await supabase.from("pdi_actions").delete().eq("plan_id", id);
      const { error } = await supabase.from("pdi_plans").delete().eq("id", id);
      if (error) {
        toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
        return false;
      }
      toast({ title: "PDI excluído" });
      fetchAll();
      return true;
    },
    [fetchAll]
  );

  const createAction = useCallback(
    async (input: { plan_id: string; title: string; description?: string | null; due_date?: string | null }) => {
      const { error } = await supabase.from("pdi_actions").insert({
        plan_id: input.plan_id,
        title: input.title,
        description: input.description || null,
        due_date: input.due_date || null,
      });
      if (error) {
        toast({ title: "Erro ao criar ação", description: error.message, variant: "destructive" });
        return false;
      }
      fetchAll();
      return true;
    },
    [fetchAll]
  );

  const toggleAction = useCallback(
    async (actionId: string, completed: boolean) => {
      const { error } = await supabase
        .from("pdi_actions")
        .update({ completed, completed_at: completed ? new Date().toISOString() : null })
        .eq("id", actionId);
      if (error) {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
        return false;
      }
      fetchAll();
      return true;
    },
    [fetchAll]
  );

  const deleteAction = useCallback(
    async (actionId: string) => {
      const { error } = await supabase.from("pdi_actions").delete().eq("id", actionId);
      if (error) {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
        return false;
      }
      fetchAll();
      return true;
    },
    [fetchAll]
  );

  return {
    plans,
    loading,
    createPlan,
    updatePlan,
    deletePlan,
    createAction,
    toggleAction,
    deleteAction,
    refetch: fetchAll,
  };
}
