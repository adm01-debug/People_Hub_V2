import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { Database } from "@/integrations/supabase/types";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createRealtimeChannel } from "@/lib/realtime";

export type SurveyStatus = Database["public"]["Enums"]["survey_status"];
export type QuestionType = Database["public"]["Enums"]["question_type"];

export type SurveyKind = "full" | "pulse";
export type SurveyRecurrence = "none" | "weekly" | "biweekly" | "monthly";

export interface Survey {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: SurveyStatus;
  is_anonymous: boolean;
  survey_kind: SurveyKind;
  recurrence: SurveyRecurrence;
  created_by: string | null;
  created_at: string;
  /** Série de pulso: id da primeira ocorrência (null na própria origem). */
  parent_survey_id: string | null;
  /** Percentual da audiência sorteado na amostragem rotativa (1–100). */
  sample_percent: number;
  /** Quando true, a rotina agendada gera a próxima ocorrência automaticamente. */
  auto_recur: boolean;
  /** Índice da ocorrência dentro da série (1 = primeira). */
  occurrence_number: number;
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
  options: string[] | null;
  dimension: string | null;
  /** Vínculo com a taxonomia normalizada de engajamento (pilar → fator). */
  factor_id: string | null;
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

/** Mantém o percentual de amostragem dentro do CHECK do banco (1–100). */
function clampPercent(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 100;
  return Math.min(100, Math.max(1, Math.round(value)));
}

interface SharedState {
  surveys: Survey[];
  questions: SurveyQuestion[];
  metricsBySurvey: Record<string, ClimateMetrics>;
  enpsHistory: { month: string; enps: number }[];
  answeredOwn: Set<string>;
  loading: boolean;
}

type Listener = (s: SharedState) => void;

interface SharedCache {
  userId: string;
  state: SharedState;
  channel: RealtimeChannel | null;
  listeners: Set<Listener>;
  refCount: number;
  inflight: Promise<void> | null;
}

let cache: SharedCache | null = null;

function notify() {
  if (!cache) return;
  const snap = cache.state;
  cache.listeners.forEach((l) => l(snap));
}

async function fetchAll(userId: string) {
  if (!cache || cache.userId !== userId) return;
  if (cache.inflight) return cache.inflight;
  cache.state = { ...cache.state, loading: true };
  notify();
  const p = (async () => {
    const [{ data: srvs }, { data: qs }, { data: history }, { data: ownAnswers }] = await Promise.all([
      supabase.from("climate_surveys").select("*").order("created_at", { ascending: false }),
      supabase.from("survey_questions").select("*").order("position", { ascending: true }),
      supabase.rpc("get_climate_enps_history"),
      supabase.from("survey_responses").select("survey_id").eq("user_id", userId),
    ]);
    if (!cache || cache.userId !== userId) return;

    type QuestionRow = Database["public"]["Tables"]["survey_questions"]["Row"];
    type SurveyRow = Database["public"]["Tables"]["climate_surveys"]["Row"];
    type EnpsHistoryRow = { created_at: string; enps: number };
    type OwnAnswerRow = { survey_id: string };

    const qList: SurveyQuestion[] = ((qs ?? []) as QuestionRow[]).map((q) => ({
      id: q.id,
      survey_id: q.survey_id,
      text: q.text,
      type: q.type,
      position: q.position,
      dimension: q.dimension ?? null,
      factor_id: q.factor_id ?? null,
      options: Array.isArray(q.options)
        ? (q.options as unknown[]).filter((o): o is string => typeof o === "string")
        : null,
    }));
    const surveyList = (srvs ?? []) as SurveyRow[];

    const metricsResults = await Promise.all(
      surveyList
        .filter((s) => s.status !== "draft")
        .map(async (s) => {
          const { data, error } = await supabase.rpc("get_climate_metrics", { _survey_id: s.id });
          if (error || !data || data.length === 0) return [s.id, null] as const;
          return [s.id, data[0] as ClimateMetrics] as const;
        })
    );
    if (!cache || cache.userId !== userId) return;
    const metricsMap: Record<string, ClimateMetrics> = {};
    metricsResults.forEach(([id, m]) => {
      if (m) metricsMap[id] = m;
    });

    const enriched: Survey[] = surveyList.map((s) => {
      const sQs = qList.filter((q) => q.survey_id === s.id);
      const m = metricsMap[s.id];
      return {
        ...s,
        survey_kind: (s.survey_kind === "pulse" ? "pulse" : "full") as SurveyKind,
        recurrence: (["weekly", "biweekly", "monthly"].includes(s.recurrence)
          ? s.recurrence
          : "none") as SurveyRecurrence,
        question_count: sQs.length,
        response_count: m?.response_count ?? 0,
        respondent_count: m?.respondent_count ?? 0,
      };
    });

    const historyPoints = ((history ?? []) as EnpsHistoryRow[]).map((h) => ({
      month: new Date(h.created_at).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }),
      enps: h.enps,
    }));

    const answered = new Set<string>(((ownAnswers ?? []) as OwnAnswerRow[]).map((r) => r.survey_id));


    cache.state = {
      surveys: enriched,
      questions: qList,
      metricsBySurvey: metricsMap,
      enpsHistory: historyPoints,
      answeredOwn: answered,
      loading: false,
    };
    notify();
  })();
  cache.inflight = p;
  try {
    await p;
  } finally {
    if (cache) cache.inflight = null;
  }
}

