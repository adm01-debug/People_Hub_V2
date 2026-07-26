import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { typedRpc } from "@/lib/typedRpc";
import { useAuth } from "@/hooks/useAuth";
import { logger } from "@/lib/logger";
import { toast } from "sonner";

/** Índice de quadrante (1 = baixo, 2 = médio, 3 = alto). */
export type BoxIndex = 1 | 2 | 3;

export interface NineBoxConfig {
  id: string;
  name: string;
  is_default: boolean;
  perf_axis_label: string;
  pot_axis_label: string;
  perf_low_max: number;
  perf_mid_max: number;
  pot_low_max: number;
  pot_mid_max: number;
  quadrant_labels: Record<string, string>;
}

export interface NineBoxPerson {
  userId: string;
  fullName: string;
  department: string | null;
  jobTitle: string | null;
  avatarUrl: string | null;
  perfScore: number | null;
  potScore: number | null;
  suggestedPerfBox: BoxIndex | null;
  suggestedPotBox: BoxIndex | null;
  finalPerfBox: BoxIndex | null;
  finalPotBox: BoxIndex | null;
  notes: string | null;
  configId: string | null;
}

export interface PlacementInput {
  cycleId: string;
  userId: string;
  configId: string | null;
  perfBox: BoxIndex;
  potBox: BoxIndex;
  perfScore: number | null;
  potScore: number | null;
  notes: string | null;
}

export const nineBoxKeys = {
  all: ["nine-box"] as const,
  configs: () => [...nineBoxKeys.all, "configs"] as const,
  matrix: (cycleId: string) => [...nineBoxKeys.all, "matrix", cycleId] as const,
};

const asBox = (v: number | null | undefined): BoxIndex | null =>
  v === 1 || v === 2 || v === 3 ? (v as BoxIndex) : null;

const asNum = (v: number | string | null | undefined): number | null =>
  v === null || v === undefined ? null : Number(v);

async function fetchConfigs(): Promise<NineBoxConfig[]> {
  const { data, error } = await supabase
    .from("nine_box_configs")
    .select(
      "id, name, is_default, perf_axis_label, pot_axis_label, perf_low_max, perf_mid_max, pot_low_max, pot_mid_max, quadrant_labels",
    )
    .order("is_default", { ascending: false })
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((c) => ({
    ...c,
    perf_low_max: Number(c.perf_low_max),
    perf_mid_max: Number(c.perf_mid_max),
    pot_low_max: Number(c.pot_low_max),
    pot_mid_max: Number(c.pot_mid_max),
    quadrant_labels: (c.quadrant_labels ?? {}) as Record<string, string>,
  }));
}

async function fetchMatrix(cycleId: string): Promise<NineBoxPerson[]> {
  const { data, error } = await typedRpc("get_nine_box_matrix", { _cycle_id: cycleId });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    userId: r.out_user_id as string,
    fullName: (r.out_full_name as string) ?? "—",
    department: (r.out_department as string | null) ?? null,
    jobTitle: (r.out_job_title as string | null) ?? null,
    avatarUrl: (r.out_avatar_url as string | null) ?? null,
    perfScore: asNum(r.out_perf_score as number | null),
    potScore: asNum(r.out_pot_score as number | null),
    suggestedPerfBox: asBox(r.out_suggested_perf_box as number | null),
    suggestedPotBox: asBox(r.out_suggested_pot_box as number | null),
    finalPerfBox: asBox(r.out_final_perf_box as number | null),
    finalPotBox: asBox(r.out_final_pot_box as number | null),
    notes: (r.out_notes as string | null) ?? null,
    configId: (r.out_config_id as string | null) ?? null,
  }));
}

/**
 * Matriz Nine Box de um ciclo: configuração de faixas, pessoas com nota
 * consolidada, quadrante sugerido automaticamente e quadrante final do comitê.
 */
export function useNineBox(cycleId: string | null) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const enabled = !!user && !!cycleId;

  const configsQuery = useQuery({
    queryKey: nineBoxKeys.configs(),
    queryFn: fetchConfigs,
    enabled: !!user,
    staleTime: 300_000,
  });

  const matrixQuery = useQuery({
    queryKey: nineBoxKeys.matrix(cycleId ?? ""),
    queryFn: () => fetchMatrix(cycleId!),
    enabled,
    staleTime: 30_000,
  });

  const invalidate = useCallback(() => {
    qc.invalidateQueries({ queryKey: nineBoxKeys.all });
  }, [qc]);

  /** Cria ou atualiza o posicionamento de um colaborador no ciclo. */
  const savePlacement = useCallback(
    async (input: PlacementInput) => {
      if (!user) return false;
      const { error } = await supabase.from("nine_box_placements").upsert(
        {
          cycle_id: input.cycleId,
          user_id: input.userId,
          config_id: input.configId,
          perf_box: input.perfBox,
          pot_box: input.potBox,
          perf_score: input.perfScore,
          pot_score: input.potScore,
          notes: input.notes,
          placed_by: user.id,
        },
        { onConflict: "cycle_id,user_id" },
      );
      if (error) {
        logger.error("[NineBox] Erro ao salvar posicionamento", error);
        toast.error("Erro ao salvar posicionamento: " + error.message);
        return false;
      }
      toast.success("Posicionamento salvo!");
      invalidate();
      return true;
    },
    [user, invalidate],
  );

  /** Remove o posicionamento manual, voltando à sugestão automática. */
  const clearPlacement = useCallback(
    async (cycle: string, userId: string) => {
      const { error } = await supabase
        .from("nine_box_placements")
        .delete()
        .eq("cycle_id", cycle)
        .eq("user_id", userId);
      if (error) {
        toast.error("Erro ao remover posicionamento: " + error.message);
        return false;
      }
      toast.success("Posicionamento removido.");
      invalidate();
      return true;
    },
    [invalidate],
  );

  const config =
    configsQuery.data?.find((c) => c.is_default) ?? configsQuery.data?.[0] ?? null;

  return {
    config,
    configs: configsQuery.data ?? [],
    people: matrixQuery.data ?? [],
    loading: matrixQuery.isPending && enabled,
    savePlacement,
    clearPlacement,
    invalidate,
  };
}
