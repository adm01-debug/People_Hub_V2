import { useEffect, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { Database } from "@/integrations/supabase/types";
import { createRealtimeChannel } from "@/lib/realtime";

export type FeedbackType = Database["public"]["Enums"]["feedback_type"];

export interface FeedbackProfile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  job_title: string | null;
}

export interface FeedbackWithRelations {
  id: string;
  message: string;
  type: FeedbackType;
  is_public: boolean;
  created_at: string;
  from_id: string;
  to_id: string;
  from: FeedbackProfile | null;
  to: FeedbackProfile | null;
  reactions: { id: string; emoji: string; user_id: string }[];
}

export type FeedbackFilter = "all" | "received" | "sent";

/** Chaves de cache centralizadas (evita typos e facilita invalidations). */
export const feedbackKeys = {
  all: ["feedbacks"] as const,
  list: () => [...feedbackKeys.all, "list"] as const,
  profiles: () => ["feedback-profiles"] as const,
};

/**
 * Linha crua do Postgres para um feedback com relações. Os joins por FK
 * (`!feedbacks_from_id_fkey`) retornam um objeto ou array dependendo da
 * cardinalidade — normalizamos em `mapRow` abaixo para blindar o consumidor.
 */
type RawProfile = FeedbackProfile | FeedbackProfile[] | null;
interface RawFeedbackRow {
  id: string;
  message: string;
  type: FeedbackType;
  is_public: boolean;
  created_at: string;
  from_id: string;
  to_id: string;
  from: RawProfile;
  to: RawProfile;
  reactions: { id: string; emoji: string; user_id: string }[] | null;
}

function pickProfile(p: RawProfile): FeedbackProfile | null {
  if (!p) return null;
  return Array.isArray(p) ? (p[0] ?? null) : p;
}

function mapRow(row: RawFeedbackRow): FeedbackWithRelations {
  return {
    id: row.id,
    message: row.message,
    type: row.type,
    is_public: row.is_public,
    created_at: row.created_at,
    from_id: row.from_id,
    to_id: row.to_id,
    from: pickProfile(row.from),
    to: pickProfile(row.to),
    reactions: row.reactions ?? [],
  };
}

async function fetchFeedbacks(): Promise<FeedbackWithRelations[]> {
  const { data, error } = await supabase
    .from("feedbacks")
    .select(
      `id, message, type, is_public, created_at, from_id, to_id,
       from:profiles!feedbacks_from_id_fkey(id, full_name, avatar_url, job_title),
       to:profiles!feedbacks_to_id_fkey(id, full_name, avatar_url, job_title),
       reactions:feedback_reactions(id, emoji, user_id)`,
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data as RawFeedbackRow[] | null)?.map(mapRow) ?? [];
}

/**
 * Lista de feedbacks — TanStack Query cuida do dedupe/cache/loading. Um único
 * canal realtime por sessão (via `useRef`-like singleton) invalida a query.
 */
export function useFeedbacksList(filter: FeedbackFilter = "all") {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: feedbackKeys.list(),
    queryFn: fetchFeedbacks,
    enabled: !!user,
    staleTime: 30_000,
    meta: { errorToast: "Erro ao carregar feedbacks" },
  });

  useEffect(() => {
    if (!user) return;
    const invalidate = () => {
      qc.invalidateQueries({ queryKey: feedbackKeys.list() });
    };
    const ch = createRealtimeChannel(
      `feedbacks-rt-${user.id}`,
      [
        { table: "feedbacks", onChange: invalidate },
        { table: "feedback_reactions", onChange: invalidate },
      ],
      (status, err) => {
        if (err && (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED")) {
          // Log-only: initial fetch + manual reload garantem consistência.
          console.warn(`[feedbacks] realtime ${status}:`, err);
        }
      },
    );
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, qc]);

  const feedbacks = useMemo(() => {
    const data = query.data ?? [];
    if (!user) return [];
    if (filter === "received") return data.filter((f) => f.to_id === user.id);
    if (filter === "sent") return data.filter((f) => f.from_id === user.id);
    return data;
  }, [query.data, filter, user]);

  const toggleReaction = useCallback(
    async (feedback_id: string, emoji = "❤️") => {
      if (!user) return;
      const fb = (query.data ?? []).find((f) => f.id === feedback_id);
      const existing = fb?.reactions.find((r) => r.user_id === user.id && r.emoji === emoji);
      if (existing) {
        await supabase.from("feedback_reactions").delete().eq("id", existing.id);
      } else {
        await supabase.from("feedback_reactions").insert({
          feedback_id,
          user_id: user.id,
          emoji,
        });
      }
      // Realtime invalidará; fallback imediato para UX previsível.
      qc.invalidateQueries({ queryKey: feedbackKeys.list() });
    },
    [query.data, user, qc],
  );

  const reload = useCallback(() => {
    qc.invalidateQueries({ queryKey: feedbackKeys.list() });
  }, [qc]);

  return {
    feedbacks,
    loading: query.isPending,
    toggleReaction,
    reload,
  };
}

