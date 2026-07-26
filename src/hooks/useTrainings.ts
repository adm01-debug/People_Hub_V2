import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import type { Database } from "@/integrations/supabase/types";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createRealtimeChannel } from "@/lib/realtime";

export type Training = Database["public"]["Tables"]["trainings"]["Row"];
export type Enrollment = Database["public"]["Tables"]["training_enrollments"]["Row"];
export type TrainingType = Database["public"]["Enums"]["training_type"];
export type EnrollmentStatus = Database["public"]["Enums"]["enrollment_status"];
export type TrainingReview = Database["public"]["Tables"]["training_reviews"]["Row"];

/**
 * Métricas organizacionais agregadas de treinamentos.
 *
 * Antes buscávamos TODAS as matrículas no cliente para contar. Isso tinha dois
 * defeitos graves:
 *
 * 1. **Correção** — a RLS de `training_enrollments` só expõe as próprias
 *    matrículas (e as da equipe, para gestores). Logo, um colaborador via
 *    "matrículas totais = 1" e taxa de conclusão calculada sobre a própria
 *    amostra, e não sobre a organização.
 * 2. **Escala** — o payload crescia linearmente com o headcount para produzir
 *    apenas alguns números.
 *
 * A RPC `get_trainings_metrics` (SECURITY DEFINER, autenticada) resolve ambos:
 * agrega no banco e devolve payload O(nº de cursos).
 */
export interface TrainingCounts {
  training_id: string;
  enrolled: number;
  active: number;
  completed: number;
}

export interface TrainingsMetrics {
  total_enrollments: number;
  unique_learners: number;
  completed_total: number;
  active_total: number;
  per_training: TrainingCounts[];
  /** Conclusões dos últimos 6 meses, chave `YYYY-MM`. */
  completions_by_month: { month: string; count: number }[];
}

const EMPTY_METRICS: TrainingsMetrics = {
  total_enrollments: 0,
  unique_learners: 0,
  completed_total: 0,
  active_total: 0,
  per_training: [],
  completions_by_month: [],
};

/**
 * A RPC devolve JSONB — o cast direto para `TrainingsMetrics` é uma promessa
 * que o runtime não garante (payload parcial, RPC ausente no ambiente de teste,
 * erro silencioso ⇒ `null`). Normalizamos campo a campo para que nenhum consumidor
 * possa esbarrar em `undefined.map(...)` durante o render.
 */
function normalizeMetrics(raw: unknown): TrainingsMetrics {
  if (!raw || typeof raw !== "object") return EMPTY_METRICS;
  const m = raw as Partial<TrainingsMetrics>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  return {
    total_enrollments: num(m.total_enrollments),
    unique_learners: num(m.unique_learners),
    completed_total: num(m.completed_total),
    active_total: num(m.active_total),
    per_training: Array.isArray(m.per_training) ? m.per_training : [],
    completions_by_month: Array.isArray(m.completions_by_month) ? m.completions_by_month : [],
  };
}

export interface TrainingWithEnrollment extends Training {
  enrollment?: Enrollment;
  enrolled_count?: number;
  /** Matrículas não concluídas do curso, em toda a organização. */
  active_count?: number;
  my_review?: TrainingReview;
}

interface SharedState {
  trainings: Training[];
  myEnrollments: Enrollment[];
  metrics: TrainingsMetrics;
  myReviews: TrainingReview[];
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
    const [{ data: tr }, { data: myEnr }, { data: metricsData }, { data: myRev }] =
      await Promise.all([
        supabase.from("trainings").select("*").order("created_at", { ascending: false }),
        supabase.from("training_enrollments").select("*").eq("user_id", userId),
        // Agregação server-side: payload O(nº de cursos), imune à RLS por linha.
        supabase.rpc("get_trainings_metrics"),
        supabase.from("training_reviews").select("*").eq("user_id", userId),
      ]);
    if (!cache || cache.userId !== userId) return;
    cache.state = {
      trainings: (tr ?? []) as Training[],
      myEnrollments: (myEnr ?? []) as Enrollment[],
      metrics: (metricsData as unknown as TrainingsMetrics | null) ?? EMPTY_METRICS,
      myReviews: (myRev ?? []) as TrainingReview[],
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
        trainings: [],
        myEnrollments: [],
        metrics: EMPTY_METRICS,
        myReviews: [],
        loading: true,
      },
      channel: null,
      listeners: new Set(),
      refCount: 0,
      inflight: null,
    };
    const ch = createRealtimeChannel(`trainings-rt-${userId}`, [
      { table: "trainings", onChange: () => fetchAll(userId) },
      { table: "training_enrollments", onChange: () => fetchAll(userId) },
      { table: "training_reviews", onChange: () => fetchAll(userId) },
    ]);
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

