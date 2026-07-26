import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { absenceKeys, type AbsenceStatus, type AbsenceType } from "./useAbsences";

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

/** Teto defensivo: a fila do gestor nunca precisa de mais que isso na tela. */
const MANAGER_ABSENCES_MAX_ROWS = 200;

type RawProfile = { full_name: string | null; email: string | null };

interface RawManagerAbsenceRow {
  id: string;
  user_id: string;
  type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  notes: string | null;
  created_at: string;
  requester: RawProfile | RawProfile[] | null;
}

function pickProfile(p: RawManagerAbsenceRow["requester"]): RawProfile | null {
  if (!p) return null;
  return Array.isArray(p) ? (p[0] ?? null) : p;
}

/**
 * Lista ausências visíveis para gestores/admins (a RLS já filtra o escopo).
 *
 * O nome/e-mail do solicitante vem por embed do PostgREST usando a FK
 * `absences_user_id_profiles_fkey` — antes eram duas viagens ao servidor
 * (ausências + perfis via `in()`), o clássico N+1 em duas etapas.
 */
export function useManagerAbsences(status: ManagerAbsenceFilter = "pendente") {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: absenceKeys.manager(status),
    staleTime: 30_000,
    queryFn: async (): Promise<ManagerAbsence[]> => {
      let q = supabase
        .from("absences")
        .select(
          `id, user_id, type, start_date, end_date, reason, status,
           reviewed_by, reviewed_at, notes, created_at,
           requester:profiles!absences_user_id_profiles_fkey(full_name, email)`,
        )
        .order("created_at", { ascending: false })
        .limit(MANAGER_ABSENCES_MAX_ROWS);
      if (status !== "all") q = q.eq("status", status);

      const { data, error } = await q;
      if (error) throw error;

      return ((data ?? []) as unknown as RawManagerAbsenceRow[]).map((r) => {
        const prof = pickProfile(r.requester);
        return {
          id: r.id,
          userId: r.user_id,
          requesterName: prof?.full_name ?? null,
          requesterEmail: prof?.email ?? null,
          type: r.type as AbsenceType,
          startDate: r.start_date,
          endDate: r.end_date,
          reason: r.reason,
          status: r.status as AbsenceStatus,
          reviewedBy: r.reviewed_by,
          reviewedAt: r.reviewed_at,
          notes: r.notes,
          createdAt: r.created_at,
        };
      });
    },
  });

  const reload = useMemo(
    () => () => {
      qc.invalidateQueries({ queryKey: absenceKeys.all });
    },
    [qc],
  );

  return {
    items: query.data ?? [],
    loading: query.isPending,
    error: query.error ? (query.error as Error).message : null,
    reload,
  };
}
