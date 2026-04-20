import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface SecurityAuditEntry {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  target_table: string | null;
  target_id: string | null;
  target_user_id: string | null;
  old_data: unknown;
  new_data: unknown;
  created_at: string;
}

export function useSecurityAuditLog(options?: { limit?: number }) {
  const limit = options?.limit ?? 100;
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const [entries, setEntries] = useState<SecurityAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAdmin) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("security_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      console.warn("useSecurityAuditLog error:", error.message);
      setError(error.message);
    } else {
      setError(null);
      setEntries((data ?? []) as SecurityAuditEntry[]);
    }
    setLoading(false);
  }, [isAdmin, limit]);

  useEffect(() => {
    load();
  }, [load]);

  return { entries, loading, error, isAdmin, reload: load };
}
