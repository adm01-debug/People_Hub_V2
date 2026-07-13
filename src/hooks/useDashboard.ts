import { useEffect, useId, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createRealtimeChannel } from "@/lib/realtime";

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

export interface FeedbackTrendPoint {
  month: string;
  praise: number;
  constructive: number;
  suggestion: number;
  request: number;
}

export interface OneOnOneFreqPoint {
  week: string;
  count: number;
}

export interface CompetencyAvg {
  subject: string;
  score: number;
  fullMark: number;
}

export interface ObjectiveProgressBar {
  name: string;
  progress: number;
  color: string;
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

const MONTH_LABELS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const BAR_COLORS = [
  "hsl(270 60% 55%)",
  "hsl(142 70% 45%)",
  "hsl(38 92% 50%)",
  "hsl(210 90% 55%)",
  "hsl(280 70% 60%)",
  "hsl(0 84% 60%)",
];

/** Allowed period filters (in days) for the competencies radar. */
export type CompetenciesPeriodDays = 30 | 90 | 180 | 365 | "all";

const DEFAULT_COMPETENCIES_PERIOD: CompetenciesPeriodDays = "all";

export function useDashboard() {
  const { user } = useAuth();
  const channelId = useId();
  const [loading, setLoading] = useState(true);
  const [competenciesPeriod, setCompetenciesPeriod] =
    useState<CompetenciesPeriodDays>(DEFAULT_COMPETENCIES_PERIOD);
  const [kpis, setKpis] = useState<DashboardKPIs>({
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
  });
  const [feedbackTrend, setFeedbackTrend] = useState<FeedbackTrendPoint[]>([]);
  const [oneOnOneFreq, setOneOnOneFreq] = useState<OneOnOneFreqPoint[]>([]);
  const [competencies, setCompetencies] = useState<CompetencyAvg[]>([]);
  const [objectivesBars, setObjectivesBars] = useState<ObjectiveProgressBar[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingItem[]>([]);
  // Erro específico do radar de competências (ratingsRes). Permite mostrar
  // aviso e botão "Tentar novamente" sem afetar o resto do Dashboard.
  const [competenciesError, setCompetenciesError] = useState<string | null>(null);
  const [competenciesLoading, setCompetenciesLoading] = useState(false);

  // Recarrega APENAS a query de competências (radar). Usado pelo botão de
  // retry e quando o filtro de período do radar muda.
  const reloadCompetencies = useCallback(async () => {
    if (!user) return;
    setCompetenciesLoading(true);
    setCompetenciesError(null);
    let query = supabase
      .from("evaluation_ratings")
      .select(
        "rating, competency:competencies(name), evaluation:evaluations!inner(evaluee_id, status, submitted_at)",
      )
      .eq("evaluation.evaluee_id", user.id)
      .eq("evaluation.status", "submitted");
    if (competenciesPeriod !== "all") {
      const cutoff = new Date(
        Date.now() - competenciesPeriod * 24 * 3600 * 1000,
      ).toISOString();
      query = query.gte("evaluation.submitted_at", cutoff);
    }
    const { data, error } = await query;
    if (error) {
      setCompetenciesError(error.message || "Falha ao carregar competências");
      setCompetenciesLoading(false);
      return;
    }
    const compMap: Record<string, { sum: number; count: number }> = {};
    (data ?? []).forEach((r: any) => {
      const name = r.competency?.name;
      if (!name) return;
      if (!compMap[name]) compMap[name] = { sum: 0, count: 0 };
      compMap[name].sum += Number(r.rating);
      compMap[name].count += 1;
    });
    setCompetencies(
      Object.entries(compMap).map(([subject, v]) => ({
        subject,
        score: Math.round((v.sum / v.count) * 20),
        fullMark: 100,
      })),
    );
    setCompetenciesLoading(false);
  }, [user, competenciesPeriod]);

  // Recarrega o radar sempre que o filtro de período mudar (após o load inicial).
  useEffect(() => {
    if (!user) return;
    reloadCompetencies();
  }, [competenciesPeriod, reloadCompetencies, user]);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const uid = user.id;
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
      ratingsRes,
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
        .select("id, scheduled_at, status, manager_id, report_id, manager:profiles!one_on_ones_manager_id_fkey(full_name), report:profiles!one_on_ones_report_id_fkey(full_name)")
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
      (() => {
        let q = supabase
          .from("evaluation_ratings")
          .select(
            "rating, competency:competencies(name), evaluation:evaluations!inner(evaluee_id, status, submitted_at)",
          )
          .eq("evaluation.evaluee_id", uid)
          .eq("evaluation.status", "submitted");
        if (competenciesPeriod !== "all") {
          const cutoff = new Date(
            Date.now() - competenciesPeriod * 24 * 3600 * 1000,
          ).toISOString();
          q = q.gte("evaluation.submitted_at", cutoff);
        }
        return q;
      })(),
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

    // Objectives
    const objectives = objectivesRes.data ?? [];
    const avgObj =
      objectives.length > 0
        ? objectives.reduce((s, o) => s + Number(o.progress || 0), 0) / objectives.length
        : 0;
    setObjectivesBars(
      objectives.slice(0, 6).map((o, i) => ({
        name: o.title.length > 24 ? o.title.slice(0, 22) + "…" : o.title,
        progress: Math.round(Number(o.progress || 0)),
        color: BAR_COLORS[i % BAR_COLORS.length],
      }))
    );

    // Feedback trend (6 months)
    const trendBuckets: Record<string, FeedbackTrendPoint> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      trendBuckets[key] = {
        month: MONTH_LABELS[d.getMonth()],
        praise: 0,
        constructive: 0,
        suggestion: 0,
        request: 0,
      };
    }
    type FeedbackTrendKey = "praise" | "constructive" | "suggestion" | "request";
    const isTrendKey = (k: string): k is FeedbackTrendKey =>
      k === "praise" || k === "constructive" || k === "suggestion" || k === "request";
    (feedbacksTrendRes.data ?? []).forEach((f: { created_at: string; type: string }) => {
      const d = new Date(f.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = trendBuckets[key];
      if (bucket && isTrendKey(f.type)) bucket[f.type] += 1;
    });

    setFeedbackTrend(Object.values(trendBuckets));

    // 1:1 frequency by week (last 8 weeks)
    const weekBuckets: Record<string, OneOnOneFreqPoint> = {};
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 7 * 24 * 3600 * 1000);
      const wk = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
      weekBuckets[wk] = { week: wk, count: 0 };
    }
    const oneOnOnes = oneOnOnesRes.data ?? [];
    oneOnOnes.forEach((m: { scheduled_at: string }) => {
      const d = new Date(m.scheduled_at);
      const diffWeeks = Math.floor((now.getTime() - d.getTime()) / (7 * 24 * 3600 * 1000));
      if (diffWeeks >= 0 && diffWeeks <= 7) {
        const refDate = new Date(now.getTime() - diffWeeks * 7 * 24 * 3600 * 1000);
        const wk = `${refDate.getDate().toString().padStart(2, "0")}/${(refDate.getMonth() + 1).toString().padStart(2, "0")}`;
        if (weekBuckets[wk]) weekBuckets[wk].count += 1;
      }
    });
    setOneOnOneFreq(Object.values(weekBuckets));

