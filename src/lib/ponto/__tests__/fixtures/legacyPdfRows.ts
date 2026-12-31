// Extrato literal do calculo legado (main pre-E111) de SignedMirrorCard.handleGenerate (PDF).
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

function fmtHM(min: number): string {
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

export function legacyPdfRows(input: LegacyInput): (string | number)[][] {
  const { year, month, entries, absences, holidays, targetMin, now } = input;
  const last = new Date(year, month + 1, 0);
const absenceByDate = new Map<string, AbsenceType>();
for (const a of absences) {
  for (const d of enumerateDates(a.start_date, a.end_date)) {
    absenceByDate.set(d, a.type as AbsenceType);
  }
}
const holidayByDate = new Map<string, { name: string; isWorking: boolean }>();
for (const h of holidays) holidayByDate.set(h.date, { name: h.name, isWorking: !!h.is_working_day });

// targetMin vem de input
const rows: (string | number)[][] = [];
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
    .sort((a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime());
  const marks = dayEntries.map((e) => {
    const dt = new Date(e.entry_at);
    return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }).join(" · ");

  const startOfDay = new Date(d); startOfDay.setHours(0, 0, 0, 0);
  const startOfToday = new Date(now); startOfToday.setHours(0, 0, 0, 0);
  const refNow = startOfDay.getTime() > startOfToday.getTime()
    ? startOfDay
    : startOfDay.getTime() === startOfToday.getTime()
      ? now
      : (() => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; })();
  const worked = dayEntries.length > 0 ? todaysWorkedMinutes(dayEntries, refNow) : 0;

  const holiday = holidayByDate.get(iso);
  const absence = absenceByDate.get(iso);
  const nonWorking = isWeekend || (holiday && !holiday.isWorking) || Boolean(absence);
  const dayTarget = nonWorking ? 0 : targetMin;
  totalWorked += worked;
  totalTarget += dayTarget;

  const obs: string[] = [];
  if (isWeekend) obs.push("DSR");
  if (holiday) obs.push(holiday.name);
  if (absence) obs.push(ABSENCE_TYPE_LABEL[absence]);

  rows.push([
    `${pad(day)}/${pad(month + 1)}`,
    dowLabel,
    marks || "—",
    fmtHM(worked),
    fmtHM(dayTarget),
    fmtHM(worked - dayTarget),
    obs.join(" · "),
  ]);
}

return rows;
}
