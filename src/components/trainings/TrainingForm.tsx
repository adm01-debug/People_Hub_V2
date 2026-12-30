import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Plus, Pencil } from "lucide-react";
import type { Training, TrainingType } from "@/hooks/useTrainings";
import { toLocalDateString, parseLocalDate } from "@/lib/dates";

interface Props {
  /** Existing training when editing; omit for create mode. */
  training?: Training;
  /** Controlled open state — required in edit mode (no trigger rendered then). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSave: (
    input: {
      title: string;
      description?: string;
      type: TrainingType;
      duration_minutes?: number;
      cover_url?: string;
      due_date?: string | null;
      notify_before_days?: number;
    },
    id?: string
  ) => Promise<boolean>;
}

const typeOptions = [
  { value: "course", label: "Curso" },
  { value: "workshop", label: "Workshop" },
  { value: "trail", label: "Trilha" },
  { value: "reading", label: "Leitura" },
];

export function TrainingForm({ training, open: controlledOpen, onOpenChange, onSave }: Props) {
  const isEdit = !!training;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TrainingType>("course");
  const [hours, setHours] = useState("4");
  const [cover, setCover] = useState("📚");
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [notifyBeforeDays, setNotifyBeforeDays] = useState("7");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(training?.title ?? "");
      setDescription(training?.description ?? "");
      setType((training?.type as TrainingType) ?? "course");
      setHours(training?.duration_minutes ? String(training.duration_minutes / 60) : "4");
      setCover(training?.cover_url ?? "📚");
      setNotifyBeforeDays(String((training as Training & { notify_before_days?: number | null })?.notify_before_days ?? "7"));
      setDueDate(
        parseLocalDate((training as Training & { due_date?: string | null })?.due_date) ?? undefined
      );
    }
  }, [open, training]);

  // Compara dia LOCAL (00:00) — alinhado com TrainingCard.isOverdue, garantindo
  // que o aviso aparece exatamente quando o badge vermelho vai aparecer no card.
  const todayLocal = new Date();
  todayLocal.setHours(0, 0, 0, 0);
  const dueIsOverdue = !!dueDate && dueDate.getTime() < todayLocal.getTime();

  const submit = async () => {
    if (!title.trim()) return;
    setSubmitting(true);
    const ok = await onSave(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        type,
        duration_minutes: Math.max(0, parseFloat(hours) * 60) || undefined,
        cover_url: cover.trim() || undefined,
        due_date: dueDate ? toLocalDateString(dueDate) : null,
        notify_before_days: parseInt(notifyBeforeDays) || 7,
      },
      training?.id
    );
    setSubmitting(false);
    if (ok) setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isEdit && controlledOpen === undefined && (
        <DialogTrigger asChild>
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" />
            Novo Curso
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isEdit ? "Editar Curso" : "Novo Curso"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="training-title">Título</Label>
            <Input
              id="training-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Liderança para Gestores"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="training-description">Descrição</Label>
            <Textarea id="training-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="training-type">Tipo</Label>
              <NativeSelect
                id="training-type"
                value={type}
                onValueChange={(v) => setType(v as TrainingType)}
                options={typeOptions}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="training-hours">Duração (horas)</Label>
              <Input
                id="training-hours"
                type="number"
                min="0"
                step="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="training-cover">Capa (emoji ou URL)</Label>
              <Input id="training-cover" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="📚" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="training-due">Prazo (opcional)</Label>
              <DatePicker
                id="training-due"
                value={dueDate}
                onChange={setDueDate}
                placeholder="Sem prazo"
                aria-describedby={dueIsOverdue ? "training-due-warning" : undefined}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="training-notify">Notificar quantos dias antes do prazo?</Label>
            <Input
              id="training-notify"
              type="number"
              min="1"
              max="30"
              value={notifyBeforeDays}
              onChange={(e) => setNotifyBeforeDays(e.target.value)}
              placeholder="Ex: 7"
            />
            <p className="text-overline text-muted-foreground">
              A notificação será enviada para o aluno e gestor (se configurado).
            </p>
          </div>
          {dueIsOverdue && (
            // Aviso não-bloqueante: confirma a intenção do admin de criar/editar
            // um curso já com prazo vencido. O badge no card vai aparecer em
            // vermelho (variant="destructive") porque TrainingCard usa o mesmo
            // critério `dueDate < hoje && enrollment !== completed`.
            <div
              id="training-due-warning"
              role="status"
              aria-live="polite"
              className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-medium">Prazo já vencido</p>
                <p className="text-xs text-destructive/90">
                  O curso será publicado com o badge{" "}
                  <Badge variant="destructive" className="px-1.5 py-0 text-overline align-middle">
                    Vencido
                  </Badge>{" "}
                  no catálogo. Confirme se essa é a intenção ou ajuste a data.
                </p>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={submitting || !title.trim()}>
            {isEdit ? "Salvar" : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
