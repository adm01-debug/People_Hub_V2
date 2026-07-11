import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Database } from "@/integrations/supabase/types";

export type TimeAdjustment = Database["public"]["Tables"]["time_adjustments"]["Row"];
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
      return data ?? [];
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
