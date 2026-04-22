import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const DEFAULT_PINNED_LIMIT = 10;
export const MIN_PINNED_LIMIT = 5;
export const MAX_PINNED_LIMIT = 50;

const CACHE_PREFIX = "hr:pinned-limit:";

function clamp(n: number) {
  if (!Number.isFinite(n)) return DEFAULT_PINNED_LIMIT;
  return Math.max(MIN_PINNED_LIMIT, Math.min(MAX_PINNED_LIMIT, Math.round(n)));
}

function readCache(userId: string | null): number | null {
  if (!userId || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + userId);
    if (!raw) return null;
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n)) return null;
    return clamp(n);
  } catch {
    return null;
  }
}

function writeCache(userId: string | null, value: number) {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_PREFIX + userId, String(value));
  } catch {
    // ignore quota / private mode
  }
}

export interface UsePinnedLimitResult {
  limit: number;
  setLimit: (next: number) => Promise<void>;
  loading: boolean;
  error: Error | null;
}

/**
 * Per-user configurable limit for pinned items in Cmd+K.
 * Reads from `user_preferences.pinned_limit` with localStorage cache for
 * instant first paint. Falls back to DEFAULT_PINNED_LIMIT when unauthenticated
 * or when no row exists yet (lazy-created on first setLimit).
 */
export function usePinnedLimit(): UsePinnedLimitResult {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [limit, setLimitState] = useState<number>(() => readCache(userId) ?? DEFAULT_PINNED_LIMIT);
  const [loading, setLoading] = useState<boolean>(!!userId);
  const [error, setError] = useState<Error | null>(null);

  // Sync state with cache when user changes (login/logout).
  useEffect(() => {
    setLimitState(readCache(userId) ?? DEFAULT_PINNED_LIMIT);
  }, [userId]);

  // Fetch authoritative value from server.
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    supabase
      .from("user_preferences")
      .select("pinned_limit")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) {
          setError(err as unknown as Error);
        } else if (data && typeof data.pinned_limit === "number") {
          const v = clamp(data.pinned_limit);
          setLimitState(v);
          writeCache(userId, v);
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const setLimit = useCallback(
    async (next: number) => {
      const clamped = clamp(next);
      if (clamped !== next) {
        throw new Error(
          `Limite deve estar entre ${MIN_PINNED_LIMIT} e ${MAX_PINNED_LIMIT}.`,
        );
      }
      if (!userId) {
        throw new Error("Você precisa estar autenticado para alterar o limite.");
      }
      const previous = limit;
      // Optimistic update + cache.
      setLimitState(clamped);
      writeCache(userId, clamped);
      const { error: err } = await supabase
        .from("user_preferences")
        .upsert(
          { user_id: userId, pinned_limit: clamped },
          { onConflict: "user_id" },
        );
      if (err) {
        // Rollback.
        setLimitState(previous);
        writeCache(userId, previous);
        setError(err as unknown as Error);
        throw err;
      }
      setError(null);
    },
    [userId, limit],
  );

  return { limit, setLimit, loading, error };
}
