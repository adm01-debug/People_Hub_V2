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

export interface SurveyResponse {
  id: string;
  survey_id: string;
  question_id: string;
  user_id: string | null;
  numeric_value: number | null;
  text_value: string | null;
  created_at: string;
}

const ANSWERED_KEY = (sid: string) => `clima_answered_${sid}`;

export function useClimate() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  const [profileCount, setProfileCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    const [{ data: srvs }, { data: qs }, { data: rs }, { count: pc }] = await Promise.all([
      supabase.from("climate_surveys").select("*").order("created_at", { ascending: false }),
      supabase.from("survey_questions").select("*").order("position", { ascending: true }),
      supabase.from("survey_responses").select("*"),
      supabase.from("profiles").select("*", { count: "exact", head: true }),
    ]);

    const qList = (qs ?? []) as SurveyQuestion[];
    const rList = (rs ?? []) as SurveyResponse[];

    const enriched: Survey[] = (srvs ?? []).map((s: any) => {
      const sQs = qList.filter((q) => q.survey_id === s.id);
      const sRs = rList.filter((r) => r.survey_id === s.id);
      const respondents = new Set(
        sRs.map((r) => r.user_id ?? `anon-${r.id.slice(0, 8)}`)
      );
      // For anonymous surveys, count distinct respondents by grouping responses per question count
      const respondentCount = s.is_anonymous && sQs.length > 0
        ? Math.ceil(sRs.length / sQs.length)
        : respondents.size;
      return {
        ...s,
        question_count: sQs.length,
        response_count: sRs.length,
        respondent_count: respondentCount,
      };
    });

    setSurveys(enriched);
    setQuestions(qList);
    setResponses(rList);
    setProfileCount(pc ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    fetchAll();

    const channel = supabase
      .channel(`climate-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "climate_surveys" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "survey_questions" }, fetchAll)
      .on("postgres_changes", { event: "*", schema: "public", table: "survey_responses" }, fetchAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Stats derivations
  const stats = useMemo(() => {
    const activeSurvey = surveys.find((s) => s.status === "active");
    let enps = 0;
    let promoters = 0, neutrals = 0, detractors = 0;
    if (activeSurvey) {
      const npsQ = questions.find((q) => q.survey_id === activeSurvey.id && q.type === "enps");
      if (npsQ) {
        const npsResponses = responses.filter((r) => r.question_id === npsQ.id && r.numeric_value !== null);
        npsResponses.forEach((r) => {
          const v = Number(r.numeric_value);
          if (v >= 9) promoters++;
          else if (v >= 7) neutrals++;
          else detractors++;
        });
        const total = promoters + neutrals + detractors;
        enps = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : 0;
      }
    }

    // Average satisfaction (scale type, normalize to 0-5)
    const scaleResponses = responses.filter((r) => {
      const q = questions.find((qq) => qq.id === r.question_id);
      return q?.type === "scale" && r.numeric_value !== null;
    });
    const satisfaction = scaleResponses.length > 0
      ? Number((scaleResponses.reduce((a, r) => a + Number(r.numeric_value), 0) / scaleResponses.length).toFixed(1))
      : 0;

    // Response rate based on active survey
    let responseRate = 0;
    let totalRespondents = 0;
    if (activeSurvey) {
      totalRespondents = activeSurvey.respondent_count;
      responseRate = profileCount > 0 ? Math.round((totalRespondents / profileCount) * 100) : 0;
    }

    return { enps, promoters, neutrals, detractors, satisfaction, responseRate, totalRespondents, activeSurvey };
  }, [surveys, questions, responses, profileCount]);

  // eNPS history per closed/active survey by month
  const enpsHistory = useMemo(() => {
    const points: { month: string; enps: number }[] = [];
    const sorted = [...surveys]
      .filter((s) => s.status !== "draft")
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    sorted.forEach((s) => {
      const npsQ = questions.find((q) => q.survey_id === s.id && q.type === "enps");
      if (!npsQ) return;
      const rs = responses.filter((r) => r.question_id === npsQ.id && r.numeric_value !== null);
      if (rs.length === 0) return;
      let p = 0, n = 0, d = 0;
      rs.forEach((r) => {
        const v = Number(r.numeric_value);
        if (v >= 9) p++;
        else if (v >= 7) n++;
        else d++;
      });
      const total = p + n + d;
      const enps = total > 0 ? Math.round(((p - d) / total) * 100) : 0;
      const date = new Date(s.created_at);
      const label = date.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
      points.push({ month: label, enps });
    });
    return points;
  }, [surveys, questions, responses]);

  const hasAnswered = (surveyId: string): boolean => {
    const survey = surveys.find((s) => s.id === surveyId);
    if (!survey) return false;
    if (survey.is_anonymous) {
      return localStorage.getItem(ANSWERED_KEY(surveyId)) === "1";
    }
    return responses.some((r) => r.survey_id === surveyId && r.user_id === user?.id);
  };

  // Mutations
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
    responses,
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
