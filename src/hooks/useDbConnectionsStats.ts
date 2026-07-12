import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";
import { typedRpc } from "@/lib/typedRpc";

export interface ConnectionAppEntry {
  application_name: string;
  cnt: number;
}

export interface ConnectionsStats {
  total: number;
  active: number;
  idle: number;
  idle_in_transaction: number;
  waiting: number;
  max_connections: number;
  by_application: ConnectionAppEntry[];
}

const num = (v: number | string | null | undefined): number =>
  v == null ? 0 : typeof v === "string" ? Number(v) : v;

export function useDbConnectionsStats(options?: { pollMs?: number }) {
  const pollMs = options?.pollMs ?? 0;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [stats, setStats] = useState<ConnectionsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setStats(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await typedRpc("get_db_connections_stats");
    if (error) {
      logger.warn("useDbConnectionsStats error:", error.message);
      setError(error.message);
      setStats(null);
    } else {
      setError(null);
      const r = (data ?? [])[0];
      setStats(
        r
          ? {
              total: num(r.out_total),
              active: num(r.out_active),
              idle: num(r.out_idle),
              idle_in_transaction: num(r.out_idle_in_transaction),
              waiting: num(r.out_waiting),
              max_connections: num(r.out_max_connections),
              by_application: (r.out_by_application as ConnectionAppEntry[] | null) ?? [],
            }
          : null,
      );
    }
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    load();
    if (pollMs > 0 && isAdmin) {
      const id = setInterval(load, pollMs);
      return () => clearInterval(id);
    }
  }, [load, pollMs, isAdmin]);

  return { stats, loading, error, isAdmin, reload: load };
}
