/**
 * Camada de dados da taxonomia de engajamento (Pilares → Fatores → Perguntas).
 *
 * Motivação: a pesquisa de clima até aqui tratava perguntas como uma lista
 * plana com um campo `dimension` textual e livre. Isso impede comparar o mesmo
 * fator entre ciclos (qualquer variação de grafia cria uma "dimensão" nova) e
 * impede rolar até o nível de pilar. A taxonomia normalizada resolve os dois
 * problemas e vira a base para pulso, comparação de grupos e planos de ação.
 *
 * Toda agregação sensível vem da RPC `get_engagement_scores`, que aplica
 * k-anonimato (mínimo de 3 respostas por célula) no servidor. O cliente NUNCA
 * calcula médias a partir de respostas cruas — isso reintroduziria o risco de
 * reidentificação que a RPC existe para eliminar.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { asArray, asNumber, asObject } from "@/lib/rpc";

/** Cinco minutos: taxonomia muda raramente; scores mudam por ciclo. */
const TAXONOMY_STALE_MS = 5 * 60 * 1000;
const SCORES_STALE_MS = 60 * 1000;

export interface EngagementPillar {
  id: string;
  code: string;
  name: string;
  description: string | null;
  color: string | null;
  position: number;
  is_active: boolean;
}

export interface EngagementFactor {
  id: string;
  pillar_id: string;
  code: string;
  name: string;
  description: string | null;
  position: number;
  is_active: boolean;
}

export interface PillarWithFactors extends EngagementPillar {
  factors: EngagementFactor[];
}

export interface PillarScore {
  pillar_id: string;
  pillar_code: string;
  pillar_name: string;
  color: string | null;
  /** Número de respostas numéricas agregadas na célula. */
  n: number;
  /** `null` quando suprimido por k-anonimato. */
  score: number | null;
  suppressed: boolean;
}

export interface FactorScore {
  factor_id: string;
  factor_code: string;
  factor_name: string;
  pillar_id: string;
  pillar_code: string;
  pillar_name: string;
  n: number;
  score: number | null;
  suppressed: boolean;
}

export interface EngagementScores {
  /** Tamanho mínimo de célula aplicado pelo servidor. */
  minN: number;
  pillars: PillarScore[];
  factors: FactorScore[];
}

/**
 * Carrega pilares e fatores ativos, já aninhados.
 *
 * Duas consultas paralelas em vez de um join embutido: o PostgREST tiparia o
 * embed como possivelmente-nulo em cada linha, e a montagem manual mantém a
 * ordem de `position` explícita nos dois níveis.
 */
export function useEngagementTaxonomy() {
  const query = useQuery({
    queryKey: ["engagement", "taxonomy"],
    staleTime: TAXONOMY_STALE_MS,
    queryFn: async (): Promise<PillarWithFactors[]> => {
      const [pillarsRes, factorsRes] = await Promise.all([
        supabase
          .from("engagement_pillars")
          .select("id, code, name, description, color, position, is_active")
          .eq("is_active", true)
          .order("position", { ascending: true }),
        supabase
          .from("engagement_factors")
          .select("id, pillar_id, code, name, description, position, is_active")
          .eq("is_active", true)
          .order("position", { ascending: true }),
      ]);

      if (pillarsRes.error) throw pillarsRes.error;
      if (factorsRes.error) throw factorsRes.error;

      const factors = (factorsRes.data ?? []) as EngagementFactor[];
      return ((pillarsRes.data ?? []) as EngagementPillar[]).map((p) => ({
        ...p,
        factors: factors.filter((f) => f.pillar_id === p.id),
      }));
    },
  });

  return {
    pillars: query.data ?? [],
    /** Lista achatada de fatores — conveniente para selects e lookups. */
    factors: (query.data ?? []).flatMap((p) => p.factors),
    loading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
  };
}

/** Normaliza uma célula de score vinda do JSONB, tolerando campos ausentes. */
function toScore(raw: unknown): { n: number; score: number | null; suppressed: boolean } {
  const o = asObject<{ n: number; score: number | null; suppressed: boolean }>(raw);
  const n = asNumber(o.n);
  const score = typeof o.score === "number" && Number.isFinite(o.score) ? o.score : null;
  // `suppressed` explícito do servidor tem prioridade; a ausência de score é o fallback.
  const suppressed = typeof o.suppressed === "boolean" ? o.suppressed : score === null;
  return { n, score, suppressed };
}

/** Scores agregados por pilar e por fator de uma pesquisa. */
export function useEngagementScores(surveyId: string | null) {
  const query = useQuery({
    queryKey: ["engagement", "scores", surveyId],
    enabled: !!surveyId,
    staleTime: SCORES_STALE_MS,
    queryFn: async (): Promise<EngagementScores> => {
      const { data, error } = await supabase.rpc("get_engagement_scores", {
        _survey_id: surveyId as string,
      });
      if (error) throw error;

      const root = asObject<{ min_n: number; pillars: unknown; factors: unknown }>(data);
      return {
        minN: asNumber(root.min_n, 3),
        pillars: asArray<Record<string, unknown>>(root.pillars).map((p) => ({
          pillar_id: String(p.pillar_id ?? ""),
          pillar_code: String(p.pillar_code ?? ""),
          pillar_name: String(p.pillar_name ?? ""),
          color: typeof p.color === "string" ? p.color : null,
          ...toScore(p),
        })),
        factors: asArray<Record<string, unknown>>(root.factors).map((f) => ({
          factor_id: String(f.factor_id ?? ""),
          factor_code: String(f.factor_code ?? ""),
          factor_name: String(f.factor_name ?? ""),
          pillar_id: String(f.pillar_id ?? ""),
          pillar_code: String(f.pillar_code ?? ""),
          pillar_name: String(f.pillar_name ?? ""),
          ...toScore(f),
        })),
      };
    },
  });

  return {
    scores: query.data ?? { minN: 3, pillars: [], factors: [] },
    loading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
  };
}
