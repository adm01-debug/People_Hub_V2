import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { logger } from "@/lib/logger";
import type { Cycle } from "./evaluations.types";

export function useEvaluationMutations() {
  const { user } = useAuth();

  const upsertCycle = useCallback(
    async (input: Omit<Cycle, "id">, id?: string) => {
      if (!user) return null;

      const payload = {
        ...input,
        created_by: user.id,
      };

      if (id) {
        const { data, error } = await supabase
          .from("evaluation_cycles")
          .update(payload)
          .eq("id", id)
          .select()
          .single();

        if (error) {
          logger.error("[Evaluations] Erro ao atualizar ciclo", { id, error });
          toast.error("Erro ao atualizar ciclo: " + error.message);
          return null;
        }
        toast.success("Ciclo atualizado com sucesso!");
        return data as Cycle;
      } else {
        const { data, error } = await supabase
          .from("evaluation_cycles")
          .insert(payload)
          .select()
          .single();

        if (error) {
          logger.error("[Evaluations] Erro ao criar ciclo", error);
          toast.error("Erro ao criar ciclo: " + error.message);
          return null;
        }
        toast.success("Ciclo criado com sucesso!");
        return data as Cycle;
      }
    },
    [user]
  );

  const deleteCycle = useCallback(async (id: string) => {
    const { error } = await supabase.from("evaluation_cycles").delete().eq("id", id);
    if (error) {
      logger.error("[Evaluations] Erro ao excluir ciclo", { id, error });
      toast.error("Erro ao excluir ciclo: " + error.message);
      return false;
    }
    toast.success("Ciclo excluído!");
    return true;
  }, []);

  const createEvaluation = useCallback(
    async (input: {
      cycle_id: string;
      evaluator_id: string;
      evaluee_id: string;
      type: "self" | "peer" | "manager" | "subordinate";
    }) => {
      const { data, error } = await supabase
        .from("evaluations")
        .insert({
          ...input,
          status: "pending",
        })
        .select()
        .single();

      if (error) {
        logger.error("[Evaluations] Erro ao criar avaliação", error);
        toast.error("Erro ao criar avaliação: " + error.message);
        return null;
      }
      return data;
    },
    []
  );

  const bulkCreateEvaluations = useCallback(
    async (
      evaluations: Array<{
        cycle_id: string;
        evaluator_id: string;
        evaluee_id: string;
        type: "self" | "peer" | "manager" | "subordinate";
      }>
    ) => {
      const { data, error } = await supabase
        .from("evaluations")
        .insert(
          evaluations.map((e) => ({
            ...e,
            status: "pending" as const,
          }))
        )
        .select();

      if (error) {
        logger.error("[Evaluations] Erro ao criar avaliações em massa", error);
        toast.error("Erro ao criar avaliações em massa: " + error.message);
        return null;
      }
      toast.success(`${evaluations.length} avaliações geradas com sucesso!`);
      return data;
    },
    []
  );

  return {
    upsertCycle,
    deleteCycle,
    createEvaluation,
    bulkCreateEvaluations,
  };
}

