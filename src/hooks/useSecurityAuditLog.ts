import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface SecurityAuditEntry {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_name: string | null;
  action: string;
  target_table: string | null;
  target_id: string | null;
  target_user_id: string | null;
  target_user_name: string | null;
  target_user_email: string | null;
  old_data: unknown;
  new_data: unknown;
  created_at: string;
}

interface SecurityAuditRow extends SecurityAuditEntry {
  total_count: number | string | null;
}

export function useSecurityAuditLog(options?: { pageSize?: number }) {
  const pageSize = options?.pageSize ?? 25;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<SecurityAuditEntry[]>([]);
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
      const { data, error } = await supabase.rpc("get_security_audit_log", {
        _limit: pageSize,
        _offset: offset,
      });
      if (error) {
        console.warn("useSecurityAuditLog error:", error.message);
        setError(error.message);
        setLoading(false);
        return;
      }
      setError(null);
      const rows = (data ?? []) as SecurityAuditRow[];
      const total = rows.length > 0 ? Number(rows[0].total_count ?? 0) : 0;
      setTotalCount(total);

      const newTotalPages = Math.max(1, Math.ceil(total / pageSize));
      if (targetPage > newTotalPages) {
        setPage(newTotalPages);
        setLoading(false);
        return;
      }

      const stripped: SecurityAuditEntry[] = rows.map(({ total_count: _t, ...rest }) => rest);
      setEntries(stripped);
      setLoading(false);
    },
    [isAdmin, pageSize],
  );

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
