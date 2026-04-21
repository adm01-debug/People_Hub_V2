import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { useAnnounce, useAnnounceError } from "@/hooks/useAnnounce";
import type { PDIPlan } from "./pdi.types";

/**
 * Mutation-only hook. No state, no realtime subscription.
 * Safe to call in any child component — the central usePDIList subscription
 * propagates updates to the UI.
 */
export function usePDIMutations() {
  const { user } = useAuth();
  const announce = useAnnounce();
  const announceError = useAnnounceError();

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
        announceError("Erro ao criar plano");
        return false;
      }
      toast({ title: "PDI criado!", description: "Adicione ações para começar." });
      setTimeout(() => announce("Plano PDI criado", "assertive"), 120);
      return true;
    },
    [user, announce, announceError]
  );

  const updatePlan = useCallback(
    async (
      id: string,
      patch: Partial<Pick<PDIPlan, "title" | "focus_area" | "start_date" | "end_date" | "status">>
    ) => {
      const { error } = await supabase.from("pdi_plans").update(patch).eq("id", id);
      if (error) {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        return false;
      }
      if (patch.status === "completed") {
        setTimeout(() => announce("Plano PDI concluído", "assertive"), 120);
      } else if (patch.status === "cancelled") {
        setTimeout(() => announce("Plano PDI cancelado", "assertive"), 120);
      }
      return true;
    },
    [announce, announceError]
  );

  const deletePlan = useCallback(async (id: string) => {
    await supabase.from("pdi_actions").delete().eq("plan_id", id);
    const { error } = await supabase.from("pdi_plans").delete().eq("id", id);
    if (error) {
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
      announceError("Erro ao excluir plano PDI");
      return false;
    }
    toast({ title: "PDI excluído" });
    setTimeout(() => announce("Plano PDI excluído", "assertive"), 120);
    return true;
  }, [announce, announceError]);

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
        announceError("Erro ao adicionar ação");
        return false;
      }
      setTimeout(() => announce("Ação adicionada ao plano PDI", "assertive"), 120);
      return true;
    },
    [announce, announceError]
  );

  const toggleAction = useCallback(async (actionId: string, completed: boolean) => {
    const { error } = await supabase
      .from("pdi_actions")
      .update({ completed, completed_at: completed ? new Date().toISOString() : null })
      .eq("id", actionId);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return false;
    }
    if (completed) setTimeout(() => announce("Ação concluída", "assertive"), 120);
    return true;
  }, [announce, announceError]);

  const deleteAction = useCallback(async (actionId: string) => {
    const { error } = await supabase.from("pdi_actions").delete().eq("id", actionId);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      announceError("Erro ao excluir ação");
      return false;
    }
    setTimeout(() => announce("Ação excluída", "assertive"), 120);
    return true;
  }, [announce, announceError]);

  return { createPlan, updatePlan, deletePlan, createAction, toggleAction, deleteAction };
}
