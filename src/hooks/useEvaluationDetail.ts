import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { createNotification } from "@/hooks/useNotifications";
import { useAnnounce } from "@/hooks/useAnnounce";
import { asArray } from "@/lib/rpc";
import type { Competency, EvaluationRow, Rating } from "./evaluations.types";

export type { Competency, EvaluationRow, Rating };

export function useEvaluationDetail(evaluationId: string | null) {
  const { user } = useAuth();
  const announce = useAnnounce();
  const [evaluation, setEvaluation] = useState<EvaluationRow | null>(null);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!evaluationId) return;
    setLoading(true);
    setError(null);
    const [evalRes, ratingsRes, compsRes] = await Promise.all([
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
      supabase.from("competencies").select("*").order("name"),
    ]);

    // Sem leitura de error, uma falha das 3 consultas vira formulário vazio.
    const failure = evalRes.error ?? ratingsRes.error ?? compsRes.error;
    if (failure) {
      setEvaluation(null);
      setRatings([]);
      setCompetencies([]);
      setError(failure.message || "Erro desconhecido ao carregar a avaliação");
      setLoading(false);
      return;
    }

    // Fronteira banco → UI: só aceitamos um objeto real; joins podem vir nulos.
    const evalRow = evalRes.data && typeof evalRes.data === "object" && !Array.isArray(evalRes.data)
      ? (evalRes.data as unknown as EvaluationRow)
      : null;
    setEvaluation(evalRow);
    setRatings(asArray<Rating>(ratingsRes.data));
    setCompetencies(asArray<Competency>(compsRes.data));
    setLoading(false);
  }, [evaluationId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(
    async (
      newRatings: Omit<Rating, "evaluation_id" | "id">[],
      generalComment: string,
      submit: boolean
    ) => {
      if (!evaluationId) return false;
      setSaving(true);

      const del = await supabase.from("evaluation_ratings").delete().eq("evaluation_id", evaluationId);
      if (del.error) {
        toast({ title: "Erro ao salvar", description: del.error.message, variant: "destructive" });
        if (submit) announce("Erro ao enviar avaliação", "assertive");
        setSaving(false);
        return false;
      }

      if (newRatings.length > 0) {
        const ins = await supabase.from("evaluation_ratings").insert(
          newRatings.map((r) => ({
            evaluation_id: evaluationId,
            competency_id: r.competency_id,
            rating: r.rating,
            comment: r.comment,
          }))
        );
        if (ins.error) {
          toast({ title: "Erro ao salvar", description: ins.error.message, variant: "destructive" });
          if (submit) announce("Erro ao enviar avaliação", "assertive");
          setSaving(false);
          return false;
        }
      }

      const overall = newRatings.length
        ? newRatings.reduce((a, b) => a + b.rating, 0) / newRatings.length
        : null;

      const upd = await supabase
        .from("evaluations")
        .update({
          general_comment: generalComment || null,
          overall_score: overall,
          status: submit ? "submitted" : "in_progress",
          submitted_at: submit ? new Date().toISOString() : null,
        })
        .eq("id", evaluationId)
        .eq("version", evaluation?.version ?? 0);

      if (upd.error) {
        if (upd.error.code === "PGRST116" || (upd.error.message && upd.error.message.includes("0 rows updated"))) {
          toast({ title: "Conflito de edição", description: "Esta avaliação foi alterada em outra aba. Recarregue para ver os dados atualizados.", variant: "destructive" });
        } else {
          toast({ title: "Erro", description: upd.error.message, variant: "destructive" });
        }
        if (submit) announce("Erro ao enviar avaliação", "assertive");
        setSaving(false);
        return false;
      }

      if (submit && evaluation?.evaluee_id && evaluation.evaluee_id !== user?.id) {
        await createNotification({
          userId: evaluation.evaluee_id,
          type: "evaluation",
          title: "Nova avaliação recebida",
          message: "Uma avaliação sobre você foi finalizada.",
          link: "/avaliacao",
        });
      }

      toast({
        title: submit ? "Avaliação enviada!" : "Rascunho salvo",
        description: submit ? "Obrigado pela sua contribuição." : "Você pode continuar depois.",
      });
      if (submit) announce("Avaliação enviada");

      setSaving(false);
      await load();
      return true;
    },
    [evaluationId, evaluation, user, load, announce]
  );

  return { evaluation, ratings, competencies, loading, error, saving, save, refetch: load };
}
