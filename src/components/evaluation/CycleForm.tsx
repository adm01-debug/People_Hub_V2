import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Plus, Pencil, Loader2 } from "lucide-react";
import type { Cycle } from "@/hooks/evaluations.types";
import { toLocalDateString, parseLocalDate } from "@/lib/dates";

interface Props {
  cycle?: Cycle;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSave: (input: Omit<Cycle, "id">, id?: string) => Promise<any>;
}

export function CycleForm({ cycle, open: controlledOpen, onOpenChange, onSave }: Props) {
  const isEdit = !!cycle;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [status, setStatus] = useState<Cycle["status"]>("draft");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(cycle?.name ?? "");
      setDescription(cycle?.description ?? "");
      setStartDate(parseLocalDate(cycle?.start_date) ?? undefined);
      setEndDate(parseLocalDate(cycle?.end_date) ?? undefined);
      setStatus(cycle?.status ?? "draft");
    }
  }, [open, cycle]);

  const submit = async () => {
    if (!name.trim() || !startDate || !endDate) return;
    setSubmitting(true);
    const ok = await onSave(
      {
        name: name.trim(),
        description: description.trim() || null,
        start_date: toLocalDateString(startDate),
        end_date: toLocalDateString(endDate),
        status,
      },
      cycle?.id
    );
    setSubmitting(false);
    if (ok) setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isEdit && controlledOpen === undefined && (
        <Button onClick={() => setOpen(true)} className="gradient-primary">
          <Plus className="h-4 w-4 mr-2" /> Novo Ciclo
        </Button>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isEdit ? "Editar Ciclo" : "Novo Ciclo de Avaliação"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cycle-name">Nome do Ciclo</Label>
            <Input
              id="cycle-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Avaliação Anual 2025"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cycle-description">Descrição (opcional)</Label>
            <Textarea
              id="cycle-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o propósito deste ciclo..."
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Início</Label>
              <DatePicker value={startDate} onChange={setStartDate} placeholder="Data de início" />
            </div>
            <div className="space-y-2">
              <Label>Término</Label>
              <DatePicker value={endDate} onChange={setEndDate} placeholder="Data de término" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cycle-status">Status</Label>
            <NativeSelect
              id="cycle-status"
              value={status}
              onValueChange={(v) => setStatus(v as Cycle["status"])}
              options={[
                { value: "draft", label: "Rascunho" },
                { value: "active", label: "Ativo" },
                { value: "closed", label: "Fechado" },
              ]}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={submitting || !name.trim() || !startDate || !endDate} className="gradient-primary">
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isEdit ? "Salvar" : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
