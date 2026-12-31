import { parseLocalDate } from "@/lib/dates";
import { todaysWorkedMinutes } from "./workedMinutes";
import { ABSENCE_TYPE_LABEL, type AbsenceType } from "@/hooks/ponto/useAbsences";

/**
 * Consolidacao mensal do ponto — fonte unica para o CSV (MonthlyReportCard)
 * e o Espelho assinado em PDF (SignedMirrorCard).
 *
 * Regras (mantidas identicas as duas copias anteriores):
 * - agrupa marcacoes pelo dia local (`entry_at` convertido para o fuso do navegador);
 * - dias passados usam o fim do dia como referencia, hoje usa `now`, futuro nao calcula (0);
 * - feriado marcado como dia util nao zera a meta; fim de semana, feriado nao util e
 *   qualquer ausencia aprovada zeram a meta do dia.
 */
export interface ConsolidationEntry {
  type: string;
  entry_at: string;
}

export interface ConsolidationAbsence {
  type: string;
  start_date: string;
  end_date: string;
}

export interface ConsolidationHoliday {
  date: string;
  name: string;
  is_working_day?: boolean | null;
}

export interface MonthlyConsolidationInput {
  year: number;
  month: number; // 0-11
  entries: readonly ConsolidationEntry[];
  absences: readonly ConsolidationAbsence[];
  holidays: readonly ConsolidationHoliday[];
  targetMinutes: number;
  now: Date;
}

export interface MonthlyConsolidationDay {
  day: number;
  iso: string;
  dow: number;
  dowLabel: string;
  isWeekend: boolean;
  dayEntries: ConsolidationEntry[];
  worked: number;
  holiday?: { name: string; isWorking: boolean };
  absence?: string;
  dayTarget: number;
  saldo: number;
}

export interface MonthlyConsolidationResult {
  days: MonthlyConsolidationDay[];
  totalWorked: number;
  totalTarget: number;
}

const DOW_LABEL = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\u00e1b"];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function consolidateMonth(input: MonthlyConsolidationInput): MonthlyConsolidationResult {
  const { year, month, entries, absences, holidays, targetMinutes, now } = input;

  const absenceByDate = new Map<string, string>();
  for (const a of absences) {
    const end = parseLocalDate(a.end_date);
    const cur = parseLocalDate(a.start_date);
    if (!end || !cur) continue;
    while (cur.getTime() <= end.getTime()) {
      absenceByDate.set(toIso(cur), a.type);
      cur.setDate(cur.getDate() + 1);
    }
  }
  const holidayByDate = new Map<string, { name: string; isWorking: boolean }>();
  for (const h of holidays) {
    holidayByDate.set(h.date, { name: h.name, isWorking: Boolean(h.is_working_day) });
  }

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const days: MonthlyConsolidationDay[] = [];
  let totalWorked = 0;
  let totalTarget = 0;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const iso = toIso(d);
    const dow = d.getDay();
    const isWeekend = dow === 0 || dow === 6;

    const dayEntries = entries
      .filter((e) => new Date(e.entry_at).toDateString() === d.toDateString())
      .slice()
      .sort((a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime());

    const startOfDay = new Date(d);
    startOfDay.setHours(0, 0, 0, 0);
    let refNow: Date;
    if (startOfDay.getTime() > startOfToday.getTime()) {
      refNow = startOfDay;
    } else if (startOfDay.getTime() === startOfToday.getTime()) {
      refNow = now;
    } else {
      refNow = new Date(d);
      refNow.setHours(23, 59, 59, 999);
    }
    const worked = dayEntries.length > 0 ? todaysWorkedMinutes(dayEntries, refNow) : 0;

    const holiday = holidayByDate.get(iso);
    const absence = absenceByDate.get(iso);
    const isNonWorking = isWeekend || (holiday && !holiday.isWorking) || Boolean(absence);
    const dayTarget = isNonWorking ? 0 : targetMinutes;
    const saldo = worked - dayTarget;

    totalWorked += worked;
    totalTarget += dayTarget;

    days.push({
      day,
      iso,
      dow,
      dowLabel: DOW_LABEL[dow],
      isWeekend,
      dayEntries,
      worked,
      holiday,
      absence,
      dayTarget,
      saldo,
    });
  }

  return { days, totalWorked, totalTarget };
}

export interface AttendanceLine {
  /** Data no formato da exportacao: ISO no CSV, dd/mm no PDF. */
  dateLabel: string;
  dowLabel: string;
  /** Marcacoes formatadas (o caller decide o separador). */
  marks: string;
  worked: number;
  dayTarget: number;
  saldo: number;
  holidayName: string;
  absenceLabel: string;
  /** Rotulos de fim de semana/feriado/ausencia para a coluna Observacao. */
  weekendLabel: string;
  holidayLabel: string;
  absenceNoteLabel: string;
}

