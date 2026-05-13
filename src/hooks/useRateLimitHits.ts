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

interface RateLimitHitRow extends RateLimitHitEntry {
  total_count: number | string | null;
}

export type RateLimitHitsPeriod = "all" | "1h" | "today" | "7d" | "30d";
export type RateLimitHitsSortBy = "created_at" | "hit_count";
export type RateLimitHitsSortDir = "asc" | "desc";

interface UseRateLimitHitsOptions {
  pageSize?: number;
  search?: string;
  period?: RateLimitHitsPeriod;
  type?: string;
  /** When set (valid ISO string), overrides the period-derived `_since` value. */
  sinceOverride?: string | null;
  sortBy?: RateLimitHitsSortBy;
  sortDir?: RateLimitHitsSortDir;
}

function periodToSince(period: RateLimitHitsPeriod): string | undefined {
  if (period === "all") return undefined;
  if (period === "1h") return new Date(Date.now() - 3_600_000).toISOString();
  if (period === "today") {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }
  const days = period === "7d" ? 7 : 30;
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

export function useRateLimitHits(options?: UseRateLimitHitsOptions) {
  const pageSize = options?.pageSize ?? 25;
  const search = options?.search ?? "";
  const period: RateLimitHitsPeriod = options?.period ?? "all";
  const type = options?.type ?? "all";
  const sinceOverride = options?.sinceOverride ?? null;
  const sortBy: RateLimitHitsSortBy = options?.sortBy ?? "created_at";
  const sortDir: RateLimitHitsSortDir = options?.sortDir ?? "desc";
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<RateLimitHitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const load = useCallback(
    async (targetPage: number) => {
      if (!isAdmin) {
        setEntries([]);
        setTotalCount(0);
        setLoading(false);
        return;
      }
      setLoading(true);
      const offset = (targetPage - 1) * pageSize;
      const { data, error } = await supabase.rpc("get_rate_limit_hits", {
        _limit: pageSize,
        _offset: offset,
        _search: search.trim() || undefined,
        _since: sinceOverride && sinceOverride.trim() ? sinceOverride : periodToSince(period),
        _type: type && type !== "all" ? type : undefined,
        _order_by: sortBy,
        _order_dir: sortDir,
      });
      if (error) {
        console.warn("useRateLimitHits error:", error.message);
        setError(error.message);
        setLoading(false);
        return;
      }
      setError(null);
      const rows = (data ?? []) as RateLimitHitRow[];
      const total = rows.length > 0 ? Number(rows[0].total_count ?? 0) : 0;
      setTotalCount(total);

      // If page is now beyond the total (e.g. data shrank), snap back.
      const newTotalPages = Math.max(1, Math.ceil(total / pageSize));
      if (targetPage > newTotalPages) {
        setPage(newTotalPages);
        setLoading(false);
        return;
      }

      const stripped: RateLimitHitEntry[] = rows.map(({ total_count: _t, ...rest }) => rest);
      setEntries(stripped);
      setLoading(false);
    },
    [isAdmin, pageSize, search, period, type, sinceOverride, sortBy, sortDir],
  );

  // Reset to page 1 whenever filters change.
  useEffect(() => {
    setPage(1);
  }, [search, period, type, sinceOverride, sortBy, sortDir]);

  useEffect(() => {
    load(page);
  }, [load, page]);

  const goToPage = useCallback(
    (n: number) => {
      const clamped = Math.min(Math.max(1, n), Math.max(1, totalPages));
      setPage(clamped);
    },
    [totalPages],
  );

  const reload = useCallback(() => load(page), [load, page]);

  return {
    entries,
    loading,
    error,
    isAdmin,
    reload,
    page,
    pageSize,
    totalCount,
    totalPages,
    setPage: goToPage,
  };
}
