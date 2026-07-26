import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createNotification } from "@/hooks/useNotifications";
import { logger } from "@/lib/logger";
import { toast } from "sonner";

export type RecognitionVisibility = "public" | "private";

export interface CompanyValue {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  is_active: boolean;
}

export type CompanyValueInput = Omit<CompanyValue, "id">;

export interface RecognitionReaction {
  id: string;
  recognition_id: string;
  user_id: string;
  emoji: string;
}

export interface Recognition {
  id: string;
  sender_id: string;
  receiver_id: string;
  value_id: string | null;
  message: string;
  points: number;
  visibility: RecognitionVisibility;
  created_at: string;
  senderName: string;
  receiverName: string;
  valueName: string | null;
  valueIcon: string | null;
  reactions: RecognitionReaction[];
}

export interface RecognitionInput {
  receiver_id: string;
  value_id: string | null;
  message: string;
  points: number;
  visibility: RecognitionVisibility;
}

export interface PersonOption {
  id: string;
  full_name: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  received: number;
  points: number;
}

export interface RecognitionFilters {
  /** "all" = mural completo | "received" | "sent" */
  scope: "all" | "received" | "sent";
  valueId: string | null;
}

export const recognitionKeys = {
  all: ["recognition"] as const,
  values: () => [...recognitionKeys.all, "values"] as const,
  feed: (scope: string, valueId: string | null) =>
    [...recognitionKeys.all, "feed", scope, valueId ?? "any"] as const,
  people: () => [...recognitionKeys.all, "people"] as const,
  metrics: () => [...recognitionKeys.all, "metrics"] as const,
};

export interface RecognitionStats {
  total: number;
  received: number;
  sent: number;
  points: number;
}

export interface RecognitionMetrics {
  leaderboard: LeaderboardEntry[];
  stats: RecognitionStats;
}

const EMPTY_METRICS: RecognitionMetrics = {
  leaderboard: [],
  stats: { total: 0, received: 0, sent: 0, points: 0 },
};

/**
 * Métricas agregadas no servidor (RPC SECURITY DEFINER): o ranking e os
 * totais consideram TODOS os reconhecimentos da organização, e não apenas
 * as linhas que a RLS expõe no mural do usuário atual.
 */
async function fetchMetrics(): Promise<RecognitionMetrics> {
  const { data, error } = await supabase.rpc("get_recognition_metrics", {
    _limit: 10,

  });
  if (error) {
    logger.error("[Recognition] Erro ao carregar métricas", error);
    return EMPTY_METRICS;
  }
  const payload = (data ?? {}) as Partial<RecognitionMetrics>;
  return {
    leaderboard: Array.isArray(payload.leaderboard) ? payload.leaderboard : [],
    stats: payload.stats ?? EMPTY_METRICS.stats,
  };
}


const FEED_LIMIT = 100;

/** Busca nomes de perfis em lote, tolerante a falha parcial. */
async function fetchNames(ids: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return names;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", unique);
  if (error) {
    logger.error("[Recognition] Erro ao carregar nomes", error);
    return names;
  }
  (data ?? []).forEach((p) => names.set(p.id, p.full_name));
  return names;
}

