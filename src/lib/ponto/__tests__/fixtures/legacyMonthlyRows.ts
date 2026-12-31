// Extrato literal do calculo legado (main pre-E111) de MonthlyReportCard.handleExport.
// Usado como oraculo de regressao: a consolidacao nova precisa produzir linhas
// identicas a este codigo para os mesmos dados.
import { todaysWorkedMinutes } from "../../workedMinutes";
import { ABSENCE_TYPE_LABEL, enumerateDates, type AbsenceType } from "@/hooks/ponto/useAbsences";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function minutesToHHMM(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

export interface LegacyInput {
  year: number;
  month: number;
  entries: { type: string; entry_at: string }[];
  absences: { type: string; start_date: string; end_date: string }[];
  holidays: { date: string; name: string; is_working_day?: boolean | null }[];
  targetMin: number;
  now: Date;
}

export function legacyMonthlyRows(input: LegacyInput): string[][] {
  const { year, month, entries, absences, holidays, targetMin, now } = input;
  const last = new Date(year, month + 1, 0);
// Mapas auxiliares
const absenceByDate = new Map<string, AbsenceType>();
for (const a of absences) {
  for (const d of enumerateDates(a.start_date, a.end_date)) {
    absenceByDate.set(d, a.type as AbsenceType);
  }
}
const holidayByDate = new Map<string, { name: string; isWorking: boolean }>();
for (const h of holidays) {
  holidayByDate.set(h.date, { name: h.name, isWorking: !!h.is_working_day });
}

// targetMin vem de input (constante)
const rows: string[][] = [];
const header = [
  "Data",
  "Dia da semana",
  "Entrada",
  "Saída",
  "Marcações",
  "Minutos trabalhados",
  "Horas trabalhadas",
  "Meta (min)",
  "Saldo (min)",
  "Feriado",
  "Ausência",
  "Observação",
];
rows.push(header);

let totalWorked = 0;
let totalTarget = 0;

const daysInMonth = last.getDate();
for (let day = 1; day <= daysInMonth; day++) {
  const d = new Date(year, month, day);
  const iso = toIso(d);
  const dow = d.getDay();
  const isWeekend = dow === 0 || dow === 6;
  const dowLabel = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][dow];

  const dayEntries = entries
    .filter((e) => new Date(e.entry_at).toDateString() === d.toDateString())
    .sort(
      (a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime(),
    );

  const marks = dayEntries
    .map((e) => {
      const dt = new Date(e.entry_at);
      return `${pad(dt.getHours())}:${pad(dt.getMinutes())} ${e.type}`;
    })
    .join(" | ");

  const firstCheckIn = dayEntries.find((e) => e.type === "check_in");
  const lastCheckOut = [...dayEntries].reverse().find((e) => e.type === "check_out");
  const entrada = firstCheckIn
    ? `${pad(new Date(firstCheckIn.entry_at).getHours())}:${pad(new Date(firstCheckIn.entry_at).getMinutes())}`
    : "";
  const saida = lastCheckOut
    ? `${pad(new Date(lastCheckOut.entry_at).getHours())}:${pad(new Date(lastCheckOut.entry_at).getMinutes())}`
    : "";

  // referência de tempo: fim do dia para dias passados; agora para hoje; 0 para futuro
  let refNow: Date;
  const startOfDay = new Date(d);
  startOfDay.setHours(0, 0, 0, 0);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  if (startOfDay.getTime() > startOfToday.getTime()) {
    refNow = startOfDay; // futuro: sem cálculo
  } else if (startOfDay.getTime() === startOfToday.getTime()) {
    refNow = now;
  } else {
    refNow = new Date(d);
    refNow.setHours(23, 59, 59, 999);
  }
  const worked = dayEntries.length > 0 ? todaysWorkedMinutes(dayEntries, refNow) : 0;

  const holiday = holidayByDate.get(iso);
  const absence = absenceByDate.get(iso);
  const isNonWorking =
    isWeekend || (holiday && !holiday.isWorking) || Boolean(absence);
  const dayTarget = isNonWorking ? 0 : targetMin;
  const saldo = worked - dayTarget;

  totalWorked += worked;
  totalTarget += dayTarget;

  const observacao: string[] = [];
  if (isWeekend) observacao.push("Fim de semana");
  if (holiday) observacao.push(`Feriado: ${holiday.name}`);
  if (absence) observacao.push(`Ausência: ${ABSENCE_TYPE_LABEL[absence]}`);

  rows.push([
    iso,
    dowLabel,
    entrada,
    saida,
    marks,
    String(worked),
    minutesToHHMM(worked),
    String(dayTarget),
    minutesToHHMM(saldo),
    holiday ? holiday.name : "",
    absence ? ABSENCE_TYPE_LABEL[absence] : "",
    observacao.join(" · "),
  ]);

  }
  return rows;
}

export function legacyMonthlyTotals(input: LegacyInput): { totalWorked: number; totalTarget: number } {
  const rows = legacyMonthlyRows(input).slice(1);
  let totalWorked = 0;
  let totalTarget = 0;
  for (const r of rows) {
    totalWorked += Number(r[5]);
    totalTarget += Number(r[7]);
  }
  return { totalWorked, totalTarget };
}