    const upcomingMeetings = oneOnOnes.filter(
      (m: any) => m.status === "scheduled" && new Date(m.scheduled_at) >= now
    );
    const completedMeetings = oneOnOnes.filter((m: any) => m.status === "completed");

    // Trainings
    const enrollments = enrollmentsRes.data ?? [];
    const inProgress = enrollments.filter((e: any) => e.status === "in_progress").length;
    const completedTr = enrollments.filter((e: any) => e.status === "completed").length;

    // Evaluations
    const submittedEvals = evaluationsAsEvalueeRes.data ?? [];
    const avgScore =
      submittedEvals.length > 0
        ? submittedEvals.reduce((s, e) => s + Number(e.overall_score || 0), 0) / submittedEvals.length
        : null;

    // Competency radar — captura erro para exibir aviso amigável no card.
    if (ratingsRes.error) {
      setCompetenciesError(
        ratingsRes.error.message || "Falha ao carregar competências",
      );
      setCompetencies([]);
    } else {
      setCompetenciesError(null);
      const compMap: Record<string, { sum: number; count: number }> = {};
      (ratingsRes.data ?? []).forEach((r: any) => {
        const name = r.competency?.name;
        if (!name) return;
        if (!compMap[name]) compMap[name] = { sum: 0, count: 0 };
        compMap[name].sum += Number(r.rating);
        compMap[name].count += 1;
      });
      setCompetencies(
        Object.entries(compMap).map(([subject, v]) => ({
          subject,
          score: Math.round((v.sum / v.count) * 20),
          fullMark: 100,
        })),
      );
    }

