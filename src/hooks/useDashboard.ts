import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createRealtimeChannel } from "@/lib/realtime";
import {
  avgObjectiveProgress,
  buildCompetencyRadar,
  buildFeedbackTrend,
  buildObjectiveBars,
  buildOneOnOneFreq,
  calculateEnps,
  pickJoin,
  type CompetencyAvg,
  type FeedbackTrendPoint,
  type ObjectiveProgressBar,
  type OneOnOneFreqPoint,
  type RawFeedbackTrendRow,
  type RawObjective,
  type RawOneOnOne,
  type RawRatingRow,
} from "@/lib/dashboard/aggregate";

export type { FeedbackTrendPoint, OneOnOneFreqPoint, CompetencyAvg, ObjectiveProgressBar };

export interface DashboardKPIs {
  objectivesAvgProgress: number;
  objectivesCount: number;
  feedbacksMonth: number;
  feedbacksMonthDelta: number;
  oneOnOnesUpcoming: number;
  oneOnOnesCompleted: number;
  trainingsInProgress: number;
  trainingsCompleted: number;
  enps: number | null;
  evaluationsAvgScore: number | null;
  evaluationsPending: number;
}

export interface RecentActivity {
  id: string;
  kind: "feedback" | "kr_update" | "one_on_one" | "training" | "evaluation";
  title: string;
  description: string;
  at: string;
  link: string;
}

export interface UpcomingItem {
  id: string;
  kind: "one_on_one" | "evaluation" | "kr_deadline" | "pdi_action";
  title: string;
  description: string;
  at: string | null;
  link: string;
}

export type CompetenciesPeriodDays = 30 | 90 | 180 | 365 | "all";
const DEFAULT_COMPETENCIES_PERIOD: CompetenciesPeriodDays = "all";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  main: (uid: string | undefined) => [...dashboardKeys.all, "main", uid ?? "anon"] as const,
  competencies: (uid: string | undefined, period: CompetenciesPeriodDays) =>
    [...dashboardKeys.all, "competencies", uid ?? "anon", period] as const,
};

// ────────────────────────────────────────────────────────────────────────────
// Data layer
// ────────────────────────────────────────────────────────────────────────────

interface EnrollmentRow {
  id: string;
  status: string;
  progress: number | null;
  completed_at: string | null;
  training: { id: string; title: string } | { id: string; title: string }[] | null;
}

interface SubmittedEvalRow {
  id: string;
  overall_score: number | null;
  submitted_at: string | null;
}

interface PdiActionRow {
  id: string;
  title: string;
  due_date: string | null;
}

export interface DashboardMainPayload {
  kpis: DashboardKPIs;
  feedbackTrend: FeedbackTrendPoint[];
  oneOnOneFreq: OneOnOneFreqPoint[];
  objectivesBars: ObjectiveProgressBar[];
  activities: RecentActivity[];
  upcoming: UpcomingItem[];
}

