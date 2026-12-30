import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { asArray } from "@/lib/rpc";
import type { Database } from "@/integrations/supabase/types";
import { createRealtimeChannel } from "@/lib/realtime";

export type InsightKind = "monthly_summary" | "risk_alert" | "leadership_score";
export type RiskLevel = "critico" | "alto" | "medio" | "baixo" | "sem_amostra";

/** Linha de `get_engagement_risk_scores` (contrato da migration da Etapa G). */
export interface EngagementRiskRow {
  departmentId: string;
  departmentName: string;
  respondentes: number;
  enpsAtual: number | null;
  enpsAnterior: number | null;
  deltaEnps: number | null;
  diasAusencia: number;
  oneOnOnes: number;
  scoreRisco: number | null;
  risco: RiskLevel;
}

/** Linha de `get_leadership_scores` (contrato da migration da Etapa G). */
export interface LeadershipScoreRow {
  managerId: string;
  managerName: string;
  department: string | null;
  liderados: number;
  mediaClima: number | null;
  oneOnOnesRealizados: number;
  feedbacksEnviados: number;
  scoreLideranca: number | null;
}

export interface RiskAlert {
  department_name: string;
  explanation: string;
  suggested_action: string;
}

export interface LeadershipReading {
  manager_name: string;
  reading: string;
  next_step: string;
}

export interface EngagementInsightSummary {
  headline?: string;
  teams?: { department_name: string; diagnosis: string }[];
  recommendations?: { priority: number; action: string; rationale: string }[];
  alerts?: RiskAlert[];
  managers?: LeadershipReading[];
  nota?: "sem_amostra";
}

export interface EngagementInsightResult {
  kind: InsightKind;
  payload: EngagementInsightSummary;
  model: string | null;
  persisted: boolean;
}

export interface InsightPeriod {
  /** YYYY-MM-DD */
  start: string;
  /** YYYY-MM-DD */
  end: string;
}

/** k-anonimato mínimo aplicado pelas RPCs (default da Etapa G). */
export const INSIGHT_MIN_N = 3;

const RISK_LEVEL_LABEL: Record<RiskLevel, string> = {
  critico: "Crítico",
  alto: "Alto",
  medio: "Médio",
  baixo: "Baixo",
  sem_amostra: "Sem amostra",
};

const RISK_LEVEL_ORDER: RiskLevel[] = ["critico", "alto", "medio", "baixo", "sem_amostra"];

export function riskLevelLabel(level: RiskLevel): string {
  return RISK_LEVEL_LABEL[level] ?? "Sem amostra";
}

export function riskLevelOrder(level: RiskLevel): number {
  const index = RISK_LEVEL_ORDER.indexOf(level);
  return index === -1 ? RISK_LEVEL_ORDER.length : index;
}

function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toRiskLevel(value: unknown): RiskLevel {
  return RISK_LEVEL_ORDER.includes(value as RiskLevel) ? (value as RiskLevel) : "sem_amostra";
}

/** As RPCs podem devolver snake_case (SQL) ou camelCase (view) — aceita os dois. */
function pick<T>(row: Record<string, unknown>, snake: string, camel: string, fallback: T): T {
  if (row[snake] !== undefined) return row[snake] as T;
  if (row[camel] !== undefined) return row[camel] as T;
  return fallback;
}

export function mapRiskRows(raw: unknown): EngagementRiskRow[] {
  return asArray<Record<string, unknown>>(raw).map((row) => ({
    departmentId: String(pick(row, "department_id", "departmentId", "")),
    departmentName: String(pick(row, "department_name", "departmentName", "Sem nome")),
    respondentes: toNumberOrNull(pick<unknown>(row, "respondentes", "respondentes", 0)) ?? 0,
    enpsAtual: toNumberOrNull(pick<unknown>(row, "enps_atual", "enpsAtual", null)),
    enpsAnterior: toNumberOrNull(pick<unknown>(row, "enps_anterior", "enpsAnterior", null)),
    deltaEnps: toNumberOrNull(pick<unknown>(row, "delta_enps", "deltaEnps", null)),
    diasAusencia: toNumberOrNull(pick<unknown>(row, "dias_ausencia", "diasAusencia", 0)) ?? 0,
    oneOnOnes: toNumberOrNull(pick<unknown>(row, "one_on_ones", "oneOnOnes", 0)) ?? 0,
    scoreRisco: toNumberOrNull(pick<unknown>(row, "score_risco", "scoreRisco", null)),
    risco: toRiskLevel(pick<unknown>(row, "risco", "risco", "sem_amostra")),
  }));
}

export function mapLeadershipRows(raw: unknown): LeadershipScoreRow[] {
  return asArray<Record<string, unknown>>(raw).map((row) => ({
    managerId: String(pick(row, "manager_id", "managerId", "")),
    managerName: String(pick(row, "manager_name", "managerName", "Sem nome")),
    department: pick<string | null>(row, "department", "department", null),
    liderados: toNumberOrNull(pick<unknown>(row, "liderados", "liderados", 0)) ?? 0,
    mediaClima: toNumberOrNull(pick<unknown>(row, "media_clima", "mediaClima", null)),
    oneOnOnesRealizados:
      toNumberOrNull(pick<unknown>(row, "one_on_ones_realizados", "oneOnOnesRealizados", 0)) ?? 0,
    feedbacksEnviados:
      toNumberOrNull(pick<unknown>(row, "feedbacks_enviados", "feedbacksEnviados", 0)) ?? 0,
    scoreLideranca: toNumberOrNull(pick<unknown>(row, "score_lideranca", "scoreLideranca", null)),
  }));
}