export interface AttendanceLines {
  lines: AttendanceLine[];
  totalWorked: number;
  totalTarget: number;
}

export const MONTHLY_CSV_HEADER = [
  "Data",
  "Dia da semana",
  "Entrada",
  "Sa\u00edda",
  "Marca\u00e7\u00f5es",
  "Minutos trabalhados",
  "Horas trabalhadas",
  "Meta (min)",
  "Saldo (min)",
  "Feriado",
  "Aus\u00eancia",
  "Observa\u00e7\u00e3o",
] as const;

export const MONTHLY_PDF_HEADER = [
  "Data",
  "Dia",
  "Marca\u00e7\u00f5es",
  "Trabalhado",
  "Meta",
  "Saldo",
  "Observa\u00e7\u00e3o",
] as const;

export const MONTHLY_FOOTER_LABELS = {
  csvWeekend: "Fim de semana",
  csvHolidayPrefix: "Feriado: ",
  csvAbsencePrefix: "Aus\u00eancia: ",
  pdfWeekend: "DSR",
  pdfHolidayPrefix: "",
  pdfAbsencePrefix: "",
} as const;

/**
 * Reconstroi a linha do CSV (12 colunas) a partir da linha consolidada.
 * Mantem exatamente o formato anterior: entrada/saida HH:MM, horas e
 * saldos em HH:MM, colunas numericas como string e observacao concatenada.
 */
export function csvRowFromLine(line: AttendanceLine): string[] {
  const entrada = line.marks.match(/(\d{2}:\d{2}) check_in/);
  const saidaMatches = [...line.marks.matchAll(/(\d{2}:\d{2}) check_out/g)];
  const saida = saidaMatches.length > 0 ? saidaMatches[saidaMatches.length - 1][1] : "";
  const observacao = [line.weekendLabel, line.holidayLabel, line.absenceNoteLabel]
    .filter(Boolean)
    .join(" \u00b7 ");
  return [
    line.dateLabel,
    line.dowLabel,
    entrada ? entrada[1] : "",
    saida,
    line.marks,
    String(line.worked),
    hhmm(line.worked),
    String(line.dayTarget),
    hhmm(line.saldo),
    line.holidayName,
    line.absenceLabel,
    observacao,
  ];
}

/** Linha do PDF (7 colunas) — marcacoes vazias viram em dash, horas HH:MM. */
export function pdfRowFromLine(line: AttendanceLine): string[] {
  const observacao = [line.weekendLabel, line.holidayLabel, line.absenceNoteLabel]
    .filter(Boolean)
    .join(" \u00b7 ");
  return [
    line.dateLabel,
    line.dowLabel,
    line.marks || "\u2014",
    hhmm(line.worked),
    hhmm(line.dayTarget),
    hhmm(line.saldo),
    observacao,
  ];
}

function hhmm(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

function hhmmOf(entry: ConsolidationEntry): string {
  const dt = new Date(entry.entry_at);
  return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

/**
 * Linhas da consolidacao mensal ja formatadas para os dois relatorios.
 * `dateLabel` (ISO ou dd/mm), `marksSeparator` (" | " no CSV, " · " no PDF)
 * e os rotulos de observacao variam por relatorio; o resto e identico.
 */
export function buildAttendanceLines(
  input: MonthlyConsolidationInput,
  options: {
    dateLabel: (day: number) => string;
    marksSeparator: string;
    weekendLabel: string;
    holidayPrefix: string;
    absencePrefix: string;
  },
): AttendanceLines {
  const { days, totalWorked, totalTarget } = consolidateMonth(input);
  const lines = days.map((day) => {
    const marks = day.dayEntries
      .map((e) => (options.marksSeparator === " | " ? `${hhmmOf(e)} ${e.type}` : hhmmOf(e)))
      .join(options.marksSeparator);
    return {
      dateLabel: options.dateLabel(day.day),
      dowLabel: day.dowLabel,
      marks,
      worked: day.worked,
      dayTarget: day.dayTarget,
      saldo: day.saldo,
      holidayName: day.holiday?.name ?? "",
      absenceLabel: day.absence ? ABSENCE_TYPE_LABEL[day.absence as AbsenceType] ?? day.absence : "",
      weekendLabel: day.isWeekend ? options.weekendLabel : "",
      holidayLabel: day.holiday ? `${options.holidayPrefix}${day.holiday.name}` : "",
      absenceNoteLabel: day.absence
        ? `${options.absencePrefix}${ABSENCE_TYPE_LABEL[day.absence as AbsenceType] ?? day.absence}`
        : "",
    };
  });
  return { lines, totalWorked, totalTarget };
}
