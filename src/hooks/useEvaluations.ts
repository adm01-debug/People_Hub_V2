import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { createNotification } from "@/hooks/useNotifications";

export type Cycle = {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: "draft" | "active" | "closed";
};

export type Competency = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
};

export type EvaluationRow = {
  id: string;
  cycle_id: string;
  evaluator_id: string;
  evaluee_id: string;
  type: "self" | "peer" | "manager" | "subordinate";
  status: "pending" | "in_progress" | "submitted";
  overall_score: number | null;
  general_comment: string | null;
  submitted_at: string | null;
  evaluator?: { id: string; full_name: string; avatar_url: string | null; job_title: string | null };
  evaluee?: { id: string; full_name: string; avatar_url: string | null; job_title: string | null };
  cycle?: Cycle;
};

export type Rating = {
  id?: string;
  evaluation_id: string;
  competency_id: string;
  rating: number;
  comment: string | null;
};

export function useEvaluations() {
  const { user } = useAuth();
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
      .channel(`evaluations-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "evaluations" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "evaluation_ratings" }, () => fetchAll())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchAll]);

  const getEvaluationDetails = useCallback(async (evaluationId: string) => {
    const [evalRes, ratingsRes] = await Promise.all([
      supabase
        .from("evaluations")
        .select(
          `*,
          evaluator:profiles!evaluations_evaluator_id_fkey(id, full_name, avatar_url, job_title),
          evaluee:profiles!evaluations_evaluee_id_fkey(id, full_name, avatar_url, job_title),
          cycle:evaluation_cycles!evaluations_cycle_id_fkey(*)`
        )
        .eq("id", evaluationId)
        .maybeSingle(),
      supabase.from("evaluation_ratings").select("*").eq("evaluation_id", evaluationId),
    ]);
    return {
      evaluation: evalRes.data as unknown as EvaluationRow | null,
      ratings: (ratingsRes.data || []) as Rating[],
    };
  }, []);

  const saveRatings = useCallback(
    async (evaluationId: string, ratings: Omit<Rating, "evaluation_id" | "id">[], generalComment: string, submit: boolean) => {
      // Delete existing ratings then insert (simpler than upsert without unique constraint)
      const del = await supabase.from("evaluation_ratings").delete().eq("evaluation_id", evaluationId);
      if (del.error) {
        toast({ title: "Erro ao salvar", description: del.error.message, variant: "destructive" });
        return false;
      }
      if (ratings.length > 0) {
        const ins = await supabase.from("evaluation_ratings").insert(
          ratings.map((r) => ({
            evaluation_id: evaluationId,
            competency_id: r.competency_id,
            rating: r.rating,
            comment: r.comment,
          }))
        );
        if (ins.error) {
          toast({ title: "Erro ao salvar", description: ins.error.message, variant: "destructive" });
          return false;
        }
      }
      const overall = ratings.length ? ratings.reduce((a, b) => a + b.rating, 0) / ratings.length : null;
      const upd = await supabase
        .from("evaluations")
        .update({
          general_comment: generalComment || null,
          overall_score: overall,
          status: submit ? "submitted" : "in_progress",
          submitted_at: submit ? new Date().toISOString() : null,
        })
        .eq("id", evaluationId);
      if (upd.error) {
        toast({ title: "Erro", description: upd.error.message, variant: "destructive" });
        return false;
      }
      if (submit) {
        const ev = evaluations.find((e) => e.id === evaluationId);
        if (ev?.evaluee_id && ev.evaluee_id !== user?.id) {
          await createNotification({
            userId: ev.evaluee_id,
            type: "evaluation",
            title: "Nova avaliação recebida",
            message: "Uma avaliação sobre você foi finalizada.",
            link: "/avaliacao",
          });
        }
      }
      toast({
        title: submit ? "Avaliação enviada!" : "Rascunho salvo",
        description: submit ? "Obrigado pela sua contribuição." : "Você pode continuar depois.",
      });
      fetchAll();
      return true;
    },
    [fetchAll, evaluations, user]
  );

  return { cycles, competencies, evaluations, loading, getEvaluationDetails, saveRatings, refetch: fetchAll };
}
