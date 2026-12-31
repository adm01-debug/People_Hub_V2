import { todaysWorkedMinutes, type WorkedMinutesEntry } from "./workedMinutes";

export interface HoursBankDay {
  date: string; // yyyy-mm-dd
  workedMin: number;
  targetMin: number;
  deltaMin: number; // worked - target (pode ser negativo)
  isWeekend: boolean;
}

export interface HoursBankSummary {
  days: HoursBankDay[];
  totalWorkedMin: number;
  totalTargetMin: number;
  balanceMin: number; // saldo acumulado no período
  positiveMin: number; // soma de horas extras
  negativeMin: number; // soma de horas em débito (valor positivo)
  daysWorked: number;
  daysExpected: number;
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isWeekend(d: Date): boolean {
  const dow = d.getDay();
  return dow === 0 || dow === 6;
}

/**
 * Cálculo puro do banco de horas: para cada dia da janela, computa minutos
 * trabalhados via `todaysWorkedMinutes` e compara com a meta diária.
 *
 * Regras:
 * - Fim de semana: meta = 0. Horas trabalhadas contam 100% como positivo.
 * - Dia útil: meta = `targetMinPerDay`. Delta = worked - target.
 * - Dia futuro: pulado (não pesa no saldo). Dia atual entra parcialmente com
 *   `now` como corte — evita "débito artificial" antes do fim do expediente.
 * - Feriados entram por `nonWorkingDates` (chaves AAAA-MM-DD), tratados como dia não útil.
 */
export function computeHoursBank(args: {
  entries: WorkedMinutesEntry[];
  targetMinPerDay: number;
  windowDays: number;
  now?: Date;
  /** Datas (YYYY-MM-DD) tratadas como não-úteis: meta = 0, trabalho conta como extra. */
  nonWorkingDates?: ReadonlySet<string>;
}): HoursBankSummary {
  const now = args.now ?? new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const days: HoursBankDay[] = [];
  let totalWorked = 0;
  let totalTarget = 0;
  let positive = 0;
  let negative = 0;
  let daysWorked = 0;
  let daysExpected = 0;

  for (let i = args.windowDays - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const weekend = isWeekend(date);
    const key = toDayKey(date);
    const isHoliday = args.nonWorkingDates?.has(key) ?? false;
    const nonWorking = weekend || isHoliday;
    const isToday = date.getTime() === today.getTime();

    // Referência para fechar intervalos abertos: end-of-day para dias passados,
    // "agora" para hoje. Isso mantém a UX estável ao longo do dia.
    const ref = isToday
      ? now
      : (() => {
          const eod = new Date(date);
          eod.setHours(23, 59, 59, 999);
          return eod;
        })();
    const worked = todaysWorkedMinutes(args.entries, ref);
    const target = nonWorking ? 0 : args.targetMinPerDay;

    // No dia atual, comparamos worked com meta proporcional ao horário atual?
    // Não — para manter simples e previsível, o delta de hoje é "worked - target
    // integral" mas expomos isso na UI como "parcial". Aqui a função devolve
    // apenas os fatos; a UI decide como comunicar.
    const delta = worked - target;

    if (!nonWorking) daysExpected += 1;
    if (worked > 0) daysWorked += 1;
    totalWorked += worked;
    totalTarget += target;
    if (delta > 0) positive += delta;
    else if (delta < 0) negative += -delta;

    days.push({
      date: key,
      workedMin: worked,
      targetMin: target,
      deltaMin: delta,
      isWeekend: nonWorking,
    });
  }

  return {
    days,
    totalWorkedMin: totalWorked,
    totalTargetMin: totalTarget,
    balanceMin: totalWorked - totalTarget,
    positiveMin: positive,
    negativeMin: negative,
    daysWorked,
    daysExpected,
  };
}

/** Chave de cache react-query do card de insights de IA do ponto (por usuário). */
export function pontoAiInsightsKey(userId: string | null | undefined) {
  return ["ponto-ai-insights", userId ?? "anon"] as const;
}
