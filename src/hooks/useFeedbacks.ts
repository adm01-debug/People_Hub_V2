import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";
import type { Database } from "@/integrations/supabase/types";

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

/**
 * List hook — owns state + single realtime subscription per (user, filter).
 * Use ONLY in page-level containers (one instance per filter on screen).
 */
export function useFeedbacksList(filter: FeedbackFilter = "all") {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState<FeedbackWithRelations[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let query = supabase
      .from("feedbacks")
      .select(
        `id, message, type, is_public, created_at, from_id, to_id,
         from:profiles!feedbacks_from_id_fkey(id, full_name, avatar_url, job_title),
         to:profiles!feedbacks_to_id_fkey(id, full_name, avatar_url, job_title),
         reactions:feedback_reactions(id, emoji, user_id)`
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (filter === "received") query = query.eq("to_id", user.id);
    else if (filter === "sent") query = query.eq("from_id", user.id);

    const { data, error } = await query;
    if (error) {
      toast.error("Erro ao carregar feedbacks");
      setLoading(false);
      return;
    }
    setFeedbacks((data ?? []) as unknown as FeedbackWithRelations[]);
    setLoading(false);
  }, [user, filter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    const channelName = `feedbacks-rt-${user.id}-${filter}-${Math.random().toString(36).slice(2, 8)}`;
    const ch = supabase
      .channel(channelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "feedbacks" }, () => load())
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "feedback_reactions" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, filter, load]);

  const toggleReaction = useCallback(
    async (feedback_id: string, emoji = "❤️") => {
      if (!user) return;
      const fb = feedbacks.find((f) => f.id === feedback_id);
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
    },
    [feedbacks, user]
  );

  return { feedbacks, loading, toggleReaction, reload: load };
}

/**
 * Mutations hook — stateless. Safe to call from any child component
 * (forms, dialogs, cards) without creating extra subscriptions or refetches.
 */
export function useFeedbackMutations() {
  const { user } = useAuth();

  const sendFeedback = useCallback(
    async (input: {
      to_id?: string;
      type?: FeedbackType;
      message?: string;
      is_public?: boolean;
    }) => {
      if (!user) return { error: "Não autenticado" };
      if (!input.to_id || !input.type || !input.message)
        return { error: "Dados incompletos" };
      const { error } = await supabase.from("feedbacks").insert({
        from_id: user.id,
        to_id: input.to_id,
        type: input.type,
        message: input.message,
        is_public: input.is_public ?? true,
      });
      if (error) {
        toast.error("Erro ao enviar feedback");
        return { error: error.message };
      }
      await createNotification({
        userId: input.to_id,
        type: "feedback",
        title: "Você recebeu um novo feedback",
        message: input.message.slice(0, 120),
        link: "/feedback",
      });
      toast.success("Feedback enviado!");
      return { error: null };
    },
    [user]
  );

  return { sendFeedback };
}

export function useProfilesList() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<FeedbackProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, job_title")
        .order("full_name");
      if (!active) return;
      setProfiles(((data ?? []) as FeedbackProfile[]).filter((p) => p.id !== user?.id));
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user]);

  return { profiles, loading };
}
