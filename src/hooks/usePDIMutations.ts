import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import type { PDIPlan, PDIActionType, PDIPriority } from "./pdi.types";

/**
 * Mutation-only hook. No state, no realtime subscription.
 * Safe to call in any child component — the central usePDIList subscription
 * propagates updates to the UI.
 */
export function usePDIMutations() {
  const { user } = useAuth();
  const announceSuccess = useAnnounceSuccess();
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
      announceSuccess("Plano PDI criado");
      return true;
    },
    [user, announceSuccess, announceError]
  );

  const updatePlan = useCallback(
    async (
      id: string,
      patch: Partial<Pick<PDIPlan, "title" | "focus_area" | "start_date" | "end_date" | "status">>,
      version: number
    ) => {
      const { error } = await supabase
        .from("pdi_plans")
        .update(patch)
        .eq("id", id)
        .eq("version", version);

      if (error) {
        if (error.code === "PGRST116" || (error.message && error.message.includes("0 rows updated"))) {
          toast({ title: "Conflito de edição", description: "Este plano foi alterado por outra pessoa. Recarregue a página.", variant: "destructive" });
        } else {
          toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
        }
        return false;
      }
      if (patch.status === "completed") {
        announceSuccess("Plano PDI concluído");
      } else if (patch.status === "cancelled") {
        announceSuccess("Plano PDI cancelado");
      }
      return true;
    },
    [announceSuccess]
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
    announceSuccess("Plano PDI excluído");
    return true;
  }, [announceSuccess, announceError]);

  const createAction = useCallback(
    async (input: { 
      plan_id: string; 
      title: string; 
      description?: string | null; 
      due_date?: string | null;
      action_type?: PDIActionType;
      external_link?: string | null;
      priority?: PDIPriority;
    }) => {
      const { error } = await supabase.from("pdi_actions").insert({
        plan_id: input.plan_id,
        title: input.title,
        description: input.description || null,
        due_date: input.due_date || null,
        action_type: input.action_type || 'other',
        external_link: input.external_link || null,
        priority: input.priority || 'medium',
      });
      if (error) {
        toast({ title: "Erro ao criar ação", description: error.message, variant: "destructive" });
        announceError("Erro ao criar ação do PDI");
        return false;
      }
      announceSuccess("Ação do PDI criada");
      return true;
    },
    [announceSuccess, announceError]
  );

  const toggleAction = useCallback(async (actionId: string, completed: boolean, version: number) => {
    const { error } = await supabase
      .from("pdi_actions")
      .update({ completed, completed_at: completed ? new Date().toISOString() : null })
      .eq("id", actionId)
      .eq("version", version);

    if (error) {
      if (error.code === "PGRST116" || (error.message && error.message.includes("0 rows updated"))) {
        toast({ title: "Conflito de edição", description: "Esta ação foi alterada em outra aba.", variant: "destructive" });
      } else {
        toast({ title: "Erro", description: error.message, variant: "destructive" });
      }
      return false;
    }
    if (completed) announceSuccess("Ação do PDI concluída");
    return true;
  }, [announceSuccess]);

  const deleteAction = useCallback(async (actionId: string) => {
    const { error } = await supabase.from("pdi_actions").delete().eq("id", actionId);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      announceError("Erro ao excluir ação do PDI");
      return false;
    }
    announceSuccess("Ação do PDI excluída");
    return true;
  }, [announceSuccess, announceError]);

  return { createPlan, updatePlan, deletePlan, createAction, toggleAction, deleteAction };
}

