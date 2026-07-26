import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { asArray, asNumber, asObject } from "@/lib/rpc";

export interface HeadcountRow {
  departamento: string | null;
  total: number;
}

export interface CicloRow {
  ciclo: string | null;
  total: number;
  submetidas: number;
  conclusao_pct: number | null;
  score_medio: number | null;
}

export interface ClimaRow {
  pesquisa: string | null;
  participacao_pct: number | null;
  media: number | null;
}

export interface TreinamentoRow {
  departamento: string | null;
  matriculas: number;
  concluidos: number;
  taxa_conclusao_pct: number | null;
}

export interface NineBoxRow {
  perf_box: number;
  pot_box: number;
  total: number;
}

export interface PeopleAnalytics {
  generated_at: string;
  period_days: number;
  headcount: HeadcountRow[];
  okrs: { total?: number; progresso_medio?: number | null; concluidos?: number };
  avaliacoes: CicloRow[];
  clima: ClimaRow[];
  treinamentos: TreinamentoRow[];
  pdi: { total_planos?: number; progresso_medio?: number | null; acoes_atrasadas?: number };
  nine_box: NineBoxRow[];
  reconhecimentos: {
    total_periodo?: number;
    pontos_periodo?: number;
    colaboradores_reconhecidos?: number;
  };
}

/**
 * Normaliza o JSONB da RPC. Toda coleção iterada pela UI é forçada a array e
 * todo contador a número finito, de modo que um payload parcial degrade o
 * gráfico em "sem dados" em vez de derrubar a página.
 */
function normalizeAnalytics(raw: unknown): PeopleAnalytics | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const okrs = asObject<PeopleAnalytics["okrs"]>(src.okrs);
  const pdi = asObject<PeopleAnalytics["pdi"]>(src.pdi);
  const rec = asObject<PeopleAnalytics["reconhecimentos"]>(src.reconhecimentos);

  return {
    generated_at: typeof src.generated_at === "string" ? src.generated_at : "",
    period_days: asNumber(src.period_days),
    headcount: asArray<HeadcountRow>(src.headcount),
    okrs: {
      total: asNumber(okrs.total),
      progresso_medio: okrs.progresso_medio ?? null,
      concluidos: asNumber(okrs.concluidos),
    },
    avaliacoes: asArray<CicloRow>(src.avaliacoes),
    clima: asArray<ClimaRow>(src.clima),
    treinamentos: asArray<TreinamentoRow>(src.treinamentos),
    pdi: {
      total_planos: asNumber(pdi.total_planos),
      progresso_medio: pdi.progresso_medio ?? null,
      acoes_atrasadas: asNumber(pdi.acoes_atrasadas),
    },
    nine_box: asArray<NineBoxRow>(src.nine_box),
    reconhecimentos: {
      total_periodo: asNumber(rec.total_periodo),
      pontos_periodo: asNumber(rec.pontos_periodo),
      colaboradores_reconhecidos: asNumber(rec.colaboradores_reconhecidos),
    },
  };
}

/**
 * Carrega os indicadores consolidados de People Analytics.
 * A RPC valida o perfil no servidor; aqui apenas evitamos chamadas inúteis.
 */
export function usePeopleAnalytics(periodDays = 90) {
  const { hasRole } = useAuth();
  const allowed = hasRole("admin") || hasRole("gestor");
  const [data, setData] = useState<PeopleAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!allowed) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    const { data: raw, error: rpcError } = await supabase.rpc("get_people_analytics", {
      p_days: periodDays,
    });
    if (rpcError) {
      setError(rpcError.message);
      setData(null);
    } else {
      setData((raw as unknown as PeopleAnalytics) ?? null);
    }
    setLoading(false);
  }, [allowed, periodDays]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error, allowed, reload: load };
}