/** Mutations — stateless. */
export function useFeedbackMutations() {
  const { user } = useAuth();
  const announce = useAnnounce();
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (input: {
      to_id?: string;
      type?: FeedbackType;
      message?: string;
      is_public?: boolean;
    }) => {
      if (!user) throw new Error("Não autenticado");
      if (!input.to_id || !input.type || !input.message) throw new Error("Dados incompletos");
      const { error } = await supabase.from("feedbacks").insert({
        from_id: user.id,
        to_id: input.to_id,
        type: input.type,
        message: input.message,
        is_public: input.is_public ?? true,
      });
      if (error) throw error;
      if (input.to_id !== user.id) {
        await createNotification({
          userId: input.to_id,
          type: "feedback",
          title: "Você recebeu um novo feedback",
          message: input.message.slice(0, 120),
          link: "/feedback",
          silent: true,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: feedbackKeys.list() });
      toast.success("Feedback enviado!");
      // Delay: Sonner consome o slot polite; assertive vai para role="alert".
      setTimeout(() => announce("Feedback enviado com sucesso", "assertive"), 120);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Erro ao enviar feedback");
    },
  });

  const sendFeedback = useCallback(
    async (input: {
      to_id?: string;
      type?: FeedbackType;
      message?: string;
      is_public?: boolean;
    }): Promise<{ error: string | null }> => {
      try {
        await mutation.mutateAsync(input);
        return { error: null };
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Erro desconhecido" };
      }
    },
    [mutation],
  );

  return { sendFeedback, isPending: mutation.isPending };
}

/** Lista de perfis (para o seletor no formulário). */
export function useProfilesList() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: feedbackKeys.profiles(),
    queryFn: async (): Promise<FeedbackProfile[]> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, job_title")
        .order("full_name");
      if (error) throw error;
      return (data ?? []) as FeedbackProfile[];
    },
    staleTime: 5 * 60_000,
  });

  const profiles = useMemo(
    () => (query.data ?? []).filter((p) => p.id !== user?.id),
    [query.data, user?.id],
  );

  return { profiles, loading: query.isPending };
}

/** Métricas agregadas de feedbacks (server-side, imunes a filtros de RLS). */
export interface FeedbackMetrics {
  monthCount: number;
  sent: number;
  received: number;
  praisePct: number;
}

interface RawFeedbackMetrics {
  month_count?: number | string | null;
  sent_by_me?: number | string | null;
  received_by_me?: number | string | null;
  praise_pct?: number | string | null;
}

const EMPTY_METRICS: FeedbackMetrics = { monthCount: 0, sent: 0, received: 0, praisePct: 0 };

function toNum(v: unknown): number {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : 0;
  return Number.isFinite(n) ? n : 0;
}

/**
 * KPIs do módulo de Feedback calculados no banco via RPC `get_feedback_metrics`.
 * Motivo: o cálculo no cliente só enxergava as 200 linhas visíveis pela RLS,
 * subestimando os totais da organização.
 */
export function useFeedbackMetrics() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: [...feedbackKeys.all, "metrics"] as const,
    enabled: !!user,
    staleTime: 60_000,
    meta: { errorToast: "Erro ao carregar métricas de feedback" },
    queryFn: async (): Promise<FeedbackMetrics> => {
      const { data, error } = await supabase.rpc("get_feedback_metrics");
      if (error) throw error;
      const raw = (data ?? {}) as RawFeedbackMetrics;
      return {
        monthCount: toNum(raw.month_count),
        sent: toNum(raw.sent_by_me),
        received: toNum(raw.received_by_me),
        praisePct: toNum(raw.praise_pct),
      };
    },
  });

  return { metrics: query.data ?? EMPTY_METRICS, loading: query.isPending };
}