async function fetchDashboardMain(uid: string): Promise<DashboardMainPayload> {
  const now = new Date();
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString();
  const eightWeeksAgo = new Date(now.getTime() - 8 * 7 * 24 * 3600 * 1000).toISOString();

  const [
    objectivesRes,
    feedbacksMonthRes,
    feedbacksPrevRes,
    feedbacksTrendRes,
    oneOnOnesRes,
    enrollmentsRes,
    evaluationsAsEvalueeRes,
    evaluationsPendingRes,
    activeSurveyRes,
    pdiActionsRes,
  ] = await Promise.all([
    supabase.from("objectives").select("id, title, progress").eq("owner_id", uid),
    supabase
      .from("feedbacks")
      .select("id", { count: "exact", head: true })
      .eq("to_id", uid)
      .gte("created_at", startMonth),
    supabase
      .from("feedbacks")
      .select("id", { count: "exact", head: true })
      .eq("to_id", uid)
      .gte("created_at", startPrevMonth)
      .lt("created_at", startMonth),
    supabase
      .from("feedbacks")
      .select("type, created_at")
      .eq("to_id", uid)
      .gte("created_at", sixMonthsAgo),
    supabase
      .from("one_on_ones")
      .select(
        "id, scheduled_at, status, manager_id, report_id, manager:profiles!one_on_ones_manager_id_fkey(full_name), report:profiles!one_on_ones_report_id_fkey(full_name)",
      )
      .or(`manager_id.eq.${uid},report_id.eq.${uid}`)
      .gte("scheduled_at", eightWeeksAgo),
    supabase
      .from("training_enrollments")
      .select("id, status, progress, completed_at, training:trainings(id, title)")
      .eq("user_id", uid),
    supabase
      .from("evaluations")
      .select("id, overall_score, submitted_at")
      .eq("evaluee_id", uid)
      .eq("status", "submitted"),
    supabase
      .from("evaluations")
      .select("id", { count: "exact", head: true })
      .eq("evaluator_id", uid)
      .in("status", ["pending", "in_progress"]),
    supabase
      .from("climate_surveys")
      .select("id")
      .eq("status", "active")
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("pdi_actions")
      .select("id, title, due_date, plan:pdi_plans!inner(employee_id)")
      .eq("plan.employee_id", uid)
      .eq("completed", false)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
  ]);

  // HK-007: nenhuma das consultas principais verificava `.error` — uma falha de
  // RLS, rede ou permissão devolvia `data: null` e o Dashboard exibia KPIs zerados
  // como se estivesse tudo certo. Falha explícita aqui ativa o aviso + retry.
  const mainFailures = [
    objectivesRes,
    feedbacksMonthRes,
    feedbacksPrevRes,
    feedbacksTrendRes,
    oneOnOnesRes,
    enrollmentsRes,
    evaluationsAsEvalueeRes,
    evaluationsPendingRes,
    activeSurveyRes,
    pdiActionsRes,
  ] as { error: { message?: string } | null }[];
  const mainFailure = mainFailures.find((res) => res?.error);
  if (mainFailure?.error) {
    throw new Error(mainFailure.error.message || "Falha ao carregar o painel");
  }

  const objectives = (objectivesRes.data ?? []) as RawObjective[];
  const feedbackTrendRows = (feedbacksTrendRes.data ?? []) as RawFeedbackTrendRow[];
  const oneOnOnes = (oneOnOnesRes.data ?? []) as RawOneOnOne[];
  const enrollments = (enrollmentsRes.data ?? []) as EnrollmentRow[];
  const submittedEvals = (evaluationsAsEvalueeRes.data ?? []) as SubmittedEvalRow[];
  const pdiActions = (pdiActionsRes.data ?? []) as PdiActionRow[];

  // Objectives / Feedback / 1:1s / Trainings — via agregadores puros.
  const objectivesBars = buildObjectiveBars(objectives);
  const avgObj = avgObjectiveProgress(objectives);
  const feedbackTrend = buildFeedbackTrend(feedbackTrendRows, now);
  const oneOnOneFreq = buildOneOnOneFreq(oneOnOnes, now);
  const upcomingMeetings = oneOnOnes.filter(
    (m) => m.status === "scheduled" && new Date(m.scheduled_at) >= now,
  );
  const completedMeetings = oneOnOnes.filter((m) => m.status === "completed");
  const inProgress = enrollments.filter((e) => e.status === "in_progress").length;
  const completedTr = enrollments.filter((e) => e.status === "completed").length;

  const avgScore =
    submittedEvals.length > 0
      ? submittedEvals.reduce((s, e) => s + Number(e.overall_score ?? 0), 0) /
        submittedEvals.length
      : null;

  // eNPS: consulta secundária dependente de active survey — só se existir.
  let enps: number | null = null;
  const activeSurvey = activeSurveyRes.data;
  if (activeSurvey) {
    const { data: enpsResp } = await supabase
      .from("survey_responses")
      .select("numeric_value, question:survey_questions!inner(type, survey_id)")
      .eq("question.survey_id", activeSurvey.id)
      .eq("question.type", "enps");
    const vals = ((enpsResp ?? []) as { numeric_value: number | null }[])
      .map((r) => r.numeric_value)
      .filter((v): v is number => v !== null && v !== undefined);
    enps = calculateEnps(vals);
  }

  const kpis: DashboardKPIs = {
    objectivesAvgProgress: Math.round(avgObj),
    objectivesCount: objectives.length,
    feedbacksMonth: feedbacksMonthRes.count ?? 0,
    feedbacksMonthDelta: (feedbacksMonthRes.count ?? 0) - (feedbacksPrevRes.count ?? 0),
    oneOnOnesUpcoming: upcomingMeetings.length,
    oneOnOnesCompleted: completedMeetings.length,
    trainingsInProgress: inProgress,
    trainingsCompleted: completedTr,
    enps,
    evaluationsAvgScore: avgScore,
    evaluationsPending: evaluationsPendingRes.count ?? 0,
  };

  // Atividades recentes.
  const activities: RecentActivity[] = [];
  feedbackTrendRows.slice(-3).forEach((f, i) => {
    activities.push({
      id: `fb-${i}-${f.created_at}`,
      kind: "feedback",
      title: "Novo feedback recebido",
      description: `Tipo: ${f.type}`,
      at: f.created_at,
      link: "/feedback",
    });
  });
  completedMeetings.slice(0, 3).forEach((m) => {
    const other =
      m.manager_id === uid ? pickJoin(m.report)?.full_name : pickJoin(m.manager)?.full_name;
    activities.push({
      id: `oo-${m.id}`,
      kind: "one_on_one",
      title: "1:1 realizada",
      description: `Com ${other ?? "colega"}`,
      at: m.scheduled_at,
      link: "/one-on-one",
    });
  });
  enrollments
    .filter((e) => e.status === "completed")
    .slice(0, 3)
    .forEach((e) => {
      const training = pickJoin(e.training);
      activities.push({
        id: `tr-${e.id}`,
        kind: "training",
        title: "Treinamento concluído",
        description: training?.title ?? "Curso",
        at: e.completed_at ?? new Date().toISOString(),
        link: "/treinamentos",
      });
    });
  submittedEvals.slice(0, 2).forEach((e) => {
    activities.push({
      id: `ev-${e.id}`,
      kind: "evaluation",
      title: "Avaliação recebida",
      description: `Score: ${Number(e.overall_score ?? 0).toFixed(1)}`,
      at: e.submitted_at ?? new Date().toISOString(),
      link: "/avaliacao",
    });
  });
  activities.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  // Próximos itens.
  const upcoming: UpcomingItem[] = [];
  upcomingMeetings
    .slice()
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
    .slice(0, 4)
    .forEach((m) => {
      const other =
        m.manager_id === uid ? pickJoin(m.report)?.full_name : pickJoin(m.manager)?.full_name;
      upcoming.push({
        id: `up-oo-${m.id}`,
        kind: "one_on_one",
        title: "1:1 agendada",
        description: `Com ${other ?? "colega"}`,
        at: m.scheduled_at,
        link: "/one-on-one",
      });
    });
  if ((evaluationsPendingRes.count ?? 0) > 0) {
    upcoming.push({
      id: "up-ev-pending",
      kind: "evaluation",
      title: "Avaliações pendentes",
      description: `${evaluationsPendingRes.count} para responder`,
      at: null,
      link: "/avaliacao",
    });
  }
  pdiActions.forEach((a) => {
    upcoming.push({
      id: `up-pdi-${a.id}`,
      kind: "pdi_action",
      title: a.title,
      description: "Ação de desenvolvimento",
      at: a.due_date,
      link: "/pdi",
    });
  });

  return {
    kpis,
    feedbackTrend,
    oneOnOneFreq,
    objectivesBars,
    activities: activities.slice(0, 6),
    upcoming: upcoming.slice(0, 8),
  };
}

