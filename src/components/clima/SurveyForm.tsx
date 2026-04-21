import { useState } from "react";
import { toLocalDateString } from "@/lib/dates";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DatePicker } from "@/components/ui/date-picker";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (data: {
    name: string;
    description?: string;
    start_date: string;
    end_date: string;
    is_anonymous: boolean;
  }) => Promise<any>;
}

export function SurveyForm({ open, onOpenChange, onSubmit }: Props) {
  const today = new Date();
  const in30 = new Date(Date.now() + 30 * 86400000);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(today);
  const [endDate, setEndDate] = useState<Date | undefined>(in30);
  const [isAnon, setIsAnon] = useState(true);
  const [saving, setSaving] = useState(false);

  const dateRangeInvalid = !!(startDate && endDate && endDate < startDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !startDate || !endDate || dateRangeInvalid) return;
    setSaving(true);
    const res = await onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      start_date: toLocalDateString(startDate),
      end_date: toLocalDateString(endDate),
      is_anonymous: isAnon,
    });
    setSaving(false);
    if (res) {
      setName(""); setDescription("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova pesquisa de clima</DialogTitle>
          <DialogDescription>Crie um rascunho. Adicione perguntas e ative quando estiver pronto.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Pesquisa de Clima Q1 2026" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Descrição</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Contexto e objetivos da pesquisa" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start">Início</Label>
              <DatePicker id="start" value={startDate} onChange={setStartDate} placeholder="Data de início" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">Término</Label>
              <DatePicker
                id="end"
                value={endDate}
                onChange={setEndDate}
                placeholder="Data de término"
                disabledDates={startDate ? (d) => d < startDate : undefined}
                aria-invalid={dateRangeInvalid}
                aria-describedby={dateRangeInvalid ? "survey-end-error" : undefined}
              />
              {dateRangeInvalid && (
                <p id="survey-end-error" role="alert" className="text-xs text-destructive">
                  A data de término deve ser igual ou posterior ao início.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="anon" className="text-sm font-medium">Respostas anônimas</Label>
              <p className="text-xs text-muted-foreground">Aumenta engajamento e sinceridade</p>
            </div>
            <Switch id="anon" checked={isAnon} onCheckedChange={setIsAnon} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || dateRangeInvalid}>{saving ? "Criando..." : "Criar rascunho"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
