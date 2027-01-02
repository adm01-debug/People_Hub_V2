import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface CareerProgress {
  currentLevel: string;
  nextLevel: string;
  progress: number;
  daysInLevel: number;
  requirementsCompleted: number;
  requirementsTotal: number;
  trackName: string;
  hasData: boolean;
  loading: boolean;
  error: string | null;
}

const EMPTY_PROGRESS: CareerProgress = {
  currentLevel: "",
  nextLevel: "",
  progress: 0,
  daysInLevel: 0,
  requirementsCompleted: 0,
  requirementsTotal: 0,
  trackName: "",
  hasData: false,
  loading: true,
  error: null,
};

type StepRow = {
  level_name: string | null;
  order_index: number | null;
  path_id?: string | null;
  path: { name: string | null } | null;
};

type NextStepRow = { level_name: string | null; order_index: number | null; requirements: unknown };

/** Mesma regra de "PlanoCarreira": requisito marcado como `done` conta como concluído. */
function countRequirements(requirements: unknown, statusMap: Record<string, string>) {
  const list = Array.isArray(requirements) ? requirements : [];
  const total = list.length;
  const done = list.filter((r) => statusMap[String(r)] === "done").length;
  return { total, done };
}

export function useCareerProgress() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<CareerProgress>(EMPTY_PROGRESS);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (authLoading) return;
    if (!userId) {
      setData((prev) => ({ ...prev, loading: false, error: null }));
      return;
    }

    let cancelled = false;
    const currentUserId = userId;

    async function loadProgress() {
      try {
        const { data: progressRaw, error: progressError } = await supabase
          .from("user_career_progress")
          .select(`
            id,
            started_at,
            created_at,
            step_id,
            requirements_status
          `)
          .eq("user_id", currentUserId)
          .maybeSingle();

        if (progressError) throw progressError;
        if (!progressRaw) {
          if (!cancelled) setData({ ...EMPTY_PROGRESS, loading: false });
          return;
        }

        const startedAt = progressRaw.started_at || progressRaw.created_at;
        const startDate = startedAt ? new Date(startedAt) : null; // allow-raw-date-parsing
        const diffDays = startDate
          ? Math.max(0, Math.floor((Date.now() - startDate.getTime()) / 86_400_000))
          : 0;

        const { data: stepRaw, error: stepError } = await supabase
          .from("career_steps")
          .select(`
            level_name,
            order_index,
            path_id,
            path:career_paths(name)
          `)
          .eq("id", progressRaw.step_id)
          .maybeSingle();
        if (stepError) throw stepError;
        const step = stepRaw as StepRow | null;

        if (step?.order_index == null) {
          if (!cancelled) setData({ ...EMPTY_PROGRESS, loading: false });
          return;
        }

        let nextQuery = supabase
          .from("career_steps")
          .select("level_name, order_index, requirements")
          .gt("order_index", step.order_index);
        if (step.path_id) nextQuery = nextQuery.eq("path_id", step.path_id);
        const { data: nextRaw, error: nextError } = await nextQuery
          .order("order_index", { ascending: true })
          .limit(1)
          .maybeSingle();
        if (nextError) throw nextError;
        const next = nextRaw as NextStepRow | null;

        const statusMap = (progressRaw.requirements_status as Record<string, string> | null) ?? {};
        const { total, done } = countRequirements(next?.requirements, statusMap);

        if (cancelled) return;
        setData({
          currentLevel: step.level_name ?? "",
          nextLevel: next?.level_name ?? "",
          progress: total > 0 ? Math.round((done / total) * 100) : 0,
          daysInLevel: diffDays,
          requirementsCompleted: done,
          requirementsTotal: total,
          trackName: step.path?.name ?? "",
          hasData: true,
          loading: false,
          error: null,
        });
      } catch (err) {
        console.error("Erro ao carregar progresso de carreira:", err);
        if (!cancelled) {
          setData({
            ...EMPTY_PROGRESS,
            loading: false,
            error: "Não foi possível carregar o progresso de carreira.",
          });
        }
      }
    }

    loadProgress();
    return () => {
      cancelled = true;
    };
  }, [authLoading, userId]);

  return data;
}
