import { useState } from "react";
import confetti from "canvas-confetti";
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
import { cn } from "@/lib/utils";
import { getCurrentPeriod, getPeriodOptions } from "@/lib/okr";

const periodOptions = getPeriodOptions();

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
  const [period, setPeriod] = useState(getCurrentPeriod());
  const [team, setTeam] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);

  const dateRangeInvalid = !!(startDate && endDate && endDate < startDate);

  const reset = () => {
    setTitle(""); setDescription(""); setScope("individual"); setPeriod(getCurrentPeriod()); setTeam("");
    setStartDate(undefined); setEndDate(undefined);
    setStep(1);
  };

  const submit = async () => {
    if (!title.trim() || dateRangeInvalid) return;
    setSaving(true);
    const result = await createObjective({
      title,
      description,
      scope,
      period,
      team: scope === "team" ? team : undefined,
      start_date: startDate ? toLocalDateString(startDate) : null,
      end_date: endDate ? toLocalDateString(endDate) : null,
    });
    
    if (result) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#0EA5E9', '#22C55E', '#F59E0B']
      });
    }

    setSaving(false);
    reset();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-lg overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between mb-2">
            <DialogTitle>Novo objetivo</DialogTitle>
            <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-full">
              Etapa {step} de 2
            </span>
          </div>
          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-500 ease-in-out" 
              style={{ width: `${(step / 2) * 100}%` }}
            />
          </div>
        </DialogHeader>

        <div className="relative min-h-[320px] py-4">
          {/* Step 1: Basic Info */}
          <div className={cn(
            "space-y-4 transition-all duration-300 absolute inset-x-0 top-4",
            step === 1 ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-full pointer-events-none"
          )}>
            <div className="space-y-2">
              <Label htmlFor="objective-title">Título do Objetivo *</Label>
              <Input 
                id="objective-title" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                placeholder="Ex: Aumentar receita em 30%" 
                autoFocus
              />
              <p className="text-overline text-muted-foreground">O título deve ser claro e mensurável.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="objective-description">Descrição e Contexto</Label>
              <Textarea 
                id="objective-description" 
                value={description} 
                onChange={(e) => setDescription(e.target.value)} 
                placeholder="Explique o porquê deste objetivo e como ele impacta o negócio" 
                className="min-h-[120px] resize-none"
              />
            </div>
          </div>

          {/* Step 2: Scope & Timing */}
          <div className={cn(
            "space-y-4 transition-all duration-300 absolute inset-x-0 top-4",
            step === 2 ? "opacity-100 translate-x-0" : "opacity-0 translate-x-full pointer-events-none"
          )}>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="objective-scope">Nível do Objetivo</Label>
                <NativeSelect
                  id="objective-scope"
                  value={scope}
                  onValueChange={(v) => setScope(v as ObjectiveScope)}
                  options={scopeOptions}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="objective-period">Ciclo de Entrega</Label>
                <NativeSelect
                  id="objective-period"
                  value={period}
                  onValueChange={setPeriod}
                  options={periodOptions.map((p) => ({ value: p, label: p }))}
                />
              </div>
            </div>

            {scope === "team" && (
              <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                <Label htmlFor="objective-team">Time Responsável</Label>
                <Input id="objective-team" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Ex: Produto, Vendas, RH" />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="objective-start">Data de Início</Label>
                <DatePicker id="objective-start" value={startDate} onChange={setStartDate} placeholder="Opcional" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="objective-end">Data de Fim</Label>
                <DatePicker
                  id="objective-end"
                  value={endDate}
                  onChange={setEndDate}
                  placeholder="Opcional"
                  disabledDates={startDate ? (date) => date < startDate : undefined}
                  aria-invalid={dateRangeInvalid}
                />
              </div>
            </div>
            {dateRangeInvalid && (
              <p className="text-xs text-destructive bg-destructive/10 p-2 rounded-md flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                A data de fim deve ser posterior ao início.
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {step === 1 ? (
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button 
                onClick={() => setStep(2)} 
                disabled={!title.trim()}
                className="gradient-primary shadow-glow"
              >
                Próximo passo
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setStep(1)}>Voltar</Button>
              <Button 
                onClick={submit} 
                disabled={saving || !title.trim() || dateRangeInvalid}
                className="gradient-primary shadow-glow"
              >
                {saving ? "Salvando..." : "Finalizar e Criar"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
