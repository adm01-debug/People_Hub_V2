import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { logger } from "@/lib/logger";
import type { Objective, ObjectiveScope, KRUpdate } from "./objectives.types";

export function useObjectiveMutations() {
  const { user } = useAuth();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();

  const createObjective = async (input: {
    title: string;
    description?: string;
    scope: ObjectiveScope;
    period: string;
    team?: string;
    start_date?: string | null;
    end_date?: string | null;
  }) => {
    if (!user) return false;
    const { error } = await supabase.from("objectives").insert({
      title: input.title,
      description: input.description ?? null,
      scope: input.scope,
      period: input.period,
      team: input.team ?? null,
      owner_id: user.id,
      status: "in_progress",
      start_date: input.start_date ?? null,
      end_date: input.end_date ?? null,
    });
    if (error) {
      logger.error("[Objectives] Erro ao criar objetivo", error);
      toast({ title: "Erro ao criar objetivo", description: error.message, variant: "destructive" });
      announceError("Erro ao criar objetivo");
      return false;
    }
    toast({ title: "Objetivo criado!" });
    announceSuccess("Objetivo criado com sucesso");
    return true;
  };

  const updateObjective = async (
    id: string,
    patch: Partial<Pick<Objective, "title" | "description" | "status" | "period" | "team" | "scope">>,
    version: number,
  ) => {
    const { error } = await supabase.from("objectives").update(patch).eq("id", id).eq("version", version);
    if (error) {
      logger.error("[Objectives] Erro ao atualizar objetivo", { id, error });
      if (error.code === "PGRST116" || (error.message && error.message.includes("0 rows updated"))) {
        toast({ title: "Conflito de edição", description: "Este objetivo foi alterado por outra pessoa. Recarregue a página.", variant: "destructive" });
      } else {
        toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
      }
    }
  };

  const deleteObjective = async (id: string) => {
    const { error } = await supabase.from("objectives").delete().eq("id", id);
    if (error) {
      logger.error("[Objectives] Erro ao excluir objetivo", { id, error });
      toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
      announceError("Erro ao excluir objetivo");
    } else {
      toast({ title: "Objetivo excluído" });
      announceSuccess("Objetivo excluído");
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
    if (error) {
      logger.error("[Objectives] Erro ao criar Key Result", error);
      toast({ title: "Erro ao criar Key Result", description: error.message, variant: "destructive" });
      announceError("Erro ao criar Key Result");
    } else {
      toast({ title: "Key Result criado!" });
      announceSuccess("Key Result criado");
    }
  };

  const deleteKeyResult = async (id: string) => {
    const { error } = await supabase.from("key_results").delete().eq("id", id);
    if (error) {
      logger.error("[Objectives] Erro ao excluir KR", { id, error });
      toast({ title: "Erro ao excluir KR", description: error.message, variant: "destructive" });
    }
  };

  const updateKeyResultProgress = async (input: {
    kr_id: string;
    previous_value: number;
    new_value: number;
    version: number;
    comment?: string;
  }) => {
    if (!user) return;
    const { error: insertErr } = await supabase.from("key_result_updates").insert({
      key_result_id: input.kr_id,
      user_id: user.id,
      previous_value: input.previous_value,
      new_value: input.new_value,
      comment: input.comment ?? null,
    });
    if (insertErr) {
      logger.error("[Objectives] Erro ao registrar atualização de KR", insertErr);
      toast({ title: "Erro ao registrar atualização", description: insertErr.message, variant: "destructive" });
      announceError("Erro ao atualizar progresso");
      return;
    }
    const { error: updErr } = await supabase
      .from("key_results")
      .update({ current_value: input.new_value })
      .eq("id", input.kr_id)
      .eq("version", input.version);
    if (updErr) {
      logger.error("[Objectives] Conflito ao atualizar progresso de KR", updErr);
      toast({ title: "Conflito de edição", description: "Este Key Result foi alterado por outra pessoa.", variant: "destructive" });
      announceError("Erro ao atualizar progresso");
      return;
    }
    toast({ title: "Progresso atualizado!" });
    announceSuccess("Progresso do Key Result atualizado");
  };

  const getKRUpdates = async (kr_id: string): Promise<KRUpdate[]> => {
    const { data, error } = await supabase
      .from("key_result_updates")
      .select("*")
      .eq("key_result_id", kr_id)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) {
      logger.error("[Objectives] Erro ao buscar atualizações de KR", { kr_id, error });
      return [];
    }
    return (data ?? []) as KRUpdate[];
  };

  return {
    createObjective,
    updateObjective,
    deleteObjective,
    createKeyResult,
    deleteKeyResult,
    updateKeyResultProgress,
    getKRUpdates,
  };
}

