import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

export type LearningPath = Database["public"]["Tables"]["learning_paths"]["Row"];
export type LearningPathItem = Database["public"]["Tables"]["learning_path_items"]["Row"];
export type LearningPathEnrollment =
  Database["public"]["Tables"]["learning_path_enrollments"]["Row"];
export type LearningBadge = Database["public"]["Tables"]["learning_badges"]["Row"];
export type LearningPointsEntry = Database["public"]["Tables"]["learning_points_log"]["Row"];

export interface PathWithProgress extends LearningPath {
  items: LearningPathItem[];
  enrollment?: LearningPathEnrollment;
}

export interface LeaderboardRow {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  department: string | null;
  points: number;
  badges: number;
  paths_completed: number;
}

/**
 * Estado das trilhas de aprendizagem (LMS) + gamificação do usuário atual.
 * Mantém tudo em um único hook para evitar múltiplos round-trips por aba.
 */
export function useLearningPaths() {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [items, setItems] = useState<LearningPathItem[]>([]);
  const [enrollments, setEnrollments] = useState<LearningPathEnrollment[]>([]);
  const [badges, setBadges] = useState<LearningBadge[]>([]);
  const [points, setPoints] = useState<LearningPointsEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [p, i, e, b, pl] = await Promise.all([
        supabase.from("learning_paths").select("*").order("created_at", { ascending: false }),
        supabase.from("learning_path_items").select("*").order("position", { ascending: true }),
        supabase.from("learning_path_enrollments").select("*").eq("user_id", userId),
        supabase.from("learning_badges").select("*").eq("user_id", userId),
        supabase
          .from("learning_points_log")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      setPaths((p.data ?? []) as LearningPath[]);
      setItems((i.data ?? []) as LearningPathItem[]);
      setEnrollments((e.data ?? []) as LearningPathEnrollment[]);
      setBadges((b.data ?? []) as LearningBadge[]);
      setPoints((pl.data ?? []) as LearningPointsEntry[]);
    } catch (err) {
      console.error("[useLearningPaths] fetch", err);
      toast.error("Não foi possível carregar as trilhas de aprendizagem");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const pathsWithProgress = useMemo<PathWithProgress[]>(
    () =>
      paths.map((p) => ({
        ...p,
        items: items.filter((i) => i.path_id === p.id),
        enrollment: enrollments.find((e) => e.path_id === p.id),
      })),
    [paths, items, enrollments],
  );

  const totalPoints = useMemo(
    () => points.reduce((acc, p) => acc + (p.points ?? 0), 0),
    [points],
  );

  const enrollInPath = useCallback(
    async (pathId: string) => {
      if (!userId) return;
      const { error } = await supabase
        .from("learning_path_enrollments")
        .insert({ path_id: pathId, user_id: userId });
      if (error) {
        toast.error(
          error.code === "23505" ? "Você já está inscrito nesta trilha" : error.message,
        );
        return;
      }
      toast.success("Inscrição na trilha realizada!");
      await fetchAll();
    },
    [userId, fetchAll],
  );

  const leavePath = useCallback(
    async (pathId: string) => {
      if (!userId) return;
      const { error } = await supabase
        .from("learning_path_enrollments")
        .delete()
        .eq("path_id", pathId)
        .eq("user_id", userId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Você saiu da trilha");
      await fetchAll();
    },
    [userId, fetchAll],
  );

  /** Cria ou atualiza uma trilha e sincroniza seus itens (admin). */
  const savePath = useCallback(
    async (
      input: {
        id?: string;
        title: string;
        description: string | null;
        category: string | null;
        points_reward: number;
        is_published: boolean;
      },
      trainingIds: string[],
    ) => {
      if (!userId) return false;
      const payload = {
        title: input.title,
        description: input.description,
        category: input.category,
        points_reward: input.points_reward,
        is_published: input.is_published,
        created_by: userId,
      };

      let pathId = input.id;
      if (pathId) {
        const { error } = await supabase
          .from("learning_paths")
          .update(payload)
          .eq("id", pathId);
        if (error) {
          toast.error(error.message);
          return false;
        }
      } else {
        const { data, error } = await supabase
          .from("learning_paths")
          .insert(payload)
          .select("id")
          .single();
        if (error || !data) {
          toast.error(error?.message ?? "Falha ao criar a trilha");
          return false;
        }
        pathId = data.id;
      }

      // Sincroniza itens: remove os que saíram, insere/atualiza a ordem dos demais.
      const { error: delError } = await supabase
        .from("learning_path_items")
        .delete()
        .eq("path_id", pathId)
        .not("training_id", "in", `(${trainingIds.length ? trainingIds.join(",") : "00000000-0000-0000-0000-000000000000"})`);
      if (delError) {
        toast.error(delError.message);
        return false;
      }

      if (trainingIds.length > 0) {
        const { error: upError } = await supabase.from("learning_path_items").upsert(
          trainingIds.map((tid, index) => ({
            path_id: pathId!,
            training_id: tid,
            position: index,
            is_required: true,
          })),
          { onConflict: "path_id,training_id" },
        );
        if (upError) {
          toast.error(upError.message);
          return false;
        }
      }

      toast.success(input.id ? "Trilha atualizada" : "Trilha criada");
      await fetchAll();
      return true;
    },
    [userId, fetchAll],
  );

  const deletePath = useCallback(
    async (pathId: string) => {
      const { error } = await supabase.from("learning_paths").delete().eq("id", pathId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Trilha excluída");
      await fetchAll();
    },
    [fetchAll],
  );

  return {
    loading,
    paths: pathsWithProgress,
    badges,
    points,
    totalPoints,
    enrollInPath,
    leavePath,
    savePath,
    deletePath,

    refresh: fetchAll,
  };
}

/** Ranking de aprendizagem baseado em pontos acumulados. */
export function useLearningLeaderboard(limit = 10) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      const { data, error: rpcError } = await supabase.rpc("get_learning_leaderboard", {
        _limit: limit,
      });
      if (!active) return;
      if (rpcError) {
        // Zerar a lista sem avisar fazia a tela dizer "ainda nao ha pontuacao"
        // quando o ranking simplesmente falhou.
        setError(rpcError.message);
        setRows([]);
      } else {
        setRows(
          (data ?? []).map((r) => ({
            user_id: r.out_user_id,
            full_name: r.out_full_name,
            avatar_url: r.out_avatar_url,
            department: r.out_department,
            points: Number(r.out_points ?? 0),
            badges: Number(r.out_badges ?? 0),
            paths_completed: Number(r.out_paths_completed ?? 0),
          })),
        );
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [limit]);

  return { rows, loading, error };
}
