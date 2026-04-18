import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

export type SurveyStatus = Database["public"]["Enums"]["survey_status"];
export type QuestionType = Database["public"]["Enums"]["question_type"];

export interface Survey {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: SurveyStatus;
  is_anonymous: boolean;
  created_by: string | null;
  created_at: string;
  question_count: number;
  response_count: number;
  respondent_count: number;
}

export interface SurveyQuestion {
  id: string;
  survey_id: string;
  text: string;
  type: QuestionType;
  position: number;
  options: any;
}

export interface ClimateMetrics {
  enps: number;
  promoters: number;
  neutrals: number;
  detractors: number;
  satisfaction: number;
  respondent_count: number;
  response_count: number;
  total_audience: number;
  response_rate: number;
}

const ANSWERED_KEY = (sid: string) => `clima_answered_${sid}`;

export function useClimate() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [metricsBySurvey, setMetricsBySurvey] = useState<Record<string, ClimateMetrics>>({});
  const [enpsHistory, setEnpsHistory] = useState<{ month: string; enps: number }[]>([]);
  const [answeredOwn, setAnsweredOwn] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    const [{ data: srvs }, { data: qs }, { data: history }, { data: ownAnswers }] = await Promise.all([
      supabase.from("climate_surveys").select("*").order("created_at", { ascending: false }),
      supabase.from("survey_questions").select("*").order("position", { ascending: true }),
      supabase.rpc("get_climate_enps_history"),
      user
        ? supabase.from("survey_responses").select("survey_id").eq("user_id", user.id)
        : Promise.resolve({ data: [] as { survey_id: string }[] }),
    ]);

    const qList = (qs ?? []) as SurveyQuestion[];
    const surveyList = (srvs ?? []) as any[];

    // Fetch metrics for non-draft surveys in parallel
    const metricsResults = await Promise.all(
      surveyList
        .filter((s) => s.status !== "draft")
        .map(async (s) => {
          const { data, error } = await supabase.rpc("get_climate_metrics", { _survey_id: s.id });
          if (error || !data || data.length === 0) return [s.id, null] as const;
          const m = data[0] as ClimateMetrics;
          return [s.id, m] as const;
        })
    );
    const metricsMap: Record<string, ClimateMetrics> = {};
    metricsResults.forEach(([id, m]) => {
      if (m) metricsMap[id] = m;
    });

    const enriched: Survey[] = surveyList.map((s) => {
      const sQs = qList.filter((q) => q.survey_id === s.id);
      const m = metricsMap[s.id];
      return {
        ...s,
        question_count: sQs.length,
        response_count: m?.response_count ?? 0,
        respondent_count: m?.respondent_count ?? 0,
      };
    });

    const historyPoints = ((history ?? []) as any[]).map((h) => ({
      month: new Date(h.created_at).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }),
      enps: h.enps,
    }));

    const answered = new Set<string>(((ownAnswers ?? []) as any[]).map((r) => r.survey_id));

    setSurveys(enriched);
    setQuestions(qList);
    setMetricsBySurvey(metricsMap);
    setEnpsHistory(historyPoints);
    setAnsweredOwn(answered);
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    fetchAll();

    const channel = supabase
      .channel(`climate-rt-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "climate_surveys" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "survey_questions" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "survey_responses" }, fetchAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const stats = useMemo(() => {
    const activeSurvey = surveys.find((s) => s.status === "active");
    const activeMetrics = activeSurvey ? metricsBySurvey[activeSurvey.id] : undefined;

    // Average satisfaction across all surveys (weighted by simple mean of available)
    const allMetrics = Object.values(metricsBySurvey);
    const satSamples = allMetrics.filter((m) => m.satisfaction > 0);
    const satisfaction = satSamples.length > 0
      ? Number((satSamples.reduce((a, m) => a + Number(m.satisfaction), 0) / satSamples.length).toFixed(1))
      : 0;

    return {
      enps: activeMetrics?.enps ?? 0,
      promoters: activeMetrics?.promoters ?? 0,
      neutrals: activeMetrics?.neutrals ?? 0,
      detractors: activeMetrics?.detractors ?? 0,
      satisfaction: activeMetrics?.satisfaction ?? satisfaction,
      responseRate: activeMetrics?.response_rate ?? 0,
      totalRespondents: activeMetrics?.respondent_count ?? 0,
      totalAudience: activeMetrics?.total_audience ?? 0,
      activeSurvey,
    };
  }, [surveys, metricsBySurvey]);

  const hasAnswered = (surveyId: string): boolean => {
    const survey = surveys.find((s) => s.id === surveyId);
    if (!survey) return false;
    if (survey.is_anonymous) {
      return localStorage.getItem(ANSWERED_KEY(surveyId)) === "1";
    }
    return answeredOwn.has(surveyId);
  };

  const createSurvey = async (input: {
    name: string;
    description?: string;
    start_date: string;
    end_date: string;
    is_anonymous: boolean;
  }) => {
    const { data, error } = await supabase
      .from("climate_surveys")
      .insert({
        ...input,
        status: "draft",
        created_by: user?.id ?? null,
      })
      .select()
      .single();
    if (error) {
      toast.error("Erro ao criar pesquisa: " + error.message);
      return null;
    }
    toast.success("Pesquisa criada");
    return data;
  };

  const addQuestion = async (input: {
    survey_id: string;
    text: string;
    type: QuestionType;
    position: number;
  }) => {
    const { error } = await supabase.from("survey_questions").insert(input);
    if (error) toast.error("Erro ao adicionar pergunta: " + error.message);
  };

  const removeQuestion = async (id: string) => {
    const { error } = await supabase.from("survey_questions").delete().eq("id", id);
    if (error) toast.error("Erro ao remover pergunta: " + error.message);
  };

  const setSurveyStatus = async (id: string, status: SurveyStatus) => {
    const { error } = await supabase.from("climate_surveys").update({ status }).eq("id", id);
    if (error) {
      toast.error("Erro ao atualizar status: " + error.message);
      return;
    }
    toast.success(
      status === "active" ? "Pesquisa ativada" : status === "closed" ? "Pesquisa encerrada" : "Status atualizado"
    );
  };

  const submitResponses = async (
    surveyId: string,
    answers: { question_id: string; numeric_value?: number | null; text_value?: string | null }[]
  ) => {
    const survey = surveys.find((s) => s.id === surveyId);
    if (!survey) return false;
    const payload = answers.map((a) => ({
      survey_id: surveyId,
      question_id: a.question_id,
      numeric_value: a.numeric_value ?? null,
      text_value: a.text_value ?? null,
      user_id: survey.is_anonymous ? null : user?.id ?? null,
    }));
    const { error } = await supabase.from("survey_responses").insert(payload);
    if (error) {
      toast.error("Erro ao enviar respostas: " + error.message);
      return false;
    }
    if (survey.is_anonymous) {
      localStorage.setItem(ANSWERED_KEY(surveyId), "1");
    }
    toast.success("Respostas enviadas. Obrigado!");
    return true;
  };

  return {
    loading,
    isAdmin,
    surveys,
    questions,
    metricsBySurvey,
    stats,
    enpsHistory,
    hasAnswered,
    createSurvey,
    addQuestion,
    removeQuestion,
    setSurveyStatus,
    submitResponses,
  };
}
