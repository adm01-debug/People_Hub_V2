import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { toLocalDateString } from "@/lib/dates";
import { useObjectiveMutations } from "@/hooks/useObjectiveMutations";
import type { ObjectiveScope } from "@/hooks/objectives.types";

const periodOptions = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026", "Q1 2025", "Q2 2025", "Q3 2025", "Q4 2025"];

const scopeOptions = [
  { value: "individual", label: "Individual" },
  { value: "team", label: "Equipe" },
  { value: "company", label: "Empresa" },
];

interface ObjectiveFormProps {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}

export function ObjectiveForm({ trigger, open: controlledOpen, onOpenChange }: ObjectiveFormProps) {
  const { createObjective } = useObjectiveMutations();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<ObjectiveScope>("individual");
  const [period, setPeriod] = useState("Q1 2026");
  const [team, setTeam] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [saving, setSaving] = useState(false);

  const dateRangeInvalid = !!(startDate && endDate && endDate < startDate);

  const reset = () => {
    setTitle(""); setDescription(""); setScope("individual"); setPeriod("Q1 2026"); setTeam("");
    setStartDate(undefined); setEndDate(undefined);
  };

  const submit = async () => {
    if (!title.trim() || dateRangeInvalid) return;
    setSaving(true);
    await createObjective({
      title,
      description,
      scope,
      period,
      team: scope === "team" ? team : undefined,
      start_date: startDate ? toLocalDateString(startDate) : null,
      end_date: endDate ? toLocalDateString(endDate) : null,
    });
    setSaving(false);
    reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Novo objetivo</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="objective-title">Título *</Label>
            <Input id="objective-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Aumentar receita em 30%" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="objective-description">Descrição</Label>
            <Textarea id="objective-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Contexto e motivação" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="objective-scope">Escopo</Label>
              <NativeSelect
                id="objective-scope"
                value={scope}
                onValueChange={(v) => setScope(v as ObjectiveScope)}
                options={scopeOptions}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="objective-period">Período</Label>
              <NativeSelect
                id="objective-period"
                value={period}
                onValueChange={setPeriod}
                options={periodOptions.map((p) => ({ value: p, label: p }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="objective-start">Início (opcional)</Label>
              <DatePicker id="objective-start" value={startDate} onChange={setStartDate} placeholder="Data de início" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="objective-end">Fim (opcional)</Label>
              <DatePicker
                id="objective-end"
                value={endDate}
                onChange={setEndDate}
                placeholder="Data de fim"
                disabledDates={startDate ? (date) => date < startDate : undefined}
                aria-invalid={dateRangeInvalid}
                aria-describedby={dateRangeInvalid ? "objective-end-error" : undefined}
              />
              {dateRangeInvalid && (
                <p id="objective-end-error" role="alert" className="text-xs text-destructive">
                  A data de fim deve ser igual ou posterior ao início.
                </p>
              )}
            </div>
          </div>
          {scope === "team" && (
            <div className="space-y-2">
              <Label htmlFor="objective-team">Time</Label>
              <Input id="objective-team" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Ex: Vendas" />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving || !title.trim() || dateRangeInvalid}>Criar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
