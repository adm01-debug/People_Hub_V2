import type { PerimeterStatus } from "./perimeter";

export type PontoGuardResult =
  | { ok: true }
  | { ok: false; reason: "missing_location" | "outside_perimeter"; message: string };

/**
 * Decide se uma marcação de ponto pode ser registrada dada a política de
 * geolocalização configurada em `time_configurations`. Regra pura, sem
 * side effects, para permitir testes exaustivos dos edge cases.
 *
 * Contrato:
 * - `requireLocation=false` ⇒ sempre permite (política desativada).
 * - `requireLocation=true` sem GPS ⇒ bloqueia com `missing_location`.
 * - `requireLocation=true` + perímetro `outside` ⇒ bloqueia com `outside_perimeter`.
 * - Perímetro `unknown` (sem sede cadastrada) NÃO bloqueia — evita travar
 *   o time em contas recém-criadas sem configuração de sede.
 */
export function evaluatePontoGuard(args: {
  requireLocation: boolean;
  hasGpsSignal: boolean;
  perimeter: PerimeterStatus;
  distanceMeters: number | null;
}): PontoGuardResult {
  const { requireLocation, hasGpsSignal, perimeter, distanceMeters } = args;

  if (!requireLocation) return { ok: true };

  if (!hasGpsSignal) {
    return {
      ok: false,
      reason: "missing_location",
      message: "Ative o GPS para registrar seu ponto.",
    };
  }

  if (perimeter === "outside") {
    return {
      ok: false,
      reason: "outside_perimeter",
      message:
        distanceMeters != null
          ? `Você está a ${Math.round(distanceMeters)}m da sede. Aproxime-se ou solicite ajuste.`
          : "Aproxime-se da sede para registrar o ponto.",
    };
  }

  return { ok: true };
}
