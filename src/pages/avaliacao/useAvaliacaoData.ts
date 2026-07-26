import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useEvaluationsList } from "@/hooks/useEvaluationsList";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { daysUntil } from "./helpers";

/**
 * Radar de competências agregado no servidor (RPC `get_my_competency_radar`).
 * Antes: N+1 sequencial — uma consulta de ratings por avaliação recebida.
 * Agora: uma única chamada, com a média calculada em SQL e escopo garantido
 * pela RLS (SECURITY INVOKER + filtro `evaluee_id = auth.uid()`).
 */
async function fetchCompetencyRadar(): Promise<{ subject: string; score: number }[]> {
  const { data, error } = await supabase.rpc("get_my_competency_radar");
  if (error) throw error;
  return (data ?? []).map((row) => ({
    subject: row.competency_name,
    score: Number(row.avg_score),
  }));
}


export function useAvaliacaoData() {
  const { user } = useAuth();
  const { cycles, competencies, evaluations, loading } = useEvaluationsList();

  const activeCycle = cycles.find((c) => c.status === "active");

  const myToDo = useMemo(
    () => evaluations.filter((e) => e.evaluator_id === user?.id && e.status !== "submitted"),
    [evaluations, user],
  );
  const myReceived = useMemo(
    () => evaluations.filter((e) => e.evaluee_id === user?.id && e.status === "submitted"),
    [evaluations, user],
  );
  const mySubmitted = useMemo(
    () => evaluations.filter((e) => e.evaluator_id === user?.id && e.status === "submitted"),
    [evaluations, user],
  );

  const stats = {
    pending: myToDo.length,
    completed: mySubmitted.length,
    avgReceived:
      myReceived.length > 0
        ? (myReceived.reduce((s, e) => s + (e.overall_score || 0), 0) / myReceived.length).toFixed(1)
        : "—",
    overdue: activeCycle ? myToDo.filter(() => daysUntil(activeCycle.end_date) < 0).length : 0,
  };

  const [radarData, setRadarData] = useState<{ subject: string; score: number }[]>([]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!myReceived.length || !competencies.length) {
        if (!cancelled) setRadarData([]);
        return;
      }
      const all: Record<string, number[]> = {};
      for (const ev of myReceived) {
        const ratings = await fetchEvaluationRatings(ev.id);
        ratings.forEach((r) => {
          all[r.competency_id] ??= [];
          all[r.competency_id].push(r.rating);
        });
      }
      const data = competencies
        .filter((c) => all[c.id])
        .map((c) => ({
          subject: c.name,
          score: all[c.id].reduce((a, b) => a + b, 0) / all[c.id].length,
        }));
      if (!cancelled) setRadarData(data);
    })();
    return () => {
      cancelled = true;
    };
  }, [myReceived, competencies]);

  const distribution = useMemo(() => {
    const buckets = [1, 2, 3, 4, 5].map((v) => ({ rating: `${v}`, count: 0 }));
    myReceived.forEach((e) => {
      if (e.overall_score) {
        const rounded = Math.round(e.overall_score) - 1;
        if (buckets[rounded]) buckets[rounded].count++;
      }
    });
    return buckets;
  }, [myReceived]);

  return {
    cycles,
    competencies,
    evaluations,
    loading,
    activeCycle,
    myToDo,
    myReceived,
    mySubmitted,
    stats,
    radarData,
    distribution,
  };
}
