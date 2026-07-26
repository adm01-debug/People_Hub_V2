import type { Criticality, Readiness, RiskLevel } from "@/hooks/useSuccession";

export const CRITICALITY_LABEL: Record<Criticality, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  critical: "Crítica",
};

export const RISK_LABEL: Record<RiskLevel, string> = {
  low: "Baixo",
  medium: "Médio",
  high: "Alto",
};

export const READINESS_LABEL: Record<Readiness, string> = {
  ready_now: "Pronto agora",
  ready_1_2: "Pronto em 1–2 anos",
  ready_3_5: "Pronto em 3–5 anos",
  developing: "Em desenvolvimento",
};

export const CRITICALITY_OPTIONS = (
  Object.keys(CRITICALITY_LABEL) as Criticality[]
).map((v) => ({ value: v, label: CRITICALITY_LABEL[v] }));

export const RISK_OPTIONS = (Object.keys(RISK_LABEL) as RiskLevel[]).map((v) => ({
  value: v,
  label: RISK_LABEL[v],
}));

export const READINESS_OPTIONS = (Object.keys(READINESS_LABEL) as Readiness[]).map(
  (v) => ({ value: v, label: READINESS_LABEL[v] }),
);

/** Variante de badge por severidade — usa apenas tokens semânticos. */
export function severityVariant(
  level: RiskLevel | Criticality,
): "default" | "secondary" | "destructive" | "outline" {
  if (level === "critical" || level === "high") return "destructive";
  if (level === "medium") return "default";
  return "secondary";
}

export function readinessVariant(
  r: Readiness,
): "default" | "secondary" | "destructive" | "outline" {
  if (r === "ready_now") return "default";
  if (r === "developing") return "outline";
  return "secondary";
}
