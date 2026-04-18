import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Award } from "lucide-react";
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Certificado de Conclusão</DialogTitle>
        </DialogHeader>
        <div className="rounded-lg border-4 border-primary/30 bg-gradient-to-br from-background to-primary/5 p-10 text-center space-y-4">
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
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => window.print()}>Imprimir</Button>
          <Button onClick={() => onOpenChange(false)}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