/**
 * Indicador determinístico por time: a IA não entra aqui, só a RPC.
 * A RPC já aplica autorização (admin/gestor) e k-anonimato.
 */
export function useEngagementRisk(period: InsightPeriod) {
  return useQuery({
    queryKey: ["engagement-risk", period.start, period.end, INSIGHT_MIN_N],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<EngagementRiskRow[]> => {
      const { data, error } = await supabase.rpc("get_engagement_risk_scores", {
        _period_start: period.start,
        _period_end: period.end,
        _min_n: INSIGHT_MIN_N,
      });
      if (error) throw new Error(error.message);
      return mapRiskRows(data);
    },
  });
}

/** Score de liderança por gestor (50% clima, 30% 1:1, 20% feedbacks). */
export function useLeadershipScores(period: InsightPeriod) {
  return useQuery({
    queryKey: ["leadership-scores", period.start, period.end],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<LeadershipScoreRow[]> => {
      const { data, error } = await supabase.rpc("get_leadership_scores", {
        _period_start: period.start,
        _period_end: period.end,
      });
      if (error) throw new Error(error.message);
      return mapLeadershipRows(data);
    },
  });
}

type FunctionInvokeError = { message?: string; context?: { json?: () => Promise<unknown> } };

/**
 * Lê do corpo da resposta o motivo real da falha. O `functions.invoke` devolve
 * `FunctionsHttpError`, cujo `message` é genérico ("Edge Function returned a
 * non-2xx status code") — o motivo útil está no JSON do backend.
 */
async function describeInvokeError(error: FunctionInvokeError): Promise<string> {
  const fallback = error.message ?? "Falha ao gerar os insights";
  try {
    const body = await error.context?.json?.();
    if (body && typeof body === "object" && "error" in body) {
      const detail = (body as { error?: unknown }).error;
      if (typeof detail === "string" && detail.length > 0) return detail;
    }
  } catch {
    // corpo não-JSON: mantém a mensagem genérica
  }
  return fallback;
}

/** Insight já persistido em `ai_insights` (cache com TTL de 7 dias). */
type StoredInsightRow = Database["public"]["Tables"]["ai_insights"]["Row"];

export function useStoredInsights(kind: InsightKind) {
  return useQuery({
    queryKey: ["ai-insights", kind],
    staleTime: 2 * 60 * 1000,
    queryFn: async (): Promise<StoredInsightRow[]> => {
      const { data, error } = await supabase
        .from("ai_insights")
        .select("*")
        .eq("kind", kind)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

/**
 * Gera o texto da IA sob demanda (a IA só redige sobre as métricas já
 * calculadas). Não persiste: quem decide gravar em `ai_insights` é o botão.
 */
export function useGenerateInsight() {
  const [result, setResult] = useState<EngagementInsightResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(
    async (kind: InsightKind, period: InsightPeriod, minN = INSIGHT_MIN_N) => {
      setLoading(true);
      setError(null);
      try {
        const body: Record<string, unknown> = {
          kind,
          period_start: period.start,
          period_end: period.end,
        };
        if (kind !== "leadership_score") body.min_n = minN;

        const { data, error: invokeError } = await supabase.functions.invoke("engagement-insights", {
          body,
        });
        if (invokeError) {
          setResult(null);
          setError(await describeInvokeError(invokeError as FunctionInvokeError));
          return null;
        }
        const parsed = data as EngagementInsightResult | null;
        setResult(parsed);
        return parsed;
      } catch (e) {
        setResult(null);
        setError(e instanceof Error ? e.message : "Erro desconhecido");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { generate, result, loading, error, reset };
}

/** Último insight persistido por escopo (department_id/manager_id) para exibição. */
export function useLatestStoredByScope(kind: InsightKind) {
  const { data, ...rest } = useStoredInsights(kind);

  const byDepartment = useMemo(() => {
    const map = new Map<string, StoredInsightRow>();
    for (const row of data ?? []) {
      const key = row.department_id ?? "todos";
      if (!map.has(key)) map.set(key, row);
    }
    return map;
  }, [data]);

  const byManager = useMemo(() => {
    const map = new Map<string, StoredInsightRow>();
    for (const row of data ?? []) {
      if (!row.manager_id) continue;
      if (!map.has(row.manager_id)) map.set(row.manager_id, row);
    }
    return map;
  }, [data]);

  return { rows: data ?? [], byDepartment, byManager, ...rest };
}

/** Período padrão: últimos 180 dias, no mesmo formato que as RPCs esperam. */
export function useDefaultPeriod(days = 180): InsightPeriod {
  const period = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    return { start: toIsoDate(start), end: toIsoDate(end) };
  }, [days]);
  return period;
}

/** Data local → YYYY-MM-DD (sem passar por UTC, que adianta um dia no Brasil). */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Assina mudanças em `ai_insights` para a aba refletir persistências novas. */
export function useInsightsRefreshToken(): number {
  const [token, setToken] = useState(0);

  useEffect(() => {
    // Usa o helper do repo: reconexão com backoff e troca de token do usuário.
    const channel = createRealtimeChannel("ai-insights-refresh", [
      { table: "ai_insights", event: "*", onChange: () => setToken((c) => c + 1) },
    ]);
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  return token;
}