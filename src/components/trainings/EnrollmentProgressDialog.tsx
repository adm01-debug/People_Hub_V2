import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

interface Props {
  training: TrainingWithEnrollment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (enrollmentId: string, progress: number) => Promise<void>;
  onUnenroll: (enrollmentId: string) => Promise<void>;
}

export function EnrollmentProgressDialog({ training, open, onOpenChange, onSave, onUnenroll }: Props) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (training?.enrollment) setValue(Number(training.enrollment.progress));
  }, [training]);

  if (!training?.enrollment) return null;

  const save = async () => {
    await onSave(training.enrollment!.id, value);
    onOpenChange(false);
  };

  const complete = async () => {
    await onSave(training.enrollment!.id, 100);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{training.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6 py-2">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Seu progresso</span>
              <span className="font-semibold">{value}%</span>
            </div>
            <Progress value={value} className="h-2" />
          </div>
          <Slider value={[value]} onValueChange={([v]) => setValue(v)} min={0} max={100} step={5} />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onUnenroll(training.enrollment!.id).then(() => onOpenChange(false))}>
            Cancelar matrícula
          </Button>
          <Button variant="outline" onClick={save}>Salvar</Button>
          <Button onClick={complete}>Concluir curso</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
