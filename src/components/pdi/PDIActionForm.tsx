import { useState } from "react";
import { toLocalDateString } from "@/lib/dates";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/ui/date-picker";
import { NativeSelect } from "@/components/ui/native-select";
import { Plus, GraduationCap, Users, BookOpen, Briefcase, MessageSquare, Star, Link as LinkIcon } from "lucide-react";
import { usePDIMutations } from "@/hooks/usePDIMutations";
import type { PDIActionType, PDIPriority } from "@/hooks/pdi.types";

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
  const [type, setType] = useState<PDIActionType>("other");
  const [priority, setPriority] = useState<PDIPriority>("medium");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await createAction({
      plan_id: planId,
      title,
      description,
      due_date: due ? toLocalDateString(due) : null,
      action_type: type,
      priority,
      external_link: link || null,
    });
    setSaving(false);
    if (ok) {
      setOpen(false);
      setTitle("");
      setDescription("");
      setDue(undefined);
      setType("other");
      setPriority("medium");
      setLink("");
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="atitle">Título</Label>
              <Input id="atitle" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Curso de Liderança" required />
            </div>
            
            <div className="space-y-2">
              <Label>Tipo de Ação</Label>
              <NativeSelect
                value={type}
                onValueChange={(v: string) => setType(v as PDIActionType)}
                options={[
                  { value: "training", label: "Treinamento" },
                  { value: "meeting", label: "Reunião/1:1" },
                  { value: "book", label: "Leitura/Livro" },
                  { value: "project", label: "Projeto Prático" },
                  { value: "mentoring", label: "Mentoria" },
                  { value: "feedback", label: "Feedback" },
                  { value: "other", label: "Outro" },
                ]}
              />
            </div>

            <div className="space-y-2">
              <Label>Prioridade</Label>
              <NativeSelect
                value={priority}
                onValueChange={(v: string) => setPriority(v as PDIPriority)}
                options={[
                  { value: "low", label: "Baixa" },
                  { value: "medium", label: "Média" },
                  { value: "high", label: "Alta" },
                ]}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="adesc">Descrição (opcional)</Label>
            <Textarea id="adesc" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Detalhes da ação..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="adue">Prazo (opcional)</Label>
              <DatePicker id="adue" value={due} onChange={setDue} placeholder="Definir data" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alink">Link Externo (opcional)</Label>
              <div className="relative">
                <LinkIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input id="alink" value={link} onChange={(e) => setLink(e.target.value)} className="pl-9" placeholder="https://..." />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || !title} className="gradient-primary">
              {saving ? "Adicionando..." : "Adicionar Ação"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