export function useTrainingsList() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [state, setState] = useState<SharedState>(
    cache?.state ?? {
      trainings: [],
      myEnrollments: [],
      metrics: EMPTY_METRICS,
      myReviews: [],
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

  const trainings = useMemo<TrainingWithEnrollment[]>(() => {
    const counts = new Map<string, TrainingCounts>(
      state.metrics.per_training.map((c) => [c.training_id, c]),
    );
    return state.trainings.map((t) => ({
      ...t,
      enrollment: state.myEnrollments.find((e) => e.training_id === t.id),
      enrolled_count: counts.get(t.id)?.enrolled ?? 0,
      active_count: counts.get(t.id)?.active ?? 0,
      my_review: state.myReviews.find((r) => r.training_id === t.id),
    }));
  }, [state]);

  const stats = useMemo(() => {
    const totalCourses = state.trainings.length;
    const totalMinutes = state.trainings.reduce((s, t) => s + (t.duration_minutes ?? 0), 0);
    const uniqueLearners = state.metrics.unique_learners;
    const certificates = state.metrics.completed_total;
    const completionRate = state.metrics.total_enrollments
      ? (certificates / state.metrics.total_enrollments) * 100
      : 0;
    return {
      totalCourses,
      totalHours: Math.round(totalMinutes / 60),
      uniqueLearners,
      certificates,
      completionRate,
    };
  }, [state]);

  return {
    trainings,
    metrics: state.metrics,
    loading: state.loading,
    stats,
    isAdmin,
  };
}

export function useTrainingMutations() {
  const { user } = useAuth();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();

  const enroll = useCallback(
    async (trainingId: string) => {
      if (!user) return;
      const { error } = await supabase.from("training_enrollments").insert({
        training_id: trainingId,
        user_id: user.id,
        status: "in_progress",
        progress: 0,
      });
      if (error) {
        toast.error("Erro ao matricular: " + error.message);
        announceError("Erro na inscrição");
        return;
      }
      toast.success("Matrícula realizada!");
      announceSuccess("Matrícula no curso realizada");
    },
    [user, announceSuccess, announceError]
  );

  const updateProgress = useCallback(
    async (enrollmentId: string, progress: number, notifyBeforeDays?: number) => {
      if (!user) return;
      const { data: enrRow } = await supabase
        .from("training_enrollments")
        .select("*, trainings(title)")
        .eq("id", enrollmentId)
        .maybeSingle();
      if (!enrRow) return;
      const isComplete = progress >= 100;
      const update: Partial<Enrollment> = {
        progress,
        status: isComplete ? "completed" : progress > 0 ? "in_progress" : "not_started",
        notify_before_days: notifyBeforeDays ?? enrRow.notify_before_days,
      };
      if (isComplete) {
        update.completed_at = new Date().toISOString();
        const title = (enrRow as { trainings?: { title?: string } }).trainings?.title ?? "curso";
        update.certificate_url = `cert://${enrollmentId}/${encodeURIComponent(title)}`;
      }
      const { error } = await supabase
        .from("training_enrollments")
        .update(update as never)
        .eq("id", enrollmentId);
      if (error) {
        toast.error("Erro ao atualizar: " + error.message);
        return;
      }
      if (isComplete) {
        const title = (enrRow as { trainings?: { title?: string } }).trainings?.title ?? "o curso";
        await createNotification({
          userId: user.id,
          type: "training",
          title: "Curso concluído! 🎉",
          message: `Parabéns por completar "${title}". Seu certificado está disponível.`,
          link: "/treinamentos",
        });
      }
      toast.success(isComplete ? "Curso concluído! 🎉" : "Progresso atualizado");
      if (isComplete) announceSuccess("Treinamento concluído com sucesso");
    },
    [user, announceSuccess]
  );

  const unenroll = useCallback(async (enrollmentId: string) => {
    const { error } = await supabase.from("training_enrollments").delete().eq("id", enrollmentId);
    if (error) {
      toast.error("Erro: " + error.message);
      return;
    }
    toast.success("Matrícula cancelada");
  }, []);

  const bulkEnroll = useCallback(
    async (trainingId: string, userIds: string[]) => {
      if (userIds.length === 0) return;
      const payload = userIds.map((uid) => ({
        training_id: trainingId,
        user_id: uid,
        status: "in_progress" as EnrollmentStatus,
        progress: 0,
      }));
      const { error } = await supabase.from("training_enrollments").insert(payload);
      if (error) {
        toast.error("Erro ao matricular em massa: " + error.message);
        return;
      }
      toast.success(`${userIds.length} matrículas realizadas!`);
    },
    []
  );

  const upsertTraining = useCallback(
    async (
      input: {
        title: string;
        description?: string;
        type: TrainingType;
        duration_minutes?: number;
        cover_url?: string;
        due_date?: string | null;
        notify_before_days?: number;
        created_by?: string;
      },
      id?: string
    ) => {
      if (id) {
        // If updating, we keep the original creator if it exists, otherwise set current user
        const { data: current } = await supabase.from("trainings").select("created_by").eq("id", id).single();
        const updatePayload: Database["public"]["Tables"]["trainings"]["Update"] = { ...input };
        if (current && !current.created_by) {
          updatePayload.created_by = user?.id;
        }

        const { error } = await supabase.from("trainings").update(updatePayload).eq("id", id);
        if (error) {
          toast.error("Erro: " + error.message);
          return false;
        }
        toast.success("Curso atualizado");
        return true;
      }
      const { error } = await supabase.from("trainings").insert({ ...input, created_by: user?.id });
      if (error) {
        toast.error("Erro ao criar: " + error.message);
        return false;
      }
      toast.success("Curso criado!");
      return true;
    },
    []
  );

  const deleteTraining = useCallback(async (id: string) => {
    const { error } = await supabase.from("trainings").delete().eq("id", id);
    if (error) {
      toast.error("Erro: " + error.message);
      return false;
    }
    toast.success("Curso excluído");
    return true;
  }, []);

  const submitReview = useCallback(
    async (trainingId: string, rating: number, comment?: string) => {
      if (!user) return false;
      const { error } = await supabase
        .from("training_reviews")
        .upsert(
          { training_id: trainingId, user_id: user.id, rating, comment: comment ?? null },
          { onConflict: "user_id,training_id" }
        );
      if (error) {
        toast.error("Erro ao avaliar: " + error.message);
        return false;
      }
      toast.success("Avaliação registrada!");
      return true;
    },
    [user]
  );

  return { enroll, bulkEnroll, updateProgress, unenroll, upsertTraining, deleteTraining, submitReview };
}
