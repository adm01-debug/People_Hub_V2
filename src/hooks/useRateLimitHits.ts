import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface RateLimitHitEntry {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: string;
  title: string;
  window_start: string;
  hit_count: number;
  created_at: string;
  actor_email: string | null;
  actor_name: string | null;
  recipient_name: string | null;
  recipient_email: string | null;
}

export function useRateLimitHits(options?: { limit?: number }) {
  const limit = options?.limit ?? 100;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<RateLimitHitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.rpc("get_rate_limit_hits", { _limit: limit });
    if (error) {
      console.warn("useRateLimitHits error:", error.message);
      setError(error.message);
    } else {
      setError(null);
      setEntries((data ?? []) as RateLimitHitEntry[]);
    }
    setLoading(false);
  }, [isAdmin, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return { entries, loading, error, isAdmin, reload: load };
}
