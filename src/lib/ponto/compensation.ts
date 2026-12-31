import type { HoursBankSummary } from "./hoursBank";

export interface CompensationRules {
  windowDays: number;
  maxPositiveHours: number;
  maxNegativeHours: number;
}

export type CompensationSeverity = "ok" | "warning" | "critical";

export interface CompensationEvaluation {
  balanceMin: number;
  positiveMin: number;
  negativeMin: number;
  /** Minutos que excedem o teto positivo (0 se dentro do limite). */
  overCapMin: number;
  /** Minutos que excedem o teto negativo (0 se dentro do limite). */
  underCapMin: number;
  /** Deadline sugerida a partir de "hoje" para zerar o saldo. */
  deadline: Date;
  /** Percentual do teto atingido (0-100+), positivo se saldo positivo, negativo se em débito. */
  utilizationPct: number;
  severity: CompensationSeverity;
  messages: string[];
}

const MIN_COMPENSATION_WINDOW_MONTHS = 6;

/**
 * Data inicial (local) da busca de feriados do cartão de compensação.
 *
 * A janela configurada (`compensationWindowDays`, padrão 180) é convertida em
 * meses arredondados para cima, com mínimo de 6 meses — o primeiro dia da
 * janela (dia 1 do mês de início) é usado como piso. Assim, quem tem prazo de
 * compensação maior que seis meses considera feriados de todo o período.
 */
export function compensationWindowStart(
  now: Date,
  windowDays: number = 180,
): Date {
  const days = Number.isFinite(windowDays) && windowDays > 0 ? windowDays : 180;
  const months = Math.max(
    MIN_COMPENSATION_WINDOW_MONTHS,
    Math.ceil(days / 30),
  );
  return new Date(now.getFullYear(), now.getMonth() - months, 1);
}

/**
 * Avalia o saldo atual contra as regras configuradas.
 *
 * Pure function — não faz I/O, apenas matemática determinística sobre o
 * `HoursBankSummary` e as `CompensationRules`.
 */
export function evaluateCompensation(
  summary: HoursBankSummary,
  rules: CompensationRules,
  now: Date = new Date(),
): CompensationEvaluation {
  const maxPosMin = Math.max(0, rules.maxPositiveHours) * 60;
  const maxNegMin = Math.max(0, rules.maxNegativeHours) * 60;
  const balance = summary.balanceMin;

  const overCapMin = balance > maxPosMin ? balance - maxPosMin : 0;
  const underCapMin = -balance > maxNegMin ? -balance - maxNegMin : 0;

  const deadline = new Date(now);
  deadline.setDate(deadline.getDate() + Math.max(1, rules.windowDays));

  // Utilização: % do teto usado. Positivo se saldo>0, negativo se em débito.
  let utilizationPct = 0;
  if (balance > 0 && maxPosMin > 0) utilizationPct = (balance / maxPosMin) * 100;
  else if (balance < 0 && maxNegMin > 0) utilizationPct = (balance / maxNegMin) * 100;

  const abs = Math.abs(utilizationPct);
  let severity: CompensationSeverity = "ok";
  if (overCapMin > 0 || underCapMin > 0 || abs >= 100) severity = "critical";
  else if (abs >= 80) severity = "warning";

  const messages: string[] = [];
  if (overCapMin > 0) {
    messages.push(
      `Saldo positivo excede o teto em ${(overCapMin / 60).toFixed(1)}h — planeje folga compensatória.`,
    );
  } else if (balance > 0 && abs >= 80) {
    messages.push(`Você está usando ${abs.toFixed(0)}% do teto de horas extras.`);
  }
  if (underCapMin > 0) {
    messages.push(
      `Débito excede o teto em ${(underCapMin / 60).toFixed(1)}h — reponha antes de novas ausências.`,
    );
  } else if (balance < 0 && abs >= 80) {
    messages.push(`Você está usando ${abs.toFixed(0)}% do teto de horas em débito.`);
  }
  if (balance !== 0) {
    messages.push(
      `Compense até ${deadline.toLocaleDateString("pt-BR")} (janela de ${rules.windowDays} dias).`,
    );
  }
  if (messages.length === 0) {
    messages.push("Banco de horas dentro dos limites acordados.");
  }

  return {
    balanceMin: balance,
    positiveMin: summary.positiveMin,
    negativeMin: summary.negativeMin,
    overCapMin,
    underCapMin,
    deadline,
    utilizationPct,
    severity,
    messages,
  };
}
