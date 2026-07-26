import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { createRealtimeChannel } from "@/lib/realtime";
import type {
  Objective,
  KeyResult,
  ObjectiveScope,
  ObjectiveStatus,
} from "./objectives.types";

export type {
  Objective,
  KeyResult,
  KRUpdate,
  ObjectiveScope,
  ObjectiveStatus,
} from "./objectives.types";

export interface ObjectivesFilters {
  scope?: "mine" | "team" | "company" | "all";
  period?: string;
}

/** Chaves de cache — evita string-mágica em invalidations distribuídas. */
export const objectiveKeys = {
  all: ["objectives"] as const,
  list: (userId: string | undefined, filters: ObjectivesFilters | undefined) =>
    [...objectiveKeys.all, "list", userId ?? "anon", filters?.scope ?? "all", filters?.period ?? "all"] as const,
  periods: () => [...objectiveKeys.all, "periods"] as const,
  metrics: (filters: ObjectivesFilters | undefined) =>
    [...objectiveKeys.all, "metrics", filters?.scope ?? "all", filters?.period ?? "all"] as const,
};

/** Métricas agregadas em SQL — nunca derivadas de uma lista paginada/filtrada. */
export interface OkrMetrics {
  total: number;
  avgProgress: number;
  completed: number;
  atRisk: number;
  notStarted: number;
  inProgress: number;
}

const EMPTY_METRICS: OkrMetrics = {
  total: 0,
  avgProgress: 0,
  completed: 0,
  atRisk: 0,
  notStarted: 0,
  inProgress: 0,
};

async function fetchOkrMetrics(filters: ObjectivesFilters | undefined): Promise<OkrMetrics> {
  const res = await supabase.rpc("get_okr_metrics", {
    _period: filters?.period ?? undefined,
    _scope: filters?.scope ?? "all",
  });
  if (res?.error) throw res.error;
  const row = Array.isArray(res?.data) ? res.data[0] : null;
  if (!row) return EMPTY_METRICS;
  return {
    total: Number(row.total ?? 0),
    avgProgress: Number(row.avg_progress ?? 0),
    completed: Number(row.completed ?? 0),
    atRisk: Number(row.at_risk ?? 0),
    notStarted: Number(row.not_started ?? 0),
    inProgress: Number(row.in_progress ?? 0),
  };
}


/**
 * Linha crua vinda do PostgREST. O join `owner:profiles!...` retorna objeto
 * (não array) porque é uma FK many-to-one; `key_results` retorna array via
 * relação reversa. Tipamos explicitamente para eliminar `as unknown as`.
 */
type OwnerJoin = { id: string; full_name: string; avatar_url: string | null } | null;
interface RawObjectiveRow {
  id: string;
  title: string;
  description: string | null;
  owner_id: string;
  scope: ObjectiveScope;
  period: string;
  team: string | null;
  status: ObjectiveStatus;
  progress: number;
  version: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  owner: OwnerJoin | OwnerJoin[];
  key_results: KeyResult[] | null;
}

function mapObjective(row: RawObjectiveRow): Objective {
  const owner = Array.isArray(row.owner) ? (row.owner[0] ?? undefined) : (row.owner ?? undefined);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    owner_id: row.owner_id,
    scope: row.scope,
    period: row.period,
    team: row.team,
    status: row.status,
    progress: row.progress,
    version: row.version,
    start_date: row.start_date,
    end_date: row.end_date,
    created_at: row.created_at,
    updated_at: row.updated_at,
    owner: owner ?? undefined,
    key_results: row.key_results ?? [],
  };
}

async function fetchObjectives(
  userId: string,
  filters: ObjectivesFilters | undefined,
): Promise<Objective[]> {
  let query = supabase
    .from("objectives")
    .select("*, owner:profiles!objectives_owner_id_fkey(id, full_name, avatar_url), key_results(*)")
    .order("created_at", { ascending: false });

  if (filters?.scope === "mine") query = query.eq("owner_id", userId);
  else if (filters?.scope === "team") query = query.eq("scope", "team");
  else if (filters?.scope === "company") query = query.eq("scope", "company");
  if (filters?.period) query = query.eq("period", filters.period);

  const { data, error } = await query;
  if (error) throw error;
  return (data as RawObjectiveRow[] | null)?.map(mapObjective) ?? [];
}

/** Períodos distintos vêm agregados do banco (antes: SELECT de todas as linhas). */
async function fetchPeriods(): Promise<string[]> {
  const res = await supabase.rpc("get_okr_periods");
  if (res?.error) throw res.error;
  const rows = Array.isArray(res?.data) ? res.data : [];
  return rows.map((r) => r.period).filter(Boolean);
}


export function useObjectivesList(filters?: ObjectivesFilters) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const listQuery = useQuery({
    queryKey: objectiveKeys.list(user?.id, filters),
    queryFn: () => fetchObjectives(user!.id, filters),
    enabled: !!user,
    staleTime: 30_000,
  });

  const periodsQuery = useQuery({
    queryKey: objectiveKeys.periods(),
    queryFn: fetchPeriods,
    enabled: !!user,
    staleTime: 5 * 60_000,
  });

  const metricsQuery = useQuery({
    queryKey: objectiveKeys.metrics(filters),
    queryFn: () => fetchOkrMetrics(filters),
    enabled: !!user,
    staleTime: 30_000,
  });


  // Toast em falha — TanStack não faz isso sozinho.
  useEffect(() => {
    if (listQuery.error) {
      toast({
        title: "Erro ao carregar objetivos",
        description: listQuery.error instanceof Error ? listQuery.error.message : "Erro desconhecido",
        variant: "destructive",
      });
    }
  }, [listQuery.error]);

  // Realtime → invalidação. Assinatura única por usuário (dedupe pelo próprio
  // Supabase realtime — múltiplos canais com mesmo nome são reutilizados).
  useEffect(() => {
    if (!user) return;
    const invalidate = () => {
      qc.invalidateQueries({ queryKey: objectiveKeys.all });
    };
    const ch = createRealtimeChannel(`objectives-rt-${user.id}`, [
      { table: "objectives", onChange: invalidate },
      { table: "key_results", onChange: invalidate },
      { table: "key_result_updates", onChange: invalidate },
    ]);
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, qc]);

  return {
    objectives: listQuery.data ?? [],
    periods: periodsQuery.data ?? [],
    metrics: metricsQuery.data ?? EMPTY_METRICS,
    metricsLoading: metricsQuery.isPending,
    loading: listQuery.isPending,
    refetch: () => qc.invalidateQueries({ queryKey: objectiveKeys.all }),

  };
}
