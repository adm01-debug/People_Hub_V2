import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { todaysWorkedMinutes } from "@/lib/ponto/workedMinutes";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { ABSENCE_TYPE_LABEL, enumerateDates, type AbsenceType } from "@/hooks/ponto/useAbsences";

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

function csvEscape(v: string): string {
  if (/[",;\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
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

      const targetMin = config?.workMinutesPerDay ?? 480;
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
      const bom = "\uFEFF"; // UTF-8 BOM para Excel PT-BR
      const blob = new Blob([bom + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `relatorio-ponto-${year}-${pad(month + 1)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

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