function ensureCache(userId: string) {
  if (cache && cache.userId !== userId) {
    if (cache.channel) supabase.removeChannel(cache.channel);
    cache = null;
  }
  if (!cache) {
    cache = {
      userId,
      state: {
        surveys: [],
        questions: [],
        metricsBySurvey: {},
        enpsHistory: [],
        answeredOwn: new Set(),
        loading: true,
      },
      channel: null,
      listeners: new Set(),
      refCount: 0,
      inflight: null,
    };
    const ch = createRealtimeChannel(
      `climate-rt-${userId}`,
      [
        { table: "climate_surveys", onChange: () => fetchAll(userId) },
        { table: "survey_questions", onChange: () => fetchAll(userId) },
        { table: "survey_responses", onChange: () => fetchAll(userId) },
      ],
      (status, err) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          if (err) console.warn(`[climate] realtime ${status}:`, err);
        }
      },
    );
    cache.channel = ch;
    fetchAll(userId);
  }
  return cache;
}

function releaseCache() {
  if (!cache) return;
  if (cache.refCount > 0) return;
  if (cache.listeners.size > 0) return;
  if (cache.channel) supabase.removeChannel(cache.channel);
  cache = null;
}

/**
 * List hook — shares one realtime channel + one fetch across callers.
 */
export function useClimateList() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [state, setState] = useState<SharedState>(
    cache?.state ?? {
      surveys: [],
      questions: [],
      metricsBySurvey: {},
      enpsHistory: [],
      answeredOwn: new Set(),
      loading: true,
    }
  );
  const listenerRef = useRef<Listener | null>(null);

  useEffect(() => {
    if (!user) {
      setState((s) => ({ ...s, loading: false }));
      return;
    }
    const c = ensureCache(user.id);
    c.refCount += 1;
    const listener: Listener = (s) => setState(s);
    listenerRef.current = listener;
    c.listeners.add(listener);
    setState(c.state);
    return () => {
      if (cache && listenerRef.current) {
        cache.listeners.delete(listenerRef.current);
        cache.refCount = Math.max(0, cache.refCount - 1);
        setTimeout(releaseCache, 0);
      }
    };
  }, [user]);

  const stats = useMemo(() => {
    const activeSurvey = state.surveys.find((s) => s.status === "active");
    const activeMetrics = activeSurvey ? state.metricsBySurvey[activeSurvey.id] : undefined;

    const allMetrics = Object.values(state.metricsBySurvey);
    const satSamples = allMetrics.filter((m) => m.satisfaction > 0);
    const satisfaction = satSamples.length > 0
      ? Number((satSamples.reduce((a, m) => a + Number(m.satisfaction), 0) / satSamples.length).toFixed(1))
      : 0;

    // Período anterior = pesquisa encerrada mais recente antes da ativa. Só é
    // comparado quando existe de fato; sem ele, as variações ficam `undefined`
    // e o cartão não inventa "0 de mudança".
    const previousSurvey = activeSurvey
      ? state.surveys.find(
          (s) => s.id !== activeSurvey.id && s.status === "closed",
        )
      : undefined;
    const previousMetrics = previousSurvey ? state.metricsBySurvey[previousSurvey.id] : undefined;
    const diff = (current: number | undefined, previous: number | undefined) =>
      typeof current === "number" && typeof previous === "number" ? current - previous : undefined;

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
      previousSurvey,
      /** Variações absolutas vs. o período anterior (ausentes sem comparação). */
      deltas: {
        enps: diff(activeMetrics?.enps, previousMetrics?.enps),
        satisfaction: diff(activeMetrics?.satisfaction, previousMetrics?.satisfaction),
        responseRate: diff(activeMetrics?.response_rate, previousMetrics?.response_rate),
      },
    };
  }, [state.surveys, state.metricsBySurvey]);

  const hasAnswered = useCallback(
    (surveyId: string): boolean => {
      const survey = state.surveys.find((s) => s.id === surveyId);
      if (!survey) return false;
      if (survey.is_anonymous) {
        return localStorage.getItem(ANSWERED_KEY(surveyId)) === "1";
      }
      return state.answeredOwn.has(surveyId);
    },
    [state.surveys, state.answeredOwn]
  );

  return {
    loading: state.loading,
    isAdmin,
    surveys: state.surveys,
    questions: state.questions,
    metricsBySurvey: state.metricsBySurvey,
    enpsHistory: state.enpsHistory,
    stats,
    hasAnswered,
  };
}

