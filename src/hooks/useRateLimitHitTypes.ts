import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/**
 * useRateLimitHitTypes — admin-only helper that loads the distinct list of
 * notification types present in `notification_rate_limit_hits`. Used to
 * populate the "Tipo" filter in the Rate Limit Hits tab so the options stay
 * in sync with real data without hardcoding.
 */
export function useRateLimitHitTypes() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [types, setTypes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!isAdmin) {
      setTypes([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    supabase.rpc("get_rate_limit_hit_types").then(({ data, error: rpcError }) => {
      if (cancelled) return;
      if (rpcError) {
        setError(rpcError.message);
        setTypes([]);
      } else {
        setTypes((data ?? []) as string[]);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  return { types, loading, error };
}
