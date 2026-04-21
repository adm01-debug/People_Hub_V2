import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createNotification } from "@/hooks/useNotifications";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { Database } from "@/integrations/supabase/types";
import type { RealtimeChannel } from "@supabase/supabase-js";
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

/**
 * Module-level shared cache: ensures a SINGLE realtime channel + single fetch
 * across the whole app, regardless of how many components call useFeedbacksList.
 */
type Listener = (state: { data: FeedbackWithRelations[]; loading: boolean }) => void;

interface SharedCache {
  userId: string;
  data: FeedbackWithRelations[];
  loading: boolean;
  channel: RealtimeChannel | null;
  listeners: Set<Listener>;
  refCount: number;
  inflight: Promise<void> | null;
}

let cache: SharedCache | null = null;

function notify() {
  if (!cache) return;
  const snapshot = { data: cache.data, loading: cache.loading };
  cache.listeners.forEach((l) => l(snapshot));
}

async function fetchAll(userId: string) {
  if (!cache || cache.userId !== userId) return;
  if (cache.inflight) return cache.inflight;
  cache.loading = true;
  notify();
  const p = (async () => {
    const { data, error } = await supabase
      .from("feedbacks")
      .select(
        `id, message, type, is_public, created_at, from_id, to_id,
         from:profiles!feedbacks_from_id_fkey(id, full_name, avatar_url, job_title),
         to:profiles!feedbacks_to_id_fkey(id, full_name, avatar_url, job_title),
         reactions:feedback_reactions(id, emoji, user_id)`
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (!cache || cache.userId !== userId) return;
    if (error) {
      toast.error("Erro ao carregar feedbacks");
      cache.loading = false;
      notify();
      return;
    }
    cache.data = (data ?? []) as unknown as FeedbackWithRelations[];
    cache.loading = false;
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
    // user changed — tear down
    if (cache.channel) supabase.removeChannel(cache.channel);
    cache = null;
  }
  if (!cache) {
    cache = {
      userId,
      data: [],
      loading: true,
      channel: null,
      listeners: new Set(),
      refCount: 0,
      inflight: null,
    };
    const ch = createRealtimeChannel(
      `feedbacks-rt-${userId}`,
      [
        {
          table: "feedbacks",
          onChange: () => {
            fetchAll(userId).catch((e) => console.warn("[feedbacks] refetch failed", e));
          },
        },
        {
          table: "feedback_reactions",
          onChange: () => {
            fetchAll(userId).catch((e) => console.warn("[feedbacks] reactions refetch failed", e));
          },
        },
      ],
      (status, err) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          // Don't throw — just log. Data still loads via initial fetch and manual reload().
          if (err) console.warn(`[feedbacks] realtime ${status}:`, err);
        }
      },
    );
    cache.channel = ch;
    fetchAll(userId).catch((e) => console.warn("[feedbacks] initial fetch failed", e));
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
 * List hook — shares a single realtime channel + single fetch across all callers.
 * `filter` is applied client-side from the shared dataset.
 */
export function useFeedbacksList(filter: FeedbackFilter = "all") {
  const { user } = useAuth();
  const [state, setState] = useState<{ data: FeedbackWithRelations[]; loading: boolean }>({
    data: cache?.data ?? [],
    loading: cache?.loading ?? true,
  });
  const listenerRef = useRef<Listener | null>(null);

  useEffect(() => {
    if (!user) {
      setState({ data: [], loading: false });
      return;
    }
    const c = ensureCache(user.id);
    c.refCount += 1;
    const listener: Listener = (s) => setState({ data: s.data, loading: s.loading });
    listenerRef.current = listener;
    c.listeners.add(listener);
    // sync initial
    setState({ data: c.data, loading: c.loading });
    return () => {
      if (cache && listenerRef.current) {
        cache.listeners.delete(listenerRef.current);
        cache.refCount = Math.max(0, cache.refCount - 1);
        // defer teardown to next tick to avoid thrashing during route changes
        setTimeout(releaseCache, 0);
      }
    };
  }, [user]);

  const feedbacks = useMemo(() => {
    if (!user) return [];
    if (filter === "received") return state.data.filter((f) => f.to_id === user.id);
    if (filter === "sent") return state.data.filter((f) => f.from_id === user.id);
    return state.data;
  }, [state.data, filter, user]);

  const toggleReaction = useCallback(
    async (feedback_id: string, emoji = "❤️") => {
      if (!user) return;
      const fb = (cache?.data ?? state.data).find((f) => f.id === feedback_id);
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
    [state.data, user]
  );

  const reload = useCallback(() => {
    if (user) fetchAll(user.id);
  }, [user]);

  return { feedbacks, loading: state.loading, toggleReaction, reload };
}

/**
 * Mutations hook — stateless. Safe to call from any child component.
 */
export function useFeedbackMutations() {
  const { user } = useAuth();
  const announce = useAnnounce();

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
      toast.success("Feedback enviado!");
      // Delay so Sonner's own polite region consumes its slot first; assertive
      // priority routes to role="alert" and won't compete with the toast.
      setTimeout(() => announce("Feedback enviado com sucesso", "assertive"), 120);
      return { error: null };
    },
    [user, announce]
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
