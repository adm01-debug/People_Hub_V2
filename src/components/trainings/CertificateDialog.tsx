import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Award, Download, Printer } from "lucide-react";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

interface Props {
  training: TrainingWithEnrollment | null;
  learnerName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CertificateDialog({ training, learnerName, open, onOpenChange }: Props) {
  if (!training?.enrollment) return null;
  const date = training.enrollment.completed_at
    ? new Date(training.enrollment.completed_at).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";
  const certificateCode = training.enrollment.id.slice(0, 8).toUpperCase();

  const downloadPdf = async () => {
    const { default: jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();

    // Border
    doc.setDrawColor(99, 102, 241);
    doc.setLineWidth(2);
    doc.rect(10, 10, w - 20, h - 20);
    doc.setLineWidth(0.4);
    doc.rect(14, 14, w - 28, h - 28);

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(36);
    doc.setTextColor(30, 30, 60);
    doc.text("CERTIFICADO", w / 2, 45, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(110, 110, 130);
    doc.text("DE CONCLUSÃO", w / 2, 53, { align: "center" });

    // Body
    doc.setFontSize(13);
    doc.setTextColor(80, 80, 100);
    doc.text("Certificamos que", w / 2, 78, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(28);
    doc.setTextColor(20, 20, 40);
    doc.text(learnerName, w / 2, 95, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(13);
    doc.setTextColor(80, 80, 100);
    doc.text("concluiu com sucesso o curso", w / 2, 110, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(99, 102, 241);
    doc.text(training.title, w / 2, 125, { align: "center", maxWidth: w - 60 });

    if (training.duration_minutes) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(110, 110, 130);
      doc.text(
        `Carga horária: ${Math.round(training.duration_minutes / 60)} horas`,
        w / 2,
        140,
        { align: "center" }
      );
    }

    // Footer
    doc.setFontSize(11);
    doc.setTextColor(110, 110, 130);
    doc.text(`Emitido em ${date}`, w / 2, h - 35, { align: "center" });
    doc.setFontSize(9);
    doc.text(`Código do certificado: ${certificateCode}`, w / 2, h - 28, { align: "center" });

    doc.save(`certificado-${certificateCode}.pdf`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Certificado de Conclusão</DialogTitle>
        </DialogHeader>
        <div className="rounded-lg border-4 border-primary/30 bg-gradient-to-br from-background to-primary/5 p-10 text-center space-y-4 print:border-primary print:bg-card">
          <div className="flex justify-center">
            <div className="p-4 rounded-full bg-primary/10">
              <Award className="h-12 w-12 text-primary" />
            </div>
          </div>
          <p className="text-sm uppercase tracking-widest text-muted-foreground">Certificamos que</p>
          <h2 className="text-3xl font-bold">{learnerName}</h2>
          <p className="text-sm text-muted-foreground">concluiu com sucesso o curso</p>
          <h3 className="text-xl font-semibold text-primary">{training.title}</h3>
          <p className="text-sm text-muted-foreground pt-4">Emitido em {date}</p>
          <p className="text-xs text-muted-foreground">Código do certificado: {certificateCode}</p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1" /> Imprimir
          </Button>
          <Button onClick={downloadPdf}>
            <Download className="h-4 w-4 mr-1" /> Baixar PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
