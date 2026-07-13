import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { StarRating } from "./StarRating";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

interface Props {
  training: TrainingWithEnrollment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (enrollmentId: string, progress: number, notifyBeforeDays?: number) => Promise<void>;
  onUnenroll: (enrollmentId: string) => Promise<void>;
  onReview?: (trainingId: string, rating: number, comment?: string) => Promise<boolean>;
}

export function EnrollmentProgressDialog({
  training,
  open,
  onOpenChange,
  onSave,
  onUnenroll,
  onReview,
}: Props) {
  const [value, setValue] = useState(0);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [notifyBeforeDays, setNotifyBeforeDays] = useState("7");

  useEffect(() => {
    if (training?.enrollment) {
      setValue(Number(training.enrollment.progress));
      const enr = training.enrollment as { notify_before_days?: number | null };
      const trg = training as { notify_before_days?: number | null };
      setNotifyBeforeDays(String(enr.notify_before_days ?? trg.notify_before_days ?? "7"));

    }
    setRating(training?.my_review?.rating ?? 0);
    setComment(training?.my_review?.comment ?? "");
  }, [training]);

  if (!training?.enrollment) return null;

  const isCompleted = training.enrollment.status === "completed";

  const save = async () => {
    await onSave(training.enrollment!.id, value, parseInt(notifyBeforeDays) || undefined);
    onOpenChange(false);
  };

  const complete = async () => {
    await onSave(training.enrollment!.id, 100, parseInt(notifyBeforeDays) || undefined);
    
    confetti({
      particleCount: 200,
      spread: 90,
      origin: { y: 0.7 },
      colors: ['#22C55E', '#10B981', '#34D399']
    });

    if (rating > 0 && onReview) {
      await onReview(training.id, rating, comment.trim() || undefined);
    }
    onOpenChange(false);
  };

  const submitReview = async () => {
    if (!onReview || rating < 1) return;
    const ok = await onReview(training.id, rating, comment.trim() || undefined);
    if (ok) onOpenChange(false);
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
          {!isCompleted && (
            <Slider value={[value]} onValueChange={([v]) => setValue(v)} min={0} max={100} step={5} />
          )}
          {!isCompleted && (
            <div className="space-y-2">
              <Label htmlFor="enrollment-notify" className="text-xs">
                Notificar quantos dias antes do prazo?
              </Label>
              <Input
                id="enrollment-notify"
                type="number"
                min="1"
                max="30"
                value={notifyBeforeDays}
                onChange={(e) => setNotifyBeforeDays(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          )}

          {(isCompleted || value === 100) && onReview && (
            <>
              <Separator />
              <div className="space-y-3">
                <Label className="text-sm font-semibold">
                  {training.my_review ? "Sua avaliação" : "Avalie este curso"}
                </Label>
                <StarRating value={rating} onChange={setRating} size={28} />
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Comentário (opcional)"
                  rows={2}
                />
              </div>
            </>
          )}
        </div>
        <DialogFooter className="gap-2">
          {!isCompleted && (
            <Button
              variant="ghost"
              onClick={() => onUnenroll(training.enrollment!.id).then(() => onOpenChange(false))}
            >
              Cancelar matrícula
            </Button>
          )}
          {isCompleted ? (
            <Button onClick={submitReview} disabled={rating < 1}>
              {training.my_review ? "Atualizar avaliação" : "Enviar avaliação"}
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={save}>
                Salvar
              </Button>
              <Button onClick={complete}>Concluir curso</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
