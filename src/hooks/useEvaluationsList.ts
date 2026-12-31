import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { createRealtimeChannel } from "@/lib/realtime";
import type { Cycle, Competency, EvaluationRow, Rating } from "./evaluations.types";

export type { Cycle, Competency, EvaluationRow, Rating };

/** `PostgrestError` nao estende `Error`; extrai a mensagem sem depender do prototipo. */
function getErrorMessage(err: unknown): string {
  if (typeof err === "string") return err;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg) return msg;
  }
  if (err instanceof Error && err.message) return err.message;
  return "Erro desconhecido";
}

/** Chaves de cache centralizadas. */
export const evaluationKeys = {
  all: ["evaluations"] as const,
  cycles: () => [...evaluationKeys.all, "cycles"] as const,
  competencies: () => [...evaluationKeys.all, "competencies"] as const,
  list: (userId: string | undefined) => [...evaluationKeys.all, "list", userId ?? "anon"] as const,
  ratings: (evaluationId: string) => [...evaluationKeys.all, "ratings", evaluationId] as const,
};

/**
 * Fetch autônomo de ratings de uma avaliação. Mantido como função pura para
 * uso em analytics (ex.: agregação por competência na página de listagem) sem
 * mounting do hook de detalhe.
 */
export async function fetchEvaluationRatings(evaluationId: string): Promise<Rating[]> {
  const { data, error } = await supabase
    .from("evaluation_ratings")
    .select("*")
    .eq("evaluation_id", evaluationId);
  if (error) throw error;
  return (data ?? []) as Rating[];
}

/** Row crua da avaliação com joins. Elimina `as unknown as` no consumer. */
type ProfileJoin = EvaluationRow["evaluator"];
type CycleJoin = Cycle | Cycle[] | null;
interface RawEvaluationRow extends Omit<EvaluationRow, "evaluator" | "evaluee" | "cycle"> {
  evaluator: ProfileJoin | ProfileJoin[] | null;
  evaluee: ProfileJoin | ProfileJoin[] | null;
  cycle: CycleJoin;
}

function pickOne<T>(v: T | T[] | null | undefined): T | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? (v[0] ?? undefined) : v;
}

function mapEvaluation(row: RawEvaluationRow): EvaluationRow {
  return {
    ...row,
    evaluator: pickOne(row.evaluator),
    evaluee: pickOne(row.evaluee),
    cycle: pickOne(row.cycle),
  };
}

async function fetchCycles(): Promise<Cycle[]> {
  const { data, error } = await supabase
    .from("evaluation_cycles")
    .select("*")
    .order("start_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Cycle[];
}

async function fetchCompetencies(): Promise<Competency[]> {
  const { data, error } = await supabase.from("competencies").select("*").order("name");
  if (error) throw error;
  return (data ?? []) as Competency[];
}

async function fetchEvaluations(userId: string): Promise<EvaluationRow[]> {
  const { data, error } = await supabase
    .from("evaluations")
    .select(
      `*,
      evaluator:profiles!evaluations_evaluator_id_fkey(id, full_name, avatar_url, job_title),
      evaluee:profiles!evaluations_evaluee_id_fkey(id, full_name, avatar_url, job_title),
      cycle:evaluation_cycles!evaluations_cycle_id_fkey(*)`,
    )
    .or(`evaluator_id.eq.${userId},evaluee_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as RawEvaluationRow[] | null)?.map(mapEvaluation) ?? [];
}

export function useEvaluationsList() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const cyclesQuery = useQuery({
    queryKey: evaluationKeys.cycles(),
    queryFn: fetchCycles,
    enabled: !!user,
    staleTime: 5 * 60_000,
  });

  const competenciesQuery = useQuery({
    queryKey: evaluationKeys.competencies(),
    queryFn: fetchCompetencies,
    enabled: !!user,
    staleTime: 10 * 60_000,
  });

  const evaluationsQuery = useQuery({
    queryKey: evaluationKeys.list(user?.id),
    queryFn: () => fetchEvaluations(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });

  // Toast em falha — TanStack não faz isso sozinho.
  useEffect(() => {
    const failure = cyclesQuery.error ?? competenciesQuery.error ?? evaluationsQuery.error;
    if (!failure) return;
    toast({
      title: "Erro ao carregar avaliações",
      description: getErrorMessage(failure),
      variant: "destructive",
    });
  }, [cyclesQuery.error, competenciesQuery.error, evaluationsQuery.error]);

  // Realtime: invalida a raiz — ciclos/competências mudam raramente mas se
  // mudarem via admin (outro cliente), refletem sem F5.
  useEffect(() => {
    if (!user) return;
    const invalidate = () => qc.invalidateQueries({ queryKey: evaluationKeys.all });
    const ch = createRealtimeChannel(`evaluations-list-rt-${user.id}`, [
      { table: "evaluations", onChange: invalidate },
      { table: "evaluation_ratings", onChange: invalidate },
    ]);
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, qc]);

  return {
    cycles: cyclesQuery.data ?? [],
    competencies: competenciesQuery.data ?? [],
    evaluations: evaluationsQuery.data ?? [],
    loading:
      cyclesQuery.isPending || competenciesQuery.isPending || evaluationsQuery.isPending,
    refetch: () => qc.invalidateQueries({ queryKey: evaluationKeys.all }),
    fetchEvaluationRatings,
  };
}