async function fetchCompetencyRadar(
  uid: string,
  period: CompetenciesPeriodDays,
): Promise<CompetencyAvg[]> {
  let query = supabase
    .from("evaluation_ratings")
    .select(
      "rating, competency:competencies(name), evaluation:evaluations!inner(evaluee_id, status, submitted_at)",
    )
    .eq("evaluation.evaluee_id", uid)
    .eq("evaluation.status", "submitted");
  if (period !== "all") {
    const cutoff = new Date(Date.now() - period * 24 * 3600 * 1000).toISOString();
    query = query.gte("evaluation.submitted_at", cutoff);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message || "Falha ao carregar competências");
  return buildCompetencyRadar((data ?? []) as RawRatingRow[]);
}

// ────────────────────────────────────────────────────────────────────────────
// Hook
// ────────────────────────────────────────────────────────────────────────────

const EMPTY_KPIS: DashboardKPIs = {
  objectivesAvgProgress: 0,
  objectivesCount: 0,
  feedbacksMonth: 0,
  feedbacksMonthDelta: 0,
  oneOnOnesUpcoming: 0,
  oneOnOnesCompleted: 0,
  trainingsInProgress: 0,
  trainingsCompleted: 0,
  enps: null,
  evaluationsAvgScore: null,
  evaluationsPending: 0,
};

