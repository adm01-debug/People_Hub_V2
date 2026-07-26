import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";
import { toast } from "sonner";

export type CalibrationStatus = "draft" | "in_progress" | "closed";
export type CalibrationItemStatus = "pending" | "discussed" | "approved";

export interface CalibrationSession {
  id: string;
  cycle_id: string;
  name: string;
  description: string | null;
  scheduled_at: string | null;
  status: CalibrationStatus;
  facilitator_id: string;
  department: string | null;
  notes: string | null;
  closed_at: string | null;
}

export type CalibrationSessionInput = Omit<CalibrationSession, "id" | "closed_at">;

export interface CalibrationItem {
  id: string;
  session_id: string;
  evaluee_id: string;
  evalueeName: string;
  originalScore: number | null;
  calibratedScore: number | null;
  rationale: string | null;
  status: CalibrationItemStatus;
}

export const calibrationKeys = {
  all: ["calibration"] as const,
  sessions: (cycleId: string) => [...calibrationKeys.all, "sessions", cycleId] as const,
  items: (sessionId: string) => [...calibrationKeys.all, "items", sessionId] as const,
};

const num = (v: number | string | null | undefined): number | null =>
  v === null || v === undefined ? null : Number(v);

async function fetchSessions(cycleId: string): Promise<CalibrationSession[]> {
  const { data, error } = await supabase
    .from("calibration_sessions")
    .select(
      "id, cycle_id, name, description, scheduled_at, status, facilitator_id, department, notes, closed_at",
    )
    .eq("cycle_id", cycleId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as CalibrationSession[];
}

async function fetchItems(sessionId: string): Promise<CalibrationItem[]> {
  const { data, error } = await supabase
    .from("calibration_items")
    .select(
      "id, session_id, evaluee_id, original_score, calibrated_score, rationale, status",
    )
    .eq("session_id", sessionId);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const ids = [...new Set(rows.map((r) => r.evaluee_id))];
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", ids);
    (profs ?? []).forEach((p) => names.set(p.id, p.full_name));
  }
  return rows
    .map((r) => ({
      id: r.id,
      session_id: r.session_id,
      evaluee_id: r.evaluee_id,
      evalueeName: names.get(r.evaluee_id) ?? "—",
      originalScore: num(r.original_score),
      calibratedScore: num(r.calibrated_score),
      rationale: r.rationale,
      status: r.status as CalibrationItemStatus,
    }))
    .sort((a, b) => a.evalueeName.localeCompare(b.evalueeName, "pt-BR"));
}

/** Sessões de calibração de um ciclo e itens da sessão selecionada. */
export function useCalibration(cycleId: string | null, sessionId: string | null) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const sessionsQuery = useQuery({
    queryKey: calibrationKeys.sessions(cycleId ?? ""),
    queryFn: () => fetchSessions(cycleId!),
    enabled: !!user && !!cycleId,
    staleTime: 30_000,
  });

  const itemsQuery = useQuery({
    queryKey: calibrationKeys.items(sessionId ?? ""),
    queryFn: () => fetchItems(sessionId!),
    enabled: !!user && !!sessionId,
    staleTime: 15_000,
  });

  const invalidate = useCallback(() => {
    qc.invalidateQueries({ queryKey: calibrationKeys.all });
  }, [qc]);

  const upsertSession = useCallback(
    async (input: CalibrationSessionInput, id?: string) => {
      if (!user) return false;
      const payload = { ...input, created_by: user.id };
      const { error } = id
        ? await supabase.from("calibration_sessions").update(payload).eq("id", id)
        : await supabase.from("calibration_sessions").insert(payload);
      if (error) {
        logger.error("[Calibration] Erro ao salvar sessão", error);
        toast.error("Erro ao salvar sessão: " + error.message);
        return false;
      }
      toast.success(id ? "Sessão atualizada!" : "Sessão criada!");
      invalidate();
      return true;
    },
    [user, invalidate],
  );

  const deleteSession = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("calibration_sessions").delete().eq("id", id);
      if (error) {
        toast.error("Erro ao excluir sessão: " + error.message);
        return false;
      }
      toast.success("Sessão excluída.");
      invalidate();
      return true;
    },
    [invalidate],
  );

  const setSessionStatus = useCallback(
    async (id: string, status: CalibrationStatus) => {
      const { error } = await supabase
        .from("calibration_sessions")
        .update({ status, closed_at: status === "closed" ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) {
        toast.error("Erro ao atualizar situação: " + error.message);
        return false;
      }
      invalidate();
      return true;
    },
    [invalidate],
  );

  /** Popula a sessão com os avaliados do ciclo e suas notas consolidadas. */
  const seedItems = useCallback(
    async (
      targetSessionId: string,
      rows: Array<{ evalueeId: string; finalScore: number | null }>,
    ) => {
      if (rows.length === 0) {
        toast.info("Nenhuma nota consolidada disponível para importar.");
        return false;
      }
      const { error } = await supabase.from("calibration_items").upsert(
        rows.map((r) => ({
          session_id: targetSessionId,
          evaluee_id: r.evalueeId,
          original_score: r.finalScore,
          calibrated_score: r.finalScore,
        })),
        { onConflict: "session_id,evaluee_id", ignoreDuplicates: true },
      );
      if (error) {
        logger.error("[Calibration] Erro ao importar avaliados", error);
        toast.error("Erro ao importar avaliados: " + error.message);
        return false;
      }
      toast.success(`${rows.length} avaliados importados para a sessão.`);
      invalidate();
      return true;
    },
    [invalidate],
  );

  const updateItem = useCallback(
    async (
      itemId: string,
      patch: {
        calibrated_score?: number | null;
        rationale?: string | null;
        status?: CalibrationItemStatus;
      },
    ) => {
      if (!user) return false;
      const { error } = await supabase
        .from("calibration_items")
        .update({ ...patch, decided_by: user.id, decided_at: new Date().toISOString() })
        .eq("id", itemId);
      if (error) {
        toast.error("Erro ao salvar item: " + error.message);
        return false;
      }
      invalidate();
      return true;
    },
    [user, invalidate],
  );

  return {
    sessions: sessionsQuery.data ?? [],
    sessionsLoading: sessionsQuery.isPending && !!cycleId,
    items: itemsQuery.data ?? [],
    itemsLoading: itemsQuery.isPending && !!sessionId,
    upsertSession,
    deleteSession,
    setSessionStatus,
    seedItems,
    updateItem,
    invalidate,
  };
}
