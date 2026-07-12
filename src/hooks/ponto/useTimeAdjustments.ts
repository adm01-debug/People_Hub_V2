import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createNotification } from "@/hooks/useNotifications";
import { logger } from "@/lib/logger";
import type { Database } from "@/integrations/supabase/types";

export type TimeAdjustmentRow = Database["public"]["Tables"]["time_adjustments"]["Row"];
export type TimeAdjustment = TimeAdjustmentRow & {
  original_entry_at?: string | null;
  original_type?: string | null;
};
export type AdjustmentType = "check_in" | "break_start" | "break_end" | "check_out";

export interface NewAdjustmentInput {
  requested_at: string; // ISO
  requested_type: AdjustmentType;
  reason: string;
  time_entry_id?: string | null;
}

const TYPE_LABELS: Record<AdjustmentType, string> = {
  check_in: "Entrada",
  break_start: "Início do intervalo",
  break_end: "Fim do intervalo",
  check_out: "Saída",
};

export function adjustmentTypeLabel(type: string): string {
  return (TYPE_LABELS as Record<string, string>)[type] ?? type;
}

export interface ReviewAdjustmentInput {
  id: string;
  status: "approved" | "rejected";
  review_notes?: string | null;
}

export interface ManagerAdjustment extends TimeAdjustment {
  requester_name: string | null;
  requester_email: string | null;
}

export function useTimeAdjustments() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery<TimeAdjustment[]>({
    queryKey: ["time_adjustments", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("time_adjustments")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const rows = (data ?? []) as TimeAdjustmentRow[];
      const entryIds = Array.from(
        new Set(rows.map((r) => r.time_entry_id).filter((v): v is string => !!v)),
      );
      const originals = new Map<string, { entry_at: string; type: string }>();
      if (entryIds.length > 0) {
        const { data: entries } = await supabase
          .from("time_entries")
          .select("id,entry_at,type")
          .in("id", entryIds);
        for (const e of entries ?? []) {
          originals.set(e.id, { entry_at: e.entry_at, type: e.type });
        }
      }
      return rows.map((r) => {
        const orig = r.time_entry_id ? originals.get(r.time_entry_id) : undefined;
        return {
          ...r,
          original_entry_at: orig?.entry_at ?? null,
          original_type: orig?.type ?? null,
        };
      });
    },
    enabled: !!user,
    staleTime: 30_000,
  });

  const create = useMutation({
    mutationFn: async (input: NewAdjustmentInput) => {
      if (!user) throw new Error("not authenticated");
      const { data, error } = await supabase
        .from("time_adjustments")
        .insert({
          user_id: user.id,
          requested_at: input.requested_at,
          requested_type: input.requested_type,
          reason: input.reason,
          time_entry_id: input.time_entry_id ?? null,
          status: "pending",
        })
        .select()
        .single();
      if (error) throw error;
      return data as TimeAdjustment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time_adjustments", user?.id] });
    },
  });

  return {
    adjustments: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    createAdjustment: create.mutateAsync,
    isCreating: create.isPending,
  };
}

/**
 * Hook para gestores/admins: lista todos os ajustes visíveis pela RLS
 * ("Managers can view and review adjustments") e permite aprovar/rejeitar.
 * A própria política RLS já filtra por manager_id = auth.uid() OU admin,
 * então basta selecionar sem filtro adicional.
 */
export function useManagerAdjustments(statusFilter: "pending" | "approved" | "rejected" | "all" = "pending") {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery<ManagerAdjustment[]>({
    queryKey: ["time_adjustments:manager", user?.id, statusFilter],
    queryFn: async () => {
      if (!user) return [];
      let q = supabase
        .from("time_adjustments")
        .select("*")
        .neq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (statusFilter !== "all") q = q.eq("status", statusFilter);
      const { data, error } = await q;
      if (error) throw error;
      const rows = (data ?? []) as TimeAdjustment[];
      if (rows.length === 0) return [];
      const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
      const { data: profs } = await supabase
        .from("profiles")
        .select("id,full_name,email")
        .in("id", userIds);
      const byId = new Map((profs ?? []).map((p) => [p.id, p]));
      return rows.map((row) => ({
        ...row,
        requester_name: byId.get(row.user_id)?.full_name ?? null,
        requester_email: byId.get(row.user_id)?.email ?? null,
      }));
    },
    enabled: !!user,
    staleTime: 15_000,
  });

  const review = useMutation({
    mutationFn: async (input: ReviewAdjustmentInput) => {
      if (!user) throw new Error("not authenticated");
      const { data, error } = await supabase
        .from("time_adjustments")
        .update({
          status: input.status,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_notes: input.review_notes ?? null,
        })
        .eq("id", input.id)
        .select()
        .single();
      if (error) throw error;
      const updated = data as TimeAdjustment;

      // Ao aprovar: aplica o ajuste criando o registro em time_entries.
      // Falha aqui não deve reverter a decisão do gestor — apenas logamos
      // para diagnóstico e permitimos reprocessamento manual futuro.
      if (input.status === "approved") {
        const { error: applyError } = await supabase.from("time_entries").insert({
          user_id: updated.user_id,
          type: updated.requested_type,
          entry_at: updated.requested_at,
        });
        if (applyError) {
          logger.warn("Falha ao aplicar ajuste aprovado em time_entries", {
            adjustmentId: updated.id,
            error: applyError.message,
          });
        }
      }

      // Notifica o colaborador sobre a decisão (via RPC notify_user).
      try {
        await createNotification({
          userId: updated.user_id,
          type: "system",
          title:
            input.status === "approved"
              ? "Seu ajuste de ponto foi aprovado"
              : "Seu ajuste de ponto foi rejeitado",
          message:
            input.review_notes?.trim() ||
            (input.status === "approved"
              ? "A marcação solicitada foi registrada no seu histórico."
              : "Verifique a solicitação e converse com seu gestor se necessário."),
          link: "/ponto",
          silent: true,
        });
      } catch (notifyError) {
        logger.warn("Falha ao notificar colaborador sobre decisão de ajuste", {
          adjustmentId: updated.id,
          error: notifyError instanceof Error ? notifyError.message : String(notifyError),
        });
      }

      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time_adjustments:manager"] });
      queryClient.invalidateQueries({ queryKey: ["time_adjustments"] });
    },
  });

  return {
    queue: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    reviewAdjustment: review.mutateAsync,
    isReviewing: review.isPending,
  };
}
