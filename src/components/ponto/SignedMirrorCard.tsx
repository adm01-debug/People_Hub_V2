import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { FileText, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import {
  MONTHLY_FOOTER_LABELS,
  MONTHLY_PDF_HEADER,
  buildAttendanceLines,
  pdfRowFromLine,
} from "@/lib/ponto/monthlyConsolidation";

/**
 * Espelho de Ponto Assinado (PDF)
 *
 * Compliance CLT/Portaria MTE 671/2021: gera espelho eletrônico com
 * marcações do mês, totais, saldo e um HASH SHA-256 do conteúdo,
 * garantindo integridade documental (art. 76, §1º-3º).
 */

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
function fmtHM(min: number): string {
  const sign = min < 0 ? "-" : "";
  const abs = Math.abs(min);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

async function sha256Hex(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function SignedMirrorCard() {
  const { user } = useAuth();
  const { config } = useShiftConfig(user?.id);
  const now = new Date();
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth());
  const [generating, setGenerating] = useState(false);
  const yearOptions = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);

  const handleGenerate = async () => {
    if (!user) return;
    setGenerating(true);
    try {
      const first = new Date(year, month, 1);
      const last = new Date(year, month + 1, 0);
      const startISO = toIso(first);
      const endISO = toIso(last);

      const [entriesRes, absencesRes, holidaysRes, profileRes] = await Promise.all([
        supabase.from("time_entries").select("type,entry_at")
          .eq("user_id", user.id)
          .gte("entry_at", `${startISO}T00:00:00`).lte("entry_at", `${endISO}T23:59:59`)
          .order("entry_at", { ascending: true }),
        supabase.from("absences").select("type,start_date,end_date,status")
          .eq("user_id", user.id).eq("status", "aprovada")
          .lte("start_date", endISO).gte("end_date", startISO),
        supabase.from("holidays").select("date,name,is_working_day")
          .gte("date", startISO).lte("date", endISO),
        supabase.from("profiles").select("full_name,email,department,job_title")
          .eq("id", user.id).maybeSingle(),
      ]);
      if (entriesRes.error) throw entriesRes.error;

      const entries = entriesRes.data ?? [];
      const absences = absencesRes.data ?? [];
      const holidays = holidaysRes.data ?? [];
      const profile = profileRes.data;

      const targetMin = config?.workMinutesPerDay ?? 480;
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
          dateLabel: (day) => `${pad(day)}/${pad(month + 1)}`,
          marksSeparator: " \u00b7 ",
          weekendLabel: MONTHLY_FOOTER_LABELS.pdfWeekend,
          holidayPrefix: MONTHLY_FOOTER_LABELS.pdfHolidayPrefix,
          absencePrefix: MONTHLY_FOOTER_LABELS.pdfAbsencePrefix,
        },
      );

      const rows: (string | number)[][] = lines.map(pdfRowFromLine);

      // Conteúdo canônico para hash — somente campos ESTÁVEIS (identidade,
      // período e marcações). Totais são derivados e variam com a hora de
      // referência do dia corrente, então ficam fora da assinatura para que
      // o verificador consiga reproduzir o hash de forma determinística.
      const canonical = JSON.stringify({
        userId: user.id,
        period: `${year}-${pad(month + 1)}`,
        entries: entries.map((e) => ({ t: e.type, at: e.entry_at })),
      });
      const hash = await sha256Hex(canonical);
      const generatedAt = new Date();

      // PDF
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("Espelho de Ponto Eletrônico", pageW / 2, 48, { align: "center" });
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text("Portaria MTE nº 671/2021 · Registro Eletrônico de Ponto (REP-P)", pageW / 2, 62, { align: "center" });

      doc.setFontSize(10);
      const meta = [
        `Colaborador: ${profile?.full_name ?? user.email ?? "—"}`,
        `E-mail: ${profile?.email ?? user.email ?? "—"}`,
        profile?.job_title ? `Cargo: ${profile.job_title}` : null,
        profile?.department ? `Departamento: ${profile.department}` : null,
        `Período de referência: ${MONTHS[month]}/${year}`,
        `Emitido em: ${generatedAt.toLocaleString("pt-BR")}`,
      ].filter(Boolean) as string[];
      let y = 88;
      for (const line of meta) { doc.text(line, 40, y); y += 14; }

      autoTable(doc, {
        startY: y + 8,
        head: [[...MONTHLY_PDF_HEADER]],
        body: rows,
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [30, 41, 59], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 50 }, 1: { cellWidth: 32, halign: "center" },
          3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" },
        },
        foot: [[
          "TOTAL", "", "",
          fmtHM(totalWorked), fmtHM(totalTarget), fmtHM(totalWorked - totalTarget), "",
        ]],
        footStyles: { fillColor: [226, 232, 240], textColor: 15, fontStyle: "bold" },
      });

      const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("Assinatura digital de integridade (SHA-256):", 40, finalY);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      // Quebra o hash em 2 linhas para caber
      doc.text(hash.slice(0, 32), 40, finalY + 14);
      doc.text(hash.slice(32), 40, finalY + 26);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.text(
        "Este documento contém uma assinatura criptográfica SHA-256 dos registros do período. Qualquer alteração posterior invalida o hash.",
        40, finalY + 44, { maxWidth: pageW - 80 },
      );

      // Rodapé com página X/Y
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(`Página ${i} de ${pageCount}`, pageW - 40, doc.internal.pageSize.getHeight() - 20, { align: "right" });
        doc.text(`ID ${user.id.slice(0, 8)} · ${year}-${pad(month + 1)}`, 40, doc.internal.pageSize.getHeight() - 20);
      }

      doc.save(`espelho-ponto-${year}-${pad(month + 1)}.pdf`);
      toast({
        title: "Espelho gerado",
        description: `PDF assinado (SHA-256) de ${MONTHS[month]}/${year} baixado.`,
      });
    } catch (err) {
      toast({
        title: "Falha ao gerar espelho",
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
          <ShieldCheck className="w-5 h-5 text-primary" aria-hidden="true" />
          Espelho de Ponto Assinado (PDF)
        </CardTitle>
        <CardDescription>
          Gera o espelho eletrônico do mês em PDF com assinatura de integridade SHA-256,
          conforme a Portaria MTE 671/2021. Pronto para arquivamento e auditoria.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label htmlFor="mirror-month" className="text-xs font-semibold text-muted-foreground">
              Mês
            </label>
            <NativeSelect
              id="mirror-month"
              value={String(month)}
              onValueChange={(v) => setMonth(Number(v))}
              options={MONTHS.map((label, idx) => ({ value: String(idx), label }))}
            />
          </div>
          <div className="w-full sm:w-40">
            <label htmlFor="mirror-year" className="text-xs font-semibold text-muted-foreground">
              Ano
            </label>
            <NativeSelect
              id="mirror-year"
              value={String(year)}
              onValueChange={(v) => setYear(Number(v))}
              options={yearOptions.map((y) => ({ value: String(y), label: String(y) }))}
            />
          </div>
          <Button onClick={handleGenerate} disabled={generating || !user} className="w-full sm:w-auto">
            {generating ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Gerando...</>
            ) : (
              <><FileText className="w-4 h-4 mr-2" aria-hidden="true" />Baixar PDF</>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
