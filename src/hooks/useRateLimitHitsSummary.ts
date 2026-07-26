import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { asArray, asObject } from "@/lib/rpc";

export type TopRecipient = {
  recipient_id: string | null;
  recipient_name: string | null;
  recipient_email: string | null;
  total_hits: number;
  distinct_types: number;
  hit_rows: number;
};

export type HourlyBucket = {
  hour: string;
  count: number;
};

type SummaryPayload = {
  top_recipient: TopRecipient | null;
  hourly_buckets: HourlyBucket[];
  window_hours: number;
};

export function useRateLimitHitsSummary() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [topRecipient, setTopRecipient] = useState<TopRecipient | null>(null);
  const [hourlyBuckets, setHourlyBuckets] = useState<HourlyBucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setTopRecipient(null);
      setHourlyBuckets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc("get_rate_limit_hits_summary");
    if (rpcError) {
      setError(rpcError.message);
      setTopRecipient(null);
      setHourlyBuckets([]);
    } else {
      const payload = asObject<SummaryPayload>(data);
      const top = payload.top_recipient;
      setTopRecipient(top && typeof top === "object" ? top : null);
      setHourlyBuckets(asArray<HourlyBucket>(payload.hourly_buckets));
      setHourlyBuckets(payload?.hourly_buckets ?? []);
    }
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  return { topRecipient, hourlyBuckets, loading, error, isAdmin, reload: load };
}