/**
 * Mutations hook — stateless. Safe to call from any component.
 */
export function useClimateMutations() {
  const { user } = useAuth();
  const announce = useAnnounce();

  const createSurvey = useCallback(
    async (input: {
      name: string;
      description?: string;
      start_date: string;
      end_date: string;
      is_anonymous: boolean;
      survey_kind?: SurveyKind;
      recurrence?: SurveyRecurrence;
      sample_percent?: number;
      auto_recur?: boolean;
    }) => {
      const kind = input.survey_kind ?? "full";
      const recurrence = input.recurrence ?? "none";
      const { data, error } = await supabase
        .from("climate_surveys")
        .insert({
          ...input,
          survey_kind: kind,
          recurrence,
          // Amostragem e auto-recorrência só fazem sentido em pulso recorrente.
          sample_percent: kind === "pulse" ? clampPercent(input.sample_percent) : 100,
          auto_recur: kind === "pulse" && recurrence !== "none" ? !!input.auto_recur : false,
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
    },
    [user]
  );

  const updateSurvey = useCallback(
    async (
      id: string,
      input: {
        name: string;
        description?: string;
        start_date: string;
        end_date: string;
        is_anonymous: boolean;
        survey_kind?: SurveyKind;
        recurrence?: SurveyRecurrence;
        sample_percent?: number;
        auto_recur?: boolean;
      },
    ) => {
      const kind = input.survey_kind ?? "full";
      const recurrence = input.recurrence ?? "none";
      const { data, error } = await supabase
        .from("climate_surveys")
        .update({
          ...input,
          sample_percent: kind === "pulse" ? clampPercent(input.sample_percent) : 100,
          auto_recur: kind === "pulse" && recurrence !== "none" ? !!input.auto_recur : false,
        })
        .eq("id", id)
        .select()
        .single();
      if (error) {
        toast.error("Erro ao atualizar pesquisa: " + error.message);
        return null;
      }
      toast.success("Pesquisa atualizada");
      return data;
    },
    [],
  );

  /**
   * Gera manualmente a próxima ocorrência de uma série de pulso.
   * O servidor é a única fonte de verdade da janela, do clone de perguntas
   * e da amostragem rotativa — o cliente apenas dispara e reporta.
   */
  const generatePulseOccurrence = useCallback(async (surveyId: string) => {
    const { data, error } = await supabase.rpc("generate_pulse_occurrence", {
      _survey_id: surveyId,
      _force: false,
    });
    if (error) {
      toast.error("Erro ao gerar próxima rodada: " + error.message);
      return null;
    }
    if (!data) {
      toast.info("A próxima rodada dessa série já existe.");
      return null;
    }
    toast.success("Próxima rodada do pulso criada e ativada");
    return data as string;
  }, []);


  const addQuestion = useCallback(
    async (input: {
      survey_id: string;
      text: string;
      type: QuestionType;
      position: number;
      options?: string[] | null;
      dimension?: string | null;
      factor_id?: string | null;
    }) => {
      const { options, dimension, factor_id, ...rest } = input;
      const payload = {
        ...rest,
        dimension: dimension?.trim() ? dimension.trim() : null,
        factor_id: factor_id || null,
        options: input.type === "multiple_choice" && options && options.length > 0 ? options : null,
      };
      const { error } = await supabase.from("survey_questions").insert(payload);
      if (error) toast.error("Erro ao adicionar pergunta: " + error.message);
    },
    []
  );

  const removeQuestion = useCallback(async (id: string) => {
    const { error } = await supabase.from("survey_questions").delete().eq("id", id);
    if (error) toast.error("Erro ao remover pergunta: " + error.message);
  }, []);

  const setSurveyStatus = useCallback(async (id: string, status: SurveyStatus) => {
    const { error } = await supabase.from("climate_surveys").update({ status }).eq("id", id);
    if (error) {
      toast.error("Erro ao atualizar status: " + error.message);
      return;
    }
    toast.success(
      status === "active" ? "Pesquisa ativada" : status === "closed" ? "Pesquisa encerrada" : "Status atualizado"
    );
  }, []);

  const submitResponses = useCallback(
    async (
      surveyId: string,
      answers: { question_id: string; numeric_value?: number | null; text_value?: string | null; options_value?: string[] | null }[]
    ) => {
      // Read survey from current cache (avoids re-fetch)
      const survey = cache?.state.surveys.find((s) => s.id === surveyId);
      if (!survey) return false;
      const payload = answers.map((a) => ({
        survey_id: surveyId,
        question_id: a.question_id,
        numeric_value: a.numeric_value ?? null,
        text_value: a.text_value ?? null,
        options_value: a.options_value ?? null,
        user_id: survey.is_anonymous ? null : user?.id ?? null,
      }));
      type ResponseInsert = Database["public"]["Tables"]["survey_responses"]["Insert"];
      const { error } = await supabase.from("survey_responses").insert(payload as ResponseInsert[]);

      if (error) {
        toast.error("Erro ao enviar respostas: " + error.message);
        announce("Erro ao registrar resposta", "assertive");
        return false;
      }
      if (survey.is_anonymous) {
        localStorage.setItem(ANSWERED_KEY(surveyId), "1");
      }
      toast.success("Respostas enviadas. Obrigado!");
      announce("Resposta registrada");
      return true;
    },
    [user, announce]
  );

  return {
    createSurvey,
    updateSurvey,
    addQuestion,
    removeQuestion,
    setSurveyStatus,
    submitResponses,
    generatePulseOccurrence,
  };

}

export interface ClimateComment {
  question_text: string;
  comment: string;
  created_at: string;
}

interface UseClimateCommentsArgs {
  surveyId: string;
  search: string;
  page: number;
  pageSize: number;
}

/**
 * Admin-only: fetches aggregated free-text responses from a survey.
 * Server-side RPC strips identity — never exposes user_id.
 */
export function useClimateComments({ surveyId, search, page, pageSize }: UseClimateCommentsArgs) {
  const [comments, setComments] = useState<ClimateComment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!surveyId) {
      setComments([]);
      setTotal(0);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error } = await supabase.rpc("get_survey_text_responses", {
        _survey_id: surveyId,
        _search: search || undefined,
        _limit: pageSize,
        _offset: page * pageSize,
      });
      if (cancelled) return;
      if (error) {
        toast.error("Erro ao carregar comentários: " + error.message);
        setComments([]);
        setTotal(0);
      } else {
        const rows = (data ?? []) as Array<ClimateComment & { total_count: number }>;
        setComments(
          rows.map((r) => ({
            question_text: r.question_text,
            comment: r.comment,
            created_at: r.created_at,
          }))
        );
        setTotal(rows.length > 0 ? Number(rows[0].total_count) : 0);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [surveyId, search, page, pageSize]);

  return { comments, total, loading };
}

export interface HeatmapCell {
  department: string;
  dimension: string;
  avg_score: number | null;
  respondents: number;
  responses: number;
  suppressed: boolean;
}

interface HeatmapRow {
  out_department: string;
  out_dimension: string;
  out_avg_score: number | string | null;
  out_respondents: number;
  out_responses: number;
  out_suppressed: boolean;
}

/**
 * Admin-only: mapa de calor por departamento x dimensão de uma pesquisa.
 * O RPC aplica k-anonimato (mínimo 3 respondentes) — células suprimidas
 * chegam com `avg_score = null` e `suppressed = true`.
 */
export function useClimateHeatmap(surveyId: string | null, minN = 3) {
  const [cells, setCells] = useState<HeatmapCell[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!surveyId) {
      setCells([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error: rpcError } = await supabase.rpc("get_climate_heatmap", {
        _survey_id: surveyId,
        _min_n: minN,
      });
      if (cancelled) return;
      if (rpcError) {
        setError(rpcError.message);
        setCells([]);
      } else {
        setError(null);
        setCells(
          ((data ?? []) as HeatmapRow[]).map((r) => ({
            department: r.out_department,
            dimension: r.out_dimension,
            avg_score: r.out_avg_score === null ? null : Number(r.out_avg_score),
            respondents: r.out_respondents ?? 0,
            responses: r.out_responses ?? 0,
            suppressed: !!r.out_suppressed,
          })),
        );
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [surveyId, minN]);

  const departments = useMemo(
    () => Array.from(new Set(cells.map((c) => c.department))).sort((a, b) => a.localeCompare(b, "pt-BR")),
    [cells],
  );
  const dimensions = useMemo(
    () => Array.from(new Set(cells.map((c) => c.dimension))).sort((a, b) => a.localeCompare(b, "pt-BR")),
    [cells],
  );

  return { cells, departments, dimensions, loading, error };
}

export type GroupDimension = "department" | "job_title" | "location" | "manager";

export const GROUP_DIMENSION_LABELS: Record<GroupDimension, string> = {
  department: "Departamento",
  job_title: "Cargo",
  location: "Localidade",
  manager: "Gestor",
};

export const GROUP_DIMENSIONS: GroupDimension[] = ["department", "job_title", "location", "manager"];

export interface GroupComparisonRow {
  group: string;
  dimension: GroupDimension;
  avg_score: number | null;
  company_avg: number | null;
  respondents: number;
  responses: number;
  suppressed: boolean;
}

interface GroupComparisonRawRow {
  out_group: string;
  out_dimension: string;
  out_avg_score: number | string | null;
  out_company_avg: number | string | null;
  out_respondents: number | null;
  out_responses: number | null;
  out_suppressed: boolean | null;
}

function toNumberOrNull(value: number | string | null): number | null {
  return value === null || value === undefined ? null : Number(value);
}

/**
 * Admin-only: media da pesquisa de clima por grupo (departamento, cargo,
 * localidade ou gestor) comparada com a media da empresa.
 * O RPC aplica k-anonimato (minimo 3 respondentes) â€” grupos abaixo do piso
 * chegam com `avg_score = null` e `suppressed = true`.
 */
export function useSurveyGroupComparison(
  surveyId: string | null,
  dimension: GroupDimension = "department",
  minN = 3,
) {
  const [rows, setRows] = useState<GroupComparisonRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!surveyId) {
      setRows([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const { data, error: rpcError } = await supabase.rpc("get_survey_group_comparison", {
        _survey_id: surveyId,
        _dimension: dimension,
        _min_n: minN,
      });
      if (cancelled) return;
      if (rpcError) {
        setError(rpcError.message);
        setRows([]);
      } else {
        setError(null);
        setRows(
          ((data ?? []) as GroupComparisonRawRow[]).map((r) => ({
            group: r.out_group,
            dimension: (r.out_dimension as GroupDimension) ?? dimension,
            avg_score: toNumberOrNull(r.out_avg_score),
            company_avg: toNumberOrNull(r.out_company_avg),
            respondents: r.out_respondents ?? 0,
            responses: r.out_responses ?? 0,
            suppressed: !!r.out_suppressed,
          })),
        );
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [surveyId, dimension, minN]);

  return { rows, loading, error };
}
