import { useState } from "react";
import { toLocalDateString } from "@/lib/dates";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/ui/date-picker";
import { Plus } from "lucide-react";
import { usePDIMutations } from "@/hooks/usePDIMutations";

interface Props {
  planId: string;
  trigger?: React.ReactNode;
}

export function PDIActionForm({ planId, trigger }: Props) {
  const { createAction } = usePDIMutations();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [due, setDue] = useState<Date | undefined>();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await createAction({
      plan_id: planId,
      title,
      description,
      due_date: due ? toLocalDateString(due) : null,
    });
    setSaving(false);
    if (ok) {
      setOpen(false);
      setTitle("");
      setDescription("");
      setDue(undefined);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" variant="outline">
            <Plus className="h-4 w-4 mr-1" /> Ação
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova ação</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="atitle">Título</Label>
            <Input id="atitle" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adesc">Descrição</Label>
            <Textarea id="adesc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="adue">Prazo (opcional)</Label>
            <DatePicker id="adue" value={due} onChange={setDue} placeholder="Sem prazo definido" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || !title}>Adicionar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
