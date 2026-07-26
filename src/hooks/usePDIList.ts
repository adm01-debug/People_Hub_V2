import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { createRealtimeChannel } from "@/lib/realtime";
import { asArray } from "@/lib/rpc";
import type { PDIAction, PDIPlan } from "./pdi.types";

export type { PDIAction, PDIPlan };

/** Chaves de cache centralizadas do módulo de PDI. */
export const pdiKeys = {
  all: ["pdi"] as const,
  list: (userId: string | undefined) => [...pdiKeys.all, "list", userId ?? "anon"] as const,
};

type RawPlanRow = Omit<PDIPlan, "actions"> & { actions: PDIAction[] | null };

/**
 * Busca planos + ações em UMA única query (embed do PostgREST), eliminando o
 * round-trip sequencial `pdi_plans` → `pdi_actions` (padrão N+1 de latência).
 */
async function fetchPlans(): Promise<PDIPlan[]> {
  const { data, error } = await supabase
    .from("pdi_plans")
    .select(
      `*,
      employee:profiles!pdi_plans_employee_id_fkey(id, full_name, avatar_url, job_title),
      actions:pdi_actions(*)`,
    )
    .order("created_at", { ascending: false });

  if (error) throw error;

  const rows = asArray<RawPlanRow>(data);
  return rows.map((p) => ({
    ...(p as unknown as PDIPlan),
    // Ordenação estável das ações (o embed não garante ordem).
    actions: asArray<PDIAction>(p.actions)
      .slice()
      .sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "")),
  }));
}

export function usePDIList() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: pdiKeys.list(user?.id),
    queryFn: fetchPlans,
    enabled: !!user,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (query.error) {
      toast({
        title: "Erro ao carregar PDIs",
        description: query.error instanceof Error ? query.error.message : "Erro desconhecido",
        variant: "destructive",
      });
    }
  }, [query.error]);

  useEffect(() => {
    if (!user) return;
    const invalidate = () => qc.invalidateQueries({ queryKey: pdiKeys.all });
    const channel = createRealtimeChannel(`pdi-list-rt-${user.id}`, [
      { table: "pdi_plans", onChange: invalidate },
      { table: "pdi_actions", onChange: invalidate },
    ]);
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, qc]);

  return {
    plans: query.data ?? [],
    loading: query.isPending,
    refetch: () => qc.invalidateQueries({ queryKey: pdiKeys.all }),
  };
}
