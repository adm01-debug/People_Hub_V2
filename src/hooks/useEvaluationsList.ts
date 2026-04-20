import { useEffect, useId, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Cycle, Competency, EvaluationRow, Rating } from "./evaluations.types";

export type { Cycle, Competency, EvaluationRow, Rating };

/**
 * Lightweight standalone fetcher for one evaluation's ratings.
 * Useful for analytics aggregations on the list page without mounting the detail hook.
 */
export async function fetchEvaluationRatings(evaluationId: string): Promise<Rating[]> {
  const { data } = await supabase
    .from("evaluation_ratings")
    .select("*")
    .eq("evaluation_id", evaluationId);
  return (data || []) as Rating[];
}

export function useEvaluationsList() {
  const { user } = useAuth();
  const channelId = useId();
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [cyclesRes, compsRes, evalsRes] = await Promise.all([
      supabase.from("evaluation_cycles").select("*").order("start_date", { ascending: false }),
      supabase.from("competencies").select("*").order("name"),
      supabase
        .from("evaluations")
        .select(
          `*,
          evaluator:profiles!evaluations_evaluator_id_fkey(id, full_name, avatar_url, job_title),
          evaluee:profiles!evaluations_evaluee_id_fkey(id, full_name, avatar_url, job_title),
          cycle:evaluation_cycles!evaluations_cycle_id_fkey(*)`
        )
        .or(`evaluator_id.eq.${user.id},evaluee_id.eq.${user.id}`)
        .order("created_at", { ascending: false }),
    ]);

    if (cyclesRes.data) setCycles(cyclesRes.data as Cycle[]);
    if (compsRes.data) setCompetencies(compsRes.data as Competency[]);
    if (evalsRes.data) setEvaluations(evalsRes.data as unknown as EvaluationRow[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`evaluations-list-rt-${user.id}-${channelId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "evaluations" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "evaluation_ratings" }, () => fetchAll())
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          console.warn(`[evaluations-list-rt-${user.id}] realtime subscribe status:`, status);
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchAll, channelId]);

  return {
    cycles,
    competencies,
    evaluations,
    loading,
    refetch: fetchAll,
    fetchEvaluationRatings,
  };
}
