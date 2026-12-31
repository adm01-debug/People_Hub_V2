import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  MONTHLY_CSV_HEADER,
  MONTHLY_FOOTER_LABELS,
  buildAttendanceLines,
  csvRowFromLine,
} from "@/lib/ponto/monthlyConsolidation";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { csvEscape, downloadCsv } from "@/lib/csv";

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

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


export function MonthlyReportCard() {
  const { user } = useAuth();
  const { config } = useShiftConfig(user?.id);
  const now = new Date();
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth()); // 0-11
  const [generating, setGenerating] = useState(false);

  const yearOptions = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const handleExport = async () => {
    if (!user) return;
    setGenerating(true);
    try {
      const first = new Date(year, month, 1);
      const last = new Date(year, month + 1, 0);
      const startISO = toIso(first);
      const endISO = toIso(last);

      const [entriesRes, absencesRes, holidaysRes] = await Promise.all([
        supabase
          .from("time_entries")
          .select("type, entry_at")
          .eq("user_id", user.id)
          .gte("entry_at", `${startISO}T00:00:00`)
          .lte("entry_at", `${endISO}T23:59:59`)
          .order("entry_at", { ascending: true }),
        supabase
          .from("absences")
          .select("type, start_date, end_date, status")
          .eq("user_id", user.id)
          .eq("status", "aprovada")
          .lte("start_date", endISO)
          .gte("end_date", startISO),
        supabase
          .from("holidays")
          .select("date, name, is_working_day")
          .gte("date", startISO)
          .lte("date", endISO),
      ]);

      if (entriesRes.error) throw entriesRes.error;
      const entries = entriesRes.data ?? [];
      const absences = absencesRes.data ?? [];
      const holidays = holidaysRes.data ?? [];

      const targetMin = config?.workMinutesPerDay ?? 480;
      const rows: string[][] = [[...MONTHLY_CSV_HEADER]];

      const { lines, totalWorked, totalTarget } = buildAttendanceLines(
        {
          year,
          month,
          entries,
          absences,
          holidays,
          targetMinutes: targetMin,
          now,
        },
        {
          dateLabel: (day) => toIso(new Date(year, month, day)),
          marksSeparator: " | ",
          weekendLabel: MONTHLY_FOOTER_LABELS.csvWeekend,
          holidayPrefix: MONTHLY_FOOTER_LABELS.csvHolidayPrefix,
          absencePrefix: MONTHLY_FOOTER_LABELS.csvAbsencePrefix,
        },
      );

      for (const line of lines) {
        rows.push(csvRowFromLine(line));
      }

      // Totais
      rows.push([]);
      rows.push([
        "TOTAL",
        "",
        "",
        "",
        "",
        String(totalWorked),
        minutesToHHMM(totalWorked),
        String(totalTarget),
        minutesToHHMM(totalWorked - totalTarget),
        "",
        "",
        `Meta ${minutesToHHMM(totalTarget)} · Trabalhadas ${minutesToHHMM(totalWorked)} · Saldo ${minutesToHHMM(totalWorked - totalTarget)}`,
      ]);

      const csv = rows.map((r) => r.map((c) => csvEscape(c ?? "")).join(";")).join("\r\n");
      downloadCsv(`relatorio-ponto-${year}-${pad(month + 1)}.csv`, csv);


      toast({
        title: "Relatório gerado",
        description: `Arquivo CSV de ${MONTHS[month]}/${year} baixado com sucesso.`,
      });
    } catch (err) {
      toast({
        title: "Falha ao gerar relatório",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileDown className="w-5 h-5 text-primary" aria-hidden="true" />
          Relatório mensal (CSV)
        </CardTitle>
        <CardDescription>
          Exporte um relatório completo do mês com marcações, horas trabalhadas,
          meta, saldo, feriados e ausências. Compatível com Excel e Google Sheets.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label htmlFor="report-month" className="text-xs font-semibold text-muted-foreground">
              Mês
            </label>
            <NativeSelect
              id="report-month"
              value={String(month)}
              onValueChange={(v) => setMonth(Number(v))}
              options={MONTHS.map((label, idx) => ({ value: String(idx), label }))}
            />
          </div>
          <div className="w-full sm:w-40">
            <label htmlFor="report-year" className="text-xs font-semibold text-muted-foreground">
              Ano
            </label>
            <NativeSelect
              id="report-year"
              value={String(year)}
              onValueChange={(v) => setYear(Number(v))}
              options={yearOptions.map((y) => ({ value: String(y), label: String(y) }))}
            />
          </div>
          <Button onClick={handleExport} disabled={generating || !user} className="w-full sm:w-auto">
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                Gerando...
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4 mr-2" aria-hidden="true" />
                Baixar CSV
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
