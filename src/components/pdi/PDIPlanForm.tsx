import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { usePDIMutations } from "@/hooks/usePDIMutations";

interface Props {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}

export function PDIPlanForm({ trigger, open: controlledOpen, onOpenChange }: Props) {
  const { createPlan } = usePDIMutations();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [title, setTitle] = useState("");
  const [focus, setFocus] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await createPlan({ title, focus_area: focus, start_date: start, end_date: end });
    setSaving(false);
    if (ok) {
      setOpen(false);
      setTitle("");
      setFocus("");
      setStart("");
      setEnd("");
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
              <Label htmlFor="start">Início</Label>
              <Input id="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">Fim</Label>
              <Input id="end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>Criar PDI</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
