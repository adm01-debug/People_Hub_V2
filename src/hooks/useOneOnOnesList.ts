import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { createRealtimeChannel } from "@/lib/realtime";
import { asNumber, asObject } from "@/lib/rpc";
import type {
  OneOnOne,
  ProfileLite,
  OneOnOneTopic,
  OneOnOneAction,
  MeetingStatus,
} from "./oneonone.types";

export type {
  MeetingStatus,
  ProfileLite,
  OneOnOneTopic,
  OneOnOneAction,
  OneOnOne,
} from "./oneonone.types";

/** Chaves de cache centralizadas. */
export const oneOnOneKeys = {
  all: ["one-on-ones"] as const,
  list: (userId: string | undefined) => [...oneOnOneKeys.all, "list", userId ?? "anon"] as const,
  reports: (userId: string | undefined) =>
    [...oneOnOneKeys.all, "direct-reports", userId ?? "anon"] as const,
  metrics: (userId: string | undefined) =>
    [...oneOnOneKeys.all, "metrics", userId ?? "anon"] as const,
};

/** Contrato de retorno da RPC `get_one_on_one_metrics` (agregação server-side). */
export interface OneOnOneMetrics {
  scheduled: number;
  overdue: number;
  completedThisMonth: number;
  completedTotal: number;
  cancelledTotal: number;
  total: number;
  pendingActions: number;
  reportsCount: number;
}

const EMPTY_METRICS: OneOnOneMetrics = {
  scheduled: 0,
  overdue: 0,
  completedThisMonth: 0,
  completedTotal: 0,
  cancelledTotal: 0,
  total: 0,
  pendingActions: 0,
  reportsCount: 0,
};

/**
 * Normaliza o JSONB devolvido pela RPC. Contadores ausentes, `null`, strings ou
 * `NaN` colapsam para 0 — a UI nunca recebe `undefined` em um KPI numérico.
 */
function normalizeMetrics(raw: unknown): OneOnOneMetrics {
  const o = asObject<Record<string, unknown>>(raw);
  return {
    scheduled: asNumber(o.scheduled),
    overdue: asNumber(o.overdue),
    completedThisMonth: asNumber(o.completedThisMonth),
    completedTotal: asNumber(o.completedTotal),
    cancelledTotal: asNumber(o.cancelledTotal),
    total: asNumber(o.total),
    pendingActions: asNumber(o.pendingActions),
    reportsCount: asNumber(o.reportsCount),
  };
}

async function fetchMetrics(): Promise<OneOnOneMetrics> {
  const { data, error } = await supabase.rpc("get_one_on_one_metrics");
  if (error) throw error;
  return normalizeMetrics(data);
}

type ProfileJoin = ProfileLite | ProfileLite[] | null;

interface RawMeetingRow {
  id: string;
  manager_id: string;
  report_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: MeetingStatus;
  notes: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
  manager: ProfileJoin;
  report: ProfileJoin;
  topics: OneOnOneTopic[] | null;
  actions: OneOnOneAction[] | null;
}

function pickProfile(p: ProfileJoin): ProfileLite | undefined {
  if (!p) return undefined;
  return Array.isArray(p) ? (p[0] ?? undefined) : p;
}

function mapMeeting(row: RawMeetingRow): OneOnOne {
  return {
    id: row.id,
    manager_id: row.manager_id,
    report_id: row.report_id,
    scheduled_at: row.scheduled_at,
    duration_minutes: row.duration_minutes,
    status: row.status,
    notes: row.notes,
    confirmed_at: row.confirmed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    manager: pickProfile(row.manager),
    report: pickProfile(row.report),
    topics: row.topics ?? [],
    actions: row.actions ?? [],
  };
}

/**
 * Janela de histórico carregada no cliente (meses). Os KPIs completos vêm da RPC
 * agregada, então a lista só precisa cobrir o horizonte útil de leitura/gráficos.
 */
export const ONE_ON_ONE_HISTORY_MONTHS = 12;
/** Teto defensivo de linhas para evitar payloads ilimitados com embeds. */
export const ONE_ON_ONE_MAX_ROWS = 500;

function historyWindowStartISO(months = ONE_ON_ONE_HISTORY_MONTHS): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

async function fetchMeetings(): Promise<OneOnOne[]> {
  const { data, error } = await supabase
    .from("one_on_ones")
    .select(
      `*,
      manager:profiles!one_on_ones_manager_id_fkey(id,full_name,job_title,avatar_url),
      report:profiles!one_on_ones_report_id_fkey(id,full_name,job_title,avatar_url),
      topics:one_on_one_topics(*),
      actions:one_on_one_actions(*)`,
    )
    .gte("scheduled_at", historyWindowStartISO())
    .order("scheduled_at", { ascending: true })
    .limit(ONE_ON_ONE_MAX_ROWS);
  if (error) throw error;
  return (data as RawMeetingRow[] | null)?.map(mapMeeting) ?? [];
}


async function fetchDirectReports(managerId: string): Promise<ProfileLite[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,full_name,job_title,avatar_url")
    .eq("manager_id", managerId);
  if (error) throw error;
  return (data ?? []) as ProfileLite[];
}

export function useOneOnOnesList() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const meetingsQuery = useQuery({
    queryKey: oneOnOneKeys.list(user?.id),
    queryFn: fetchMeetings,
    enabled: !!user,
    staleTime: 30_000,
  });

  const reportsQuery = useQuery({
    queryKey: oneOnOneKeys.reports(user?.id),
    queryFn: () => fetchDirectReports(user!.id),
    enabled: !!user,
    staleTime: 5 * 60_000,
  });

  // KPIs agregados no banco (evita contar sobre a lista paginada/filtrada por RLS).
  const metricsQuery = useQuery({
    queryKey: oneOnOneKeys.metrics(user?.id),
    queryFn: fetchMetrics,
    enabled: !!user,
    staleTime: 30_000,
  });

  // Erro → toast (uma vez por transição de error). Sonner deduplica strings.
  useEffect(() => {
    const err = meetingsQuery.error ?? reportsQuery.error ?? metricsQuery.error;
    if (err) {
      toast.error("Erro ao carregar 1:1s", {
        description: err instanceof Error ? err.message : "Erro desconhecido",
      });
    }
  }, [meetingsQuery.error, reportsQuery.error, metricsQuery.error]);

  // Realtime → invalida a raiz (lista + reports quando manager_id muda).
  useEffect(() => {
    if (!user) return;
    const invalidate = () => qc.invalidateQueries({ queryKey: oneOnOneKeys.all });
    const ch = createRealtimeChannel(`oneonone-list-rt-${user.id}`, [
      { table: "one_on_ones", onChange: invalidate },
      { table: "one_on_one_topics", onChange: invalidate },
      { table: "one_on_one_actions", onChange: invalidate },
    ]);
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, qc]);

  const meetings = meetingsQuery.data ?? [];
  const directReports = reportsQuery.data ?? [];
  const stats = metricsQuery.data ?? EMPTY_METRICS;

  return {
    meetings,
    directReports,
    loading: meetingsQuery.isPending || reportsQuery.isPending,
    stats,
    metricsLoading: metricsQuery.isPending,
    reload: () => qc.invalidateQueries({ queryKey: oneOnOneKeys.all }),
  };
}