const REALTIME_TABLES = [
  "feedbacks",
  "objectives",
  "key_results",
  "one_on_ones",
  "training_enrollments",
  "evaluations",
  "pdi_actions",
  "pdi_plans",
] as const;

/** Janela de agrupamento das alterações em tempo real (E088 / HK-032). */
const REALTIME_INVALIDATE_DELAY_MS = 1_500;

export function useDashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [competenciesPeriod, setCompetenciesPeriod] = useState<CompetenciesPeriodDays>(
    DEFAULT_COMPETENCIES_PERIOD,
  );

  const mainQuery = useQuery({
    queryKey: dashboardKeys.main(user?.id),
    queryFn: () => fetchDashboardMain(user!.id),
    enabled: !!user,
    staleTime: 30_000,
  });

  const competenciesQuery = useQuery({
    queryKey: dashboardKeys.competencies(user?.id, competenciesPeriod),
    queryFn: () => fetchCompetencyRadar(user!.id, competenciesPeriod),
    enabled: !!user,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const invalidate = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        qc.invalidateQueries({ queryKey: dashboardKeys.all });
      }, REALTIME_INVALIDATE_DELAY_MS);
    };
    const ch = createRealtimeChannel(
      `dashboard-rt-${user.id}`,
      REALTIME_TABLES.map((table) => ({ table, onChange: invalidate })),
    );
    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(ch);
    };
  }, [user, qc]);

  const main = mainQuery.data;

  return {
    loading: mainQuery.isPending,
    mainError: mainQuery.error
      ? mainQuery.error instanceof Error
        ? mainQuery.error.message
        : "Falha ao carregar o painel"
      : null,
    reloadMain: () => qc.invalidateQueries({ queryKey: dashboardKeys.main(user?.id) }),
    kpis: main?.kpis ?? EMPTY_KPIS,
    feedbackTrend: main?.feedbackTrend ?? [],
    oneOnOneFreq: main?.oneOnOneFreq ?? [],
    competencies: competenciesQuery.data ?? [],
    competenciesError: competenciesQuery.error
      ? competenciesQuery.error instanceof Error
        ? competenciesQuery.error.message
        : "Falha ao carregar competências"
      : null,
    competenciesLoading: competenciesQuery.isFetching,
    competenciesPeriod,
    setCompetenciesPeriod,
    reloadCompetencies: () =>
      qc.invalidateQueries({
        queryKey: dashboardKeys.competencies(user?.id, competenciesPeriod),
      }),
    objectivesBars: main?.objectivesBars ?? [],
    activities: main?.activities ?? [],
    upcoming: main?.upcoming ?? [],
    reload: () => qc.invalidateQueries({ queryKey: dashboardKeys.all }),
  };
}
