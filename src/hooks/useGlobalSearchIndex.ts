import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface SearchProfile {
  id: string;
  full_name: string;
  job_title: string | null;
  department: string | null;
  avatar_url: string | null;
}
export interface SearchObjective {
  id: string;
  title: string;
  period: string;
  scope: string;
  status: string;
}
export interface SearchFeedback {
  id: string;
  message: string;
  type: string;
  created_at: string;
  from_name: string | null;
  to_name: string | null;
}
export interface SearchTraining {
  id: string;
  title: string;
  type: string;
  duration_minutes: number | null;
}

export interface SearchIndex {
  profiles: SearchProfile[];
  objectives: SearchObjective[];
  feedbacks: SearchFeedback[];
  trainings: SearchTraining[];
}

const TTL_MS = 60_000;
let cache: { userId: string; data: SearchIndex; ts: number } | null = null;
let inflight: Promise<SearchIndex> | null = null;

async function fetchIndex(userId: string): Promise<SearchIndex> {
  if (cache && cache.userId === userId && Date.now() - cache.ts < TTL_MS) {
    return cache.data;
  }
  if (inflight) return inflight;

  inflight = (async () => {
    const [profilesRes, objectivesRes, feedbacksRes, trainingsRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, job_title, department, avatar_url")
        .order("full_name")
        .limit(200),
      supabase
        .from("objectives")
        .select("id, title, period, scope, status")
        .order("updated_at", { ascending: false })
        .limit(200),
      supabase
        .from("feedbacks")
        .select(
          `id, message, type, created_at,
           from:profiles!feedbacks_from_id_fkey(full_name),
           to:profiles!feedbacks_to_id_fkey(full_name)`
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("trainings")
        .select("id, title, type, duration_minutes")
        .order("title")
        .limit(200),
    ]);

    // Nenhuma das quatro consultas checava `error`: um RLS ou uma coluna
    // inexistente devolvia lista vazia e a busca ficava muda.
    const failures = [
      profilesRes.error && `colaboradores: ${profilesRes.error.message}`,
      objectivesRes.error && `objetivos: ${objectivesRes.error.message}`,
      feedbacksRes.error && `feedbacks: ${feedbacksRes.error.message}`,
      trainingsRes.error && `treinamentos: ${trainingsRes.error.message}`,
    ].filter(Boolean);
    if (failures.length > 0) throw new Error(failures.join("; "));

    const data: SearchIndex = {
      profiles: (profilesRes.data ?? []) as SearchProfile[],
      objectives: (objectivesRes.data ?? []) as SearchObjective[],
      feedbacks: ((feedbacksRes.data ?? []) as Array<{
        id: string;
        message: string;
        type: string;
        created_at: string;
        from: { full_name: string } | null;
        to: { full_name: string } | null;
      }>).map((f) => ({
        id: f.id,
        message: f.message.length > 80 ? f.message.slice(0, 80) + "…" : f.message,
        type: f.type,
        created_at: f.created_at,
        from_name: f.from?.full_name ?? null,
        to_name: f.to?.full_name ?? null,
      })),
      trainings: (trainingsRes.data ?? []) as SearchTraining[],
    };

    cache = { userId, data, ts: Date.now() };
    return data;
  })();

  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

export function useGlobalSearchIndex(enabled: boolean) {
  const { user } = useAuth();
  const [data, setData] = useState<SearchIndex | null>(
    cache && user && cache.userId === user.id ? cache.data : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !user) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchIndex(user.id)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Falha ao carregar a busca");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled, user]);

  const refresh = useCallback(async () => {
    if (!user) return;
    cache = null;
    setLoading(true);
    try {
      const d = await fetchIndex(user.id);
      setData(d);
    } finally {
      setLoading(false);
    }
  }, [user]);

  return { data, loading, error, refresh };
}
