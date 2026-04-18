import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";
import type { Database } from "@/integrations/supabase/types";

export type Training = Database["public"]["Tables"]["trainings"]["Row"];
export type Enrollment = Database["public"]["Tables"]["training_enrollments"]["Row"];
export type TrainingType = Database["public"]["Enums"]["training_type"];
export type EnrollmentStatus = Database["public"]["Enums"]["enrollment_status"];

export interface TrainingWithEnrollment extends Training {
  enrollment?: Enrollment;
  enrolled_count?: number;
}

export function useTrainings() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [allEnrollments, setAllEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const [{ data: tr }, { data: myEnr }, { data: allEnr }] = await Promise.all([
      supabase.from("trainings").select("*").order("created_at", { ascending: false }),
      supabase.from("training_enrollments").select("*").eq("user_id", user.id),
      supabase.from("training_enrollments").select("*"),
    ]);
    setTrainings((tr ?? []) as Training[]);
    setEnrollments((myEnr ?? []) as Enrollment[]);
    setAllEnrollments((allEnr ?? []) as Enrollment[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    const channelName = `trainings-rt-${Math.random().toString(36).slice(2)}`;
    const channel = supabase
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "trainings" }, () => load())
      .on("postgres_changes", { event: "*", schema: "public", table: "training_enrollments" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, load]);

  const trainingsWithEnrollment = useMemo<TrainingWithEnrollment[]>(() => {
    return trainings.map((t) => ({
      ...t,
      enrollment: enrollments.find((e) => e.training_id === t.id),
      enrolled_count: allEnrollments.filter((e) => e.training_id === t.id).length,
    }));
  }, [trainings, enrollments, allEnrollments]);

  const stats = useMemo(() => {
    const totalCourses = trainings.length;
    const totalMinutes = trainings.reduce((s, t) => s + (t.duration_minutes ?? 0), 0);
    const uniqueLearners = new Set(allEnrollments.map((e) => e.user_id)).size;
    const certificates = allEnrollments.filter((e) => e.status === "completed").length;
    return {
      totalCourses,
      totalHours: Math.round(totalMinutes / 60),
      uniqueLearners,
      certificates,
    };
  }, [trainings, allEnrollments]);

  const enroll = async (trainingId: string) => {
    if (!user) return;
    const { error } = await supabase.from("training_enrollments").insert({
      training_id: trainingId,
      user_id: user.id,
      status: "in_progress",
      progress: 0,
    });
    if (error) {
      toast.error("Erro ao matricular: " + error.message);
      return;
    }
    toast.success("Matrícula realizada!");
  };

  const updateProgress = async (enrollmentId: string, progress: number) => {
    const enrollment = enrollments.find((e) => e.id === enrollmentId);
    if (!enrollment) return;
    const isComplete = progress >= 100;
    const training = trainings.find((t) => t.id === enrollment.training_id);
    const update: Partial<Enrollment> = {
      progress,
      status: isComplete ? "completed" : progress > 0 ? "in_progress" : "not_started",
    };
    if (isComplete) {
      update.completed_at = new Date().toISOString();
      update.certificate_url = `cert://${enrollmentId}/${encodeURIComponent(training?.title ?? "curso")}`;
    }
    const { error } = await supabase
      .from("training_enrollments")
      .update(update as never)
      .eq("id", enrollmentId);
    if (error) {
      toast.error("Erro ao atualizar: " + error.message);
      return;
    }
    if (isComplete && user) {
      await createNotification({
        userId: user.id,
        type: "training",
        title: "Curso concluído! 🎉",
        message: `Parabéns por completar "${training?.title ?? "o curso"}". Seu certificado está disponível.`,
        link: "/treinamentos",
      });
    }
    toast.success(isComplete ? "Curso concluído! 🎉" : "Progresso atualizado");
  };

  const unenroll = async (enrollmentId: string) => {
    const { error } = await supabase.from("training_enrollments").delete().eq("id", enrollmentId);
    if (error) {
      toast.error("Erro: " + error.message);
      return;
    }
    toast.success("Matrícula cancelada");
  };

  const createTraining = async (input: {
    title: string;
    description?: string;
    type: TrainingType;
    duration_minutes?: number;
    cover_url?: string;
  }) => {
    const { error } = await supabase.from("trainings").insert(input);
    if (error) {
      toast.error("Erro ao criar: " + error.message);
      return false;
    }
    toast.success("Curso criado!");
    return true;
  };

  const updateTraining = async (id: string, input: Partial<Training>) => {
    const { error } = await supabase.from("trainings").update(input).eq("id", id);
    if (error) {
      toast.error("Erro: " + error.message);
      return false;
    }
    toast.success("Curso atualizado");
    return true;
  };

  const deleteTraining = async (id: string) => {
    const { error } = await supabase.from("trainings").delete().eq("id", id);
    if (error) {
      toast.error("Erro: " + error.message);
      return false;
    }
    toast.success("Curso excluído");
    return true;
  };

  return {
    trainings: trainingsWithEnrollment,
    enrollments,
    loading,
    stats,
    isAdmin,
    enroll,
    updateProgress,
    unenroll,
    createTraining,
    updateTraining,
    deleteTraining,
  };
}