async function fetchValues(): Promise<CompanyValue[]> {
  const { data, error } = await supabase
    .from("company_values")
    .select("id, name, description, icon, color, is_active")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function fetchFeed(
  filters: RecognitionFilters,
  userId: string,
): Promise<Recognition[]> {
  let query = supabase
    .from("recognitions")
    .select(
      "id, sender_id, receiver_id, value_id, message, points, visibility, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(FEED_LIMIT);

  if (filters.scope === "received") query = query.eq("receiver_id", userId);
  if (filters.scope === "sent") query = query.eq("sender_id", userId);
  if (filters.valueId) query = query.eq("value_id", filters.valueId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = data ?? [];
  if (rows.length === 0) return [];

  // Consultas auxiliares em lote: evita joins aninhados e mantém tipagem estrita.
  const [names, values, reactions] = await Promise.all([
    fetchNames(rows.flatMap((r) => [r.sender_id, r.receiver_id])),
    fetchValues().catch(() => [] as CompanyValue[]),
    supabase
      .from("recognition_reactions")
      .select("id, recognition_id, user_id, emoji")
      .in(
        "recognition_id",
        rows.map((r) => r.id),
      ),
  ]);

  const valueMap = new Map(values.map((v) => [v.id, v]));
  const reactionMap = new Map<string, RecognitionReaction[]>();
  (reactions.data ?? []).forEach((x) => {
    const list = reactionMap.get(x.recognition_id) ?? [];
    list.push(x);
    reactionMap.set(x.recognition_id, list);
  });

  return rows.map((r) => {
    const value = r.value_id ? valueMap.get(r.value_id) : undefined;
    return {
      id: r.id,
      sender_id: r.sender_id,
      receiver_id: r.receiver_id,
      value_id: r.value_id,
      message: r.message,
      points: r.points,
      visibility: r.visibility as RecognitionVisibility,
      created_at: r.created_at,
      senderName: names.get(r.sender_id) ?? "—",
      receiverName: names.get(r.receiver_id) ?? "—",
      valueName: value?.name ?? null,
      valueIcon: value?.icon ?? null,
      reactions: reactionMap.get(r.id) ?? [],
    };
  });
}


async function fetchPeople(): Promise<PersonOption[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .order("full_name", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

/**
 * Reconhecimento: mural de elogios, valores da empresa e reações.
 * Todas as mutações respeitam RLS (remetente sempre = usuário autenticado).
 */
export function useRecognition(filters: RecognitionFilters) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const userId = user?.id ?? "";

  const valuesQuery = useQuery({
    queryKey: recognitionKeys.values(),
    queryFn: fetchValues,
    enabled: !!user,
    staleTime: 300_000,
  });

  const feedQuery = useQuery({
    queryKey: recognitionKeys.feed(filters.scope, filters.valueId),
    queryFn: () => fetchFeed(filters, userId),
    enabled: !!user,
    staleTime: 15_000,
  });

  const peopleQuery = useQuery({
    queryKey: recognitionKeys.people(),
    queryFn: fetchPeople,
    enabled: !!user,
    staleTime: 300_000,
  });

  const metricsQuery = useQuery({
    queryKey: recognitionKeys.metrics(),
    queryFn: fetchMetrics,
    enabled: !!user,
    staleTime: 30_000,
  });


  const invalidate = useCallback(() => {
    qc.invalidateQueries({ queryKey: recognitionKeys.all });
  }, [qc]);

  const fail = useCallback((label: string, error: { message: string }) => {
    logger.error(`[Recognition] ${label}`, error);
    toast.error(`${label}: ${error.message}`);
    return false;
  }, []);

  const sendRecognition = useCallback(
    async (input: RecognitionInput) => {
      if (!user) return false;
      const message = input.message.trim();
      if (message.length < 3) {
        toast.error("Escreva uma mensagem com pelo menos 3 caracteres.");
        return false;
      }
      if (input.receiver_id === user.id) {
        toast.error("Não é possível reconhecer a si mesmo.");
        return false;
      }
      const { error } = await supabase.from("recognitions").insert({
        sender_id: user.id,
        receiver_id: input.receiver_id,
        value_id: input.value_id,
        message,
        points: input.points,
        visibility: input.visibility,
      });
      if (error) return fail("Erro ao enviar reconhecimento", error);

      // Notificação é best-effort: falha aqui não invalida o reconhecimento.
      void createNotification({
        userId: input.receiver_id,
        type: "feedback",
        title: "Você recebeu um reconhecimento 🎉",
        message: message.slice(0, 180),
        link: "/reconhecimento",
        silent: true,
      });

      toast.success("Reconhecimento enviado!");
      invalidate();
      return true;
    },
    [user, invalidate, fail],
  );

  const deleteRecognition = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("recognitions").delete().eq("id", id);
      if (error) return fail("Erro ao excluir reconhecimento", error);
      toast.success("Reconhecimento excluído.");
      invalidate();
      return true;
    },
    [invalidate, fail],
  );

  const toggleReaction = useCallback(
    async (recognitionId: string, emoji: string) => {
      if (!user) return false;
      const item = (feedQuery.data ?? []).find((r) => r.id === recognitionId);
      const existing = item?.reactions.find(
        (x) => x.user_id === user.id && x.emoji === emoji,
      );
      const { error } = existing
        ? await supabase.from("recognition_reactions").delete().eq("id", existing.id)
        : await supabase
            .from("recognition_reactions")
            .insert({ recognition_id: recognitionId, user_id: user.id, emoji });
      if (error) return fail("Erro ao reagir", error);
      invalidate();
      return true;
    },
    [user, feedQuery.data, invalidate, fail],
  );

  const upsertValue = useCallback(
    async (input: CompanyValueInput, id?: string) => {
      if (!user) return false;
      const payload = { ...input, created_by: user.id };
      const { error } = id
        ? await supabase.from("company_values").update(payload).eq("id", id)
        : await supabase.from("company_values").insert(payload);
      if (error) return fail("Erro ao salvar valor", error);
      toast.success(id ? "Valor atualizado!" : "Valor criado!");
      invalidate();
      return true;
    },
    [user, invalidate, fail],
  );

  const deleteValue = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("company_values").delete().eq("id", id);
      if (error) return fail("Erro ao excluir valor", error);
      toast.success("Valor excluído.");
      invalidate();
      return true;
    },
    [invalidate, fail],
  );

  const feed = useMemo(() => feedQuery.data ?? [], [feedQuery.data]);

  /** Ranking e totais agregados no servidor (independentes do filtro do mural). */
  const metrics = metricsQuery.data ?? EMPTY_METRICS;
  const leaderboard = metrics.leaderboard;
  const stats = metrics.stats;


  return {
    values: valuesQuery.data ?? [],
    valuesLoading: valuesQuery.isLoading,
    feed,
    feedLoading: feedQuery.isLoading,
    people: peopleQuery.data ?? [],
    leaderboard,
    stats,
    sendRecognition,
    deleteRecognition,
    toggleReaction,
    upsertValue,
    deleteValue,
  };
}
