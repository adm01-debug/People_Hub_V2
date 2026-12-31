import { describe, expect, it } from "vitest";
import {
  MONTHLY_CSV_HEADER,
  MONTHLY_FOOTER_LABELS,
  MONTHLY_PDF_HEADER,
  buildAttendanceLines,
  consolidateMonth,
  csvRowFromLine,
  pdfRowFromLine,
  type MonthlyConsolidationInput,
} from "../monthlyConsolidation";
import { legacyMonthlyRows, type LegacyInput } from "./fixtures/legacyMonthlyRows";
import { legacyPdfRows } from "./fixtures/legacyPdfRows";

function iso(year: number, month: number, day: number, h = 0, m = 0, s = 0): Date {
  return new Date(year, month, day, h, m, s);
}

function entry(type: string, d: Date) {
  return { type, entry_at: d.toISOString() };
}

function baseInput(partial: Partial<MonthlyConsolidationInput> = {}): MonthlyConsolidationInput {
  return {
    year: 2026,
    month: 0,
    entries: [],
    absences: [],
    holidays: [],
    targetMinutes: 480,
    now: iso(2026, 0, 31, 18, 0),
    ...partial,
  };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Opcoes identicas as usadas por MonthlyReportCard (CSV) e SignedMirrorCard (PDF). */
function csvOptions(year: number, month: number) {
  return {
    dateLabel: (day: number) => `${year}-${pad(month + 1)}-${pad(day)}`,
    marksSeparator: " | ",
    weekendLabel: MONTHLY_FOOTER_LABELS.csvWeekend,
    holidayPrefix: MONTHLY_FOOTER_LABELS.csvHolidayPrefix,
    absencePrefix: MONTHLY_FOOTER_LABELS.csvAbsencePrefix,
  };
}

function pdfOptions(month: number) {
  return {
    dateLabel: (day: number) => `${pad(day)}/${pad(month + 1)}`,
    marksSeparator: " \u00b7 ",
    weekendLabel: MONTHLY_FOOTER_LABELS.pdfWeekend,
    holidayPrefix: MONTHLY_FOOTER_LABELS.pdfHolidayPrefix,
    absencePrefix: MONTHLY_FOOTER_LABELS.pdfAbsencePrefix,
  };
}

describe("consolidateMonth", () => {
  it("calcula trabalhado, meta e saldo de um dia util completo", () => {
    const input = baseInput({
      entries: [
        entry("check_in", iso(2026, 0, 5, 8, 0)),
        entry("break_start", iso(2026, 0, 5, 12, 0)),
        entry("break_end", iso(2026, 0, 5, 13, 0)),
        entry("check_out", iso(2026, 0, 5, 18, 0)),
      ],
    });
    const { days, totalWorked, totalTarget } = consolidateMonth(input);
    const dia = days.find((d) => d.day === 5)!;
    expect(dia.worked).toBe(540);
    expect(dia.dayTarget).toBe(480);
    expect(dia.saldo).toBe(60);
    expect(dia.isWeekend).toBe(false);
    expect(dia.dowLabel).toBe("Seg");
    expect(dia.dayEntries).toHaveLength(4);
    expect(days).toHaveLength(31);
    expect(totalWorked).toBe(540);
    expect(totalTarget).toBe(22 * 480);
  });

  it("dia futuro nao calcula trabalhado e mantem a meta", () => {
    const input = baseInput({
      now: iso(2026, 0, 15, 10, 0),
      entries: [entry("check_in", iso(2026, 0, 20, 8, 0))],
    });
    const { days } = consolidateMonth(input);
    const futuro = days.find((d) => d.day === 20)!;
    expect(futuro.worked).toBe(0);
    expect(futuro.dayTarget).toBe(480);
    expect(futuro.saldo).toBe(-480);
  });

  it("hoje em aberto usa now como referencia", () => {
    const input = baseInput({
      now: iso(2026, 0, 15, 12, 0),
      entries: [entry("check_in", iso(2026, 0, 15, 8, 0))],
    });
    const { days } = consolidateMonth(input);
    const hoje = days.find((d) => d.day === 15)!;
    expect(hoje.worked).toBe(240);
    expect(hoje.saldo).toBe(-240);
  });

  it("fim de semana zera a meta e marca isWeekend", () => {
    const input = baseInput();
    const { days } = consolidateMonth(input);
    const sabado = days.find((d) => d.day === 3)!;
    const domingo = days.find((d) => d.day === 4)!;
    expect(sabado.isWeekend).toBe(true);
    expect(sabado.dayTarget).toBe(0);
    expect(sabado.dowLabel).toBe("S\u00e1b");
    expect(domingo.isWeekend).toBe(true);
    expect(domingo.dayTarget).toBe(0);
    expect(domingo.dowLabel).toBe("Dom");
  });

  it("feriado nao util zera a meta e feriado util nao zera", () => {
    const input = baseInput({
      holidays: [
        { date: "2026-01-01", name: "Confraterniza\u00e7\u00e3o Universal", is_working_day: false },
        { date: "2026-01-02", name: "Feriado util", is_working_day: true },
      ],
    });
    const { days } = consolidateMonth(input);
    const h1 = days.find((d) => d.day === 1)!;
    const h2 = days.find((d) => d.day === 2)!;
    expect(h1.dayTarget).toBe(0);
    expect(h1.holiday).toEqual({ name: "Confraterniza\u00e7\u00e3o Universal", isWorking: false });
    expect(h2.dayTarget).toBe(480);
    expect(h2.holiday).toEqual({ name: "Feriado util", isWorking: true });
  });

  it("ausencia aprovada zera a meta do periodo", () => {
    const input = baseInput({
      absences: [{ type: "ferias", start_date: "2026-01-12", end_date: "2026-01-14" }],
    });
    const { days, totalTarget } = consolidateMonth(input);
    expect(days.find((d) => d.day === 12)!.absence).toBe("ferias");
    expect(days.find((d) => d.day === 13)!.absence).toBe("ferias");
    expect(days.find((d) => d.day === 14)!.absence).toBe("ferias");
    expect(days.find((d) => d.day === 12)!.dayTarget).toBe(0);
    expect(days.find((d) => d.day === 15)!.absence).toBeUndefined();
    expect(totalTarget).toBe((22 - 3) * 480);
  });

  it("dezembro usa 31 dias e aceita mes 0-indexado", () => {
    const { days } = consolidateMonth(baseInput({ year: 2025, month: 11, now: iso(2025, 11, 31, 23, 0) }));
    expect(days).toHaveLength(31);
    expect(days[0].iso).toBe("2025-12-01");
    expect(days[30].iso).toBe("2025-12-31");
  });
});

describe("buildAttendanceLines e formatadores", () => {
  const input = baseInput({
    entries: [
      entry("check_in", iso(2026, 0, 5, 8, 5)),
      entry("check_out", iso(2026, 0, 5, 17, 30)),
    ],
    holidays: [{ date: "2026-01-06", name: "Feriado de teste", is_working_day: false }],
    absences: [{ type: "atestado", start_date: "2026-01-07", end_date: "2026-01-07" }],
  });

  it("linha CSV tem 12 colunas com entrada, saida e observacao", () => {
    const { lines } = buildAttendanceLines(input, csvOptions(2026, 0));
    const row = csvRowFromLine(lines.find((l) => l.dateLabel === "2026-01-05")!);
    expect(row).toHaveLength(12);
    expect(row[0]).toBe("2026-01-05");
    expect(row[1]).toBe("Seg");
    expect(row[2]).toBe("08:05");
    expect(row[3]).toBe("17:30");
    expect(row[4]).toBe("08:05 check_in | 17:30 check_out");
    expect(row[5]).toBe("565");
    expect(row[6]).toBe("09:25");
    expect(row[7]).toBe("480");
    expect(row[8]).toBe("01:25");
    expect(row[11]).toBe("");
  });

  it("observacao concatena fim de semana, feriado e ausencia", () => {
    const { lines } = buildAttendanceLines(input, csvOptions(2026, 0));
    const sat = csvRowFromLine(lines.find((l) => l.dateLabel === "2026-01-03")!);
    expect(sat[11]).toBe("Fim de semana");
    const hol = csvRowFromLine(lines.find((l) => l.dateLabel === "2026-01-06")!);
    expect(hol[9]).toBe("Feriado de teste");
    expect(hol[11]).toBe("Feriado: Feriado de teste");
    const abs = csvRowFromLine(lines.find((l) => l.dateLabel === "2026-01-07")!);
    expect(abs[10]).toBe("Atestado m\u00e9dico");
    expect(abs[11]).toBe("Aus\u00eancia: Atestado m\u00e9dico");
  });

  it("PDF usa 7 colunas, data dd/mm e em dash quando sem marcacoes", () => {
    const { lines } = buildAttendanceLines(input, pdfOptions(0));
    const row = pdfRowFromLine(lines.find((l) => l.dateLabel === "05/01")!);
    expect(row).toHaveLength(7);
    expect(row[0]).toBe("05/01");
    expect(row[2]).toBe("08:05 \u00b7 17:30");
    expect(row[3]).toBe("09:25");
    expect(row[4]).toBe("08:00");
    expect(row[5]).toBe("01:25");
    const vazio = pdfRowFromLine(lines.find((l) => l.dateLabel === "03/01")!);
    expect(vazio[2]).toBe("\u2014");
    expect(vazio[6]).toBe("DSR");
  });

  it("cabecalhos preservam as 12 e 7 colunas oficiais", () => {
    expect(MONTHLY_CSV_HEADER).toHaveLength(12);
    expect(MONTHLY_PDF_HEADER).toHaveLength(7);
    expect(MONTHLY_CSV_HEADER[0]).toBe("Data");
    expect(MONTHLY_PDF_HEADER[6]).toBe("Observa\u00e7\u00e3o");
  });
});

// Prova de regressao zero contra o codigo legado da main (pre-E111).
// As fixtures sao extratos literais de MonthlyReportCard e SignedMirrorCard.

const scenarios: { nome: string; input: MonthlyConsolidationInput }[] = [
  {
    nome: "mes cheio com feriados, ausencias e hoje em aberto",
    input: baseInput({
      year: 2026,
      month: 0,
      now: iso(2026, 0, 30, 15, 30),
      entries: [
        entry("check_in", iso(2026, 0, 5, 8, 0)),
        entry("break_start", iso(2026, 0, 5, 12, 0)),
        entry("break_end", iso(2026, 0, 5, 13, 0)),
        entry("check_out", iso(2026, 0, 5, 17, 30)),
        entry("check_in", iso(2026, 0, 6, 8, 0)),
        entry("break_start", iso(2026, 0, 6, 12, 0)),
        entry("check_out", iso(2026, 0, 6, 13, 0)),
        entry("check_in", iso(2026, 0, 9, 8, 0)),
        entry("break_start", iso(2026, 0, 9, 12, 0)),
        entry("break_end", iso(2026, 0, 9, 13, 0)),
        entry("check_out", iso(2026, 0, 9, 18, 0)),
        entry("check_in", iso(2026, 0, 15, 8, 0)),
        entry("break_start", iso(2026, 0, 15, 12, 0)),
        entry("break_end", iso(2026, 0, 15, 13, 0)),
        entry("check_out", iso(2026, 0, 15, 18, 0)),
        entry("check_in", iso(2026, 0, 20, 8, 0)),
        entry("break_start", iso(2026, 0, 20, 12, 0)),
        entry("break_end", iso(2026, 0, 20, 13, 0)),
        entry("check_out", iso(2026, 0, 20, 18, 0)),
        entry("check_in", iso(2026, 0, 30, 8, 0)),
        entry("break_start", iso(2026, 0, 30, 12, 0)),
        entry("break_end", iso(2026, 0, 30, 13, 0)),
        entry("check_out", iso(2026, 0, 30, 14, 30)),
      ],
      holidays: [
        { date: "2026-01-01", name: "Confraterniza\u00e7\u00e3o Universal", is_working_day: false },
        { date: "2026-01-09", name: "Feriado util", is_working_day: true },
      ],
      absences: [
        { type: "ferias", start_date: "2026-01-12", end_date: "2026-01-14" },
        { type: "atestado", start_date: "2026-01-21", end_date: "2026-01-21" },
      ],
    }),
  },
  {
    nome: "dia unico com saida antecipada e saldo negativo",
    input: baseInput({
      year: 2026,
      month: 2,
      now: iso(2026, 2, 31, 18, 0),
      entries: [
        entry("check_in", iso(2026, 2, 10, 9, 10)),
        entry("check_out", iso(2026, 2, 10, 15, 40)),
      ],
      absences: [{ type: "folga", start_date: "2026-03-11", end_date: "2026-03-11" }],
    }),
  },
  {
    nome: "dezembro com marcacoes tarde da noite",
    input: baseInput({
      year: 2025,
      month: 11,
      now: iso(2025, 11, 31, 23, 59),
      targetMinutes: 420,
      entries: [
        entry("check_in", iso(2025, 11, 24, 22, 0)),
        entry("break_start", iso(2025, 11, 24, 23, 0)),
        entry("break_end", iso(2025, 11, 24, 23, 15)),
        entry("check_out", iso(2025, 11, 25, 6, 30)),
      ],
      holidays: [{ date: "2025-12-25", name: "Natal", is_working_day: false }],
    }),
  },
];

describe("regressao contra o codigo legado (main pre-E111)", () => {
  for (const { nome, input } of scenarios) {
    const legacy: LegacyInput = {
      year: input.year,
      month: input.month,
      entries: [...input.entries],
      absences: [...input.absences],
      holidays: [...input.holidays],
      targetMin: input.targetMinutes,
      now: input.now,
    };

    it(`CSV identico ao legado: ${nome}`, () => {
      const { lines } = buildAttendanceLines(input, csvOptions(input.year, input.month));
      const rows = [Array.from(MONTHLY_CSV_HEADER), ...lines.map(csvRowFromLine)];
      expect(rows).toEqual(legacyMonthlyRows(legacy));
    });

    it(`PDF identico ao legado: ${nome}`, () => {
      const { lines } = buildAttendanceLines(input, pdfOptions(input.month));
      const rows = lines.map(pdfRowFromLine);
      expect(rows).toEqual(legacyPdfRows(legacy));
    });
  }

  it("totais batem com os do legado", () => {
    const input = scenarios[0].input;
    const legacy = legacyMonthlyRows({
      year: input.year,
      month: input.month,
      entries: [...input.entries],
      absences: [...input.absences],
      holidays: [...input.holidays],
      targetMin: input.targetMinutes,
      now: input.now,
    });
    const somaMinutos = legacy.slice(1).reduce((acc, r) => acc + Number(r[5]), 0);
    const somaMetas = legacy.slice(1).reduce((acc, r) => acc + Number(r[7]), 0);
    const { totalWorked, totalTarget } = consolidateMonth(input);
    expect(totalWorked).toBe(somaMinutos);
    expect(totalTarget).toBe(somaMetas);
  });
});
