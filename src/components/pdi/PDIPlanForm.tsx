import { useState } from "react";
import { toLocalDateString } from "@/lib/dates";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import { Plus } from "lucide-react";
import { usePDIMutations } from "@/hooks/usePDIMutations";

interface Props {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  /** Pre-fill the plan owner; defaults to the current user inside `createPlan`. */
  defaultEmployeeId?: string;
}

export function PDIPlanForm({ trigger, open: controlledOpen, onOpenChange, defaultEmployeeId }: Props) {
  const { createPlan } = usePDIMutations();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [title, setTitle] = useState("");
  const [focus, setFocus] = useState("");
  const [start, setStart] = useState<Date | undefined>();
  const [end, setEnd] = useState<Date | undefined>();
  const [saving, setSaving] = useState(false);

  const dateRangeInvalid = !!(start && end && end < start);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!start || !end || end < start) return;
    setSaving(true);
    const ok = await createPlan({
      title,
      focus_area: focus,
      start_date: toLocalDateString(start),
      end_date: toLocalDateString(end),
      employee_id: defaultEmployeeId,
    });
    setSaving(false);
    if (ok) {
      setOpen(false);
      setTitle("");
      setFocus("");
      setStart(undefined);
      setEnd(undefined);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="gradient-primary shadow-glow">
            <Plus className="h-4 w-4 mr-2" /> Novo PDI
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Plano de Desenvolvimento</DialogTitle>
          <DialogDescription>Defina o foco e prazo do seu plano.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Ex.: Liderança Técnica 2025" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="focus">Área de foco</Label>
            <Input id="focus" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="Ex.: Comunicação, Arquitetura..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="pdi-start">Início</Label>
              <DatePicker id="pdi-start" value={start} onChange={setStart} placeholder="Data de início" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pdi-end">Fim</Label>
              <DatePicker
                id="pdi-end"
                value={end}
                onChange={setEnd}
                placeholder="Data de fim"
                disabledDates={start ? (date) => date < start : undefined}
                aria-invalid={dateRangeInvalid}
                aria-describedby={dateRangeInvalid ? "pdi-end-error" : undefined}
              />
              {dateRangeInvalid && (
                <p id="pdi-end-error" role="alert" className="text-xs text-destructive">
                  A data de fim deve ser igual ou posterior ao início.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || !title || !start || !end || dateRangeInvalid}>Criar PDI</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