    // eNPS from active survey
    let enps: number | null = null;
    const activeSurvey = activeSurveyRes.data;
    if (activeSurvey) {
      const { data: enpsResp } = await supabase
        .from("survey_responses")
        .select("numeric_value, question:survey_questions!inner(type, survey_id)")
        .eq("question.survey_id", activeSurvey.id)
        .eq("question.type", "enps");
      const vals = (enpsResp ?? [])
        .map((r: any) => r.numeric_value)
        .filter((v: any) => v !== null && v !== undefined) as number[];
      if (vals.length > 0) {
        const promoters = vals.filter((v) => v >= 9).length;
        const detractors = vals.filter((v) => v <= 6).length;
        enps = Math.round(((promoters - detractors) / vals.length) * 100);
      }
    }

    setKpis({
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
    });

    // Recent activities (mix from already loaded data)
    const acts: RecentActivity[] = [];
    (feedbacksTrendRes.data ?? []).slice(-3).forEach((f: any, i) => {
      acts.push({
        id: `fb-${i}-${f.created_at}`,
        kind: "feedback",
        title: "Novo feedback recebido",
        description: `Tipo: ${f.type}`,
        at: f.created_at,
        link: "/feedback",
      });
    });
    completedMeetings.slice(0, 3).forEach((m: any) => {
      const otherName =
        m.manager_id === uid ? m.report?.full_name : m.manager?.full_name;
      acts.push({
        id: `oo-${m.id}`,
        kind: "one_on_one",
        title: "1:1 realizada",
        description: `Com ${otherName ?? "colega"}`,
        at: m.scheduled_at,
        link: "/one-on-one",
      });
    });
    enrollments
      .filter((e: any) => e.status === "completed")
      .slice(0, 3)
      .forEach((e: any) => {
        acts.push({
          id: `tr-${e.id}`,
          kind: "training",
          title: "Treinamento concluído",
          description: e.training?.title ?? "Curso",
          at: e.completed_at ?? new Date().toISOString(),
          link: "/treinamentos",
        });
      });
    submittedEvals.slice(0, 2).forEach((e: any) => {
      acts.push({
        id: `ev-${e.id}`,
        kind: "evaluation",
        title: "Avaliação recebida",
        description: `Score: ${Number(e.overall_score ?? 0).toFixed(1)}`,
        at: e.submitted_at ?? new Date().toISOString(),
        link: "/avaliacao",
      });
    });
    acts.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
    setActivities(acts.slice(0, 6));

    // Upcoming items
    const up: UpcomingItem[] = [];
    upcomingMeetings
      .sort((a: any, b: any) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
      .slice(0, 4)
      .forEach((m: any) => {
        const otherName =
          m.manager_id === uid ? m.report?.full_name : m.manager?.full_name;
        up.push({
          id: `up-oo-${m.id}`,
          kind: "one_on_one",
          title: "1:1 agendada",
          description: `Com ${otherName ?? "colega"}`,
          at: m.scheduled_at,
          link: "/one-on-one",
        });
      });
    if ((evaluationsPendingRes.count ?? 0) > 0) {
      up.push({
        id: "up-ev-pending",
        kind: "evaluation",
        title: "Avaliações pendentes",
        description: `${evaluationsPendingRes.count} para responder`,
        at: null,
        link: "/avaliacao",
      });
    }
    (pdiActionsRes.data ?? []).forEach((a: any) => {
      up.push({
        id: `up-pdi-${a.id}`,
        kind: "pdi_action",
        title: a.title,
        description: "Ação de desenvolvimento",
        at: a.due_date,
        link: "/pdi",
      });
    });
    setUpcoming(up.slice(0, 8));

    setLoading(false);
  }, [user, competenciesPeriod]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    const ch = createRealtimeChannel(`dashboard-rt-${user.id}-${channelId}`, [
      { table: "feedbacks", onChange: () => load() },
      { table: "objectives", onChange: () => load() },
      { table: "key_results", onChange: () => load() },
      { table: "one_on_ones", onChange: () => load() },
      { table: "training_enrollments", onChange: () => load() },
      { table: "evaluations", onChange: () => load() },
      { table: "pdi_actions", onChange: () => load() },
      { table: "pdi_plans", onChange: () => load() },
    ]);
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load, channelId]);

  return {
    loading,
    kpis,
    feedbackTrend,
    oneOnOneFreq,
    competencies,
    competenciesError,
    competenciesLoading,
    competenciesPeriod,
    setCompetenciesPeriod,
    reloadCompetencies,
    objectivesBars,
    activities,
    upcoming,
    reload: load,
  };
}
