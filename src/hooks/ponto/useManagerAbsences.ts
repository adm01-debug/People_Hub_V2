import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { AbsenceStatus, AbsenceType } from "./useAbsences";

export interface ManagerAbsence {
  id: string;
  userId: string;
  requesterName: string | null;
  requesterEmail: string | null;
  type: AbsenceType;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: AbsenceStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export type ManagerAbsenceFilter = "pendente" | "aprovada" | "rejeitada" | "all";

/**
 * Lista ausências visíveis para gestores/admins (RLS já filtra o escopo).
 * Faz join manual com `profiles` para exibir nome/email do solicitante.
 */
export function useManagerAbsences(status: ManagerAbsenceFilter = "pendente") {
  const [items, setItems] = useState<ManagerAbsence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      let query = supabase
        .from("absences")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (status !== "all") query = query.eq("status", status);
      const { data, error: err } = await query;
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      const rows = data ?? [];
      const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
      const profileMap = new Map<string, { name: string | null; email: string | null }>();
      if (userIds.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);
        for (const p of profs ?? []) {
          profileMap.set(p.id, { name: p.full_name, email: p.email });
        }
      }
      if (cancelled) return;
      setItems(
        rows.map((r) => ({
          id: r.id,
          userId: r.user_id,
          requesterName: profileMap.get(r.user_id)?.name ?? null,
          requesterEmail: profileMap.get(r.user_id)?.email ?? null,
          type: r.type as AbsenceType,
          startDate: r.start_date,
          endDate: r.end_date,
          reason: r.reason,
          status: r.status as AbsenceStatus,
          reviewedBy: r.reviewed_by,
          reviewedAt: r.reviewed_at,
          notes: r.notes,
          createdAt: r.created_at,
        })),
      );
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [status, reloadKey]);

  return { items, loading, error, reload };
}
