import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { typedRpc } from "@/lib/typedRpc";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";
import { toast } from "sonner";
import type {
  CycleCompetency,
  CycleProgressRow,
  EvaluationRow,
  WeightedScoreRow,
} from "@/hooks/evaluations.types";

export const cycleConfigKeys = {
  all: ["cycle-config"] as const,
  competencies: (cycleId: string) => [...cycleConfigKeys.all, "competencies", cycleId] as const,
  progress: (cycleId: string) => [...cycleConfigKeys.all, "progress", cycleId] as const,
  scores: (cycleId: string) => [...cycleConfigKeys.all, "scores", cycleId] as const,
};

/** Competências vinculadas a um ciclo, com peso. */
async function fetchCycleCompetencies(cycleId: string): Promise<CycleCompetency[]> {
  const { data, error } = await supabase
    .from("cycle_competencies")
    .select("id, cycle_id, competency_id, weight, position")
    .eq("cycle_id", cycleId)
    .order("position");
  if (error) throw error;
  return (data ?? []) as CycleCompetency[];
}

async function fetchProgress(cycleId: string): Promise<CycleProgressRow[]> {
  const { data, error } = await typedRpc("get_cycle_progress", { _cycle_id: cycleId });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    type: r.out_type as EvaluationRow["type"],
    total: Number(r.out_total ?? 0),
    submitted: Number(r.out_submitted ?? 0),
    inProgress: Number(r.out_in_progress ?? 0),
    pending: Number(r.out_pending ?? 0),
    completionPct: Number(r.out_completion_pct ?? 0),
  }));
}

async function fetchWeightedScores(cycleId: string): Promise<WeightedScoreRow[]> {
  const { data, error } = await typedRpc("get_weighted_scores", { _cycle_id: cycleId });
  if (error) throw new Error(error.message);
  const num = (v: number | null) => (v === null || v === undefined ? null : Number(v));
  return (data ?? []).map((r) => ({
    evalueeId: r.out_evaluee_id as string,
    evalueeName: (r.out_evaluee_name as string) ?? "—",
    department: (r.out_department as string | null) ?? null,
    scoreSelf: num(r.out_score_self as number | null),
    scoreManager: num(r.out_score_manager as number | null),
    scorePeer: num(r.out_score_peer as number | null),
    scoreSubordinate: num(r.out_score_subordinate as number | null),
    finalScore: num(r.out_final_score as number | null),
    submittedCount: Number(r.out_evaluations_submitted ?? 0),
  }));
}

/**
 * Configuração avançada de um ciclo: competências ponderadas, geração da
 * matriz de avaliadores, progresso de preenchimento e notas consolidadas.
 *
 * As três leituras são independentes e habilitadas apenas quando há usuário
 * autenticado e `cycleId` definido, evitando chamadas desnecessárias ao abrir
 * a aba de ciclos sem seleção.
 */
export function useCycleConfig(cycleId: string | null, options?: { withScores?: boolean }) {
  const { user, hasRole } = useAuth();
  const qc = useQueryClient();
  const enabled = !!user && !!cycleId;
  const canSeeProgress = hasRole("admin") || hasRole("gestor");

  const competenciesQuery = useQuery({
    queryKey: cycleConfigKeys.competencies(cycleId ?? ""),
    queryFn: () => fetchCycleCompetencies(cycleId!),
    enabled,
    staleTime: 60_000,
  });

  const progressQuery = useQuery({
    queryKey: cycleConfigKeys.progress(cycleId ?? ""),
    queryFn: () => fetchProgress(cycleId!),
    enabled: enabled && canSeeProgress,
    staleTime: 30_000,
  });

  const scoresQuery = useQuery({
    queryKey: cycleConfigKeys.scores(cycleId ?? ""),
    queryFn: () => fetchWeightedScores(cycleId!),
    enabled: enabled && !!options?.withScores,
    staleTime: 60_000,
  });

  const invalidate = useCallback(() => {
    if (!cycleId) return;
    qc.invalidateQueries({ queryKey: cycleConfigKeys.all });
  }, [qc, cycleId]);

  /** Substitui integralmente o conjunto de competências ponderadas do ciclo. */
  const saveCompetencies = useCallback(
    async (items: Array<{ competency_id: string; weight: number }>) => {
      if (!cycleId) return false;
      const { error: delError } = await supabase
        .from("cycle_competencies")
        .delete()
        .eq("cycle_id", cycleId);
      if (delError) {
        logger.error("[CycleConfig] Erro ao limpar competências", delError);
        toast.error("Erro ao salvar competências: " + delError.message);
        return false;
      }
      if (items.length > 0) {
        const { error } = await supabase.from("cycle_competencies").insert(
          items.map((it, idx) => ({
            cycle_id: cycleId,
            competency_id: it.competency_id,
            weight: it.weight,
            position: idx,
          })),
        );
        if (error) {
          logger.error("[CycleConfig] Erro ao inserir competências", error);
          toast.error("Erro ao salvar competências: " + error.message);
          return false;
        }
      }
      toast.success("Competências do ciclo atualizadas!");
      invalidate();
      return true;
    },
    [cycleId, invalidate],
  );

  /** Gera a matriz de avaliadores no banco conforme o tipo do ciclo. */
  const generateAssignments = useCallback(async () => {
    if (!cycleId) return null;
    const { data, error } = await typedRpc("generate_cycle_assignments", { _cycle_id: cycleId });
    if (error) {
      logger.error("[CycleConfig] Erro ao gerar matriz", error);
      toast.error("Erro ao gerar avaliações: " + error.message);
      return null;
    }
    const row = data?.[0];
    const created = Number(row?.out_created ?? 0);
    const skipped = Number(row?.out_skipped ?? 0);
    toast.success(`${created} avaliações geradas` + (skipped ? ` · ${skipped} já existiam` : ""));
    invalidate();
    return { created, skipped };
  }, [cycleId, invalidate]);

  return {
    cycleCompetencies: competenciesQuery.data ?? [],
    progress: progressQuery.data ?? [],
    scores: scoresQuery.data ?? [],
    loading: competenciesQuery.isPending,
    progressLoading: progressQuery.isPending && canSeeProgress,
    scoresLoading: scoresQuery.isPending && !!options?.withScores,
    canSeeProgress,
    saveCompetencies,
    generateAssignments,
    invalidate,
  };
}
