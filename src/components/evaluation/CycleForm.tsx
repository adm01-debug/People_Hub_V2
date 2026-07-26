import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Plus, Pencil, Loader2 } from "lucide-react";
import { CycleConfigFields, type CycleConfigValue } from "./CycleConfigFields";
import { DEFAULT_CYCLE_CONFIG, type Cycle, type CycleInput } from "@/hooks/evaluations.types";
import { toLocalDateString, parseLocalDate } from "@/lib/dates";

interface Props {
  cycle?: Cycle;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSave: (input: CycleInput, id?: string) => Promise<unknown>;
}

/** Extrai apenas os campos de configuração 360º de um ciclo existente. */
function configFrom(cycle?: Cycle): CycleConfigValue {
  return {
    cycle_kind: cycle?.cycle_kind ?? DEFAULT_CYCLE_CONFIG.cycle_kind,
    scale_min: cycle?.scale_min ?? DEFAULT_CYCLE_CONFIG.scale_min,
    scale_max: cycle?.scale_max ?? DEFAULT_CYCLE_CONFIG.scale_max,
    weight_self: Number(cycle?.weight_self ?? DEFAULT_CYCLE_CONFIG.weight_self),
    weight_manager: Number(cycle?.weight_manager ?? DEFAULT_CYCLE_CONFIG.weight_manager),
    weight_peer: Number(cycle?.weight_peer ?? DEFAULT_CYCLE_CONFIG.weight_peer),
    weight_subordinate: Number(
      cycle?.weight_subordinate ?? DEFAULT_CYCLE_CONFIG.weight_subordinate,
    ),
    anonymous_peer: cycle?.anonymous_peer ?? DEFAULT_CYCLE_CONFIG.anonymous_peer,
    anonymous_subordinate:
      cycle?.anonymous_subordinate ?? DEFAULT_CYCLE_CONFIG.anonymous_subordinate,
    max_peers: cycle?.max_peers ?? DEFAULT_CYCLE_CONFIG.max_peers,
  };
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
  const [deadline, setDeadline] = useState<Date | undefined>(undefined);
  const [status, setStatus] = useState<Cycle["status"]>("draft");
  const [config, setConfig] = useState<CycleConfigValue>(configFrom());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(cycle?.name ?? "");
    setDescription(cycle?.description ?? "");
    setStartDate(parseLocalDate(cycle?.start_date) ?? undefined);
    setEndDate(parseLocalDate(cycle?.end_date) ?? undefined);
    setDeadline(parseLocalDate(cycle?.submission_deadline ?? undefined) ?? undefined);
    setStatus(cycle?.status ?? "draft");
    setConfig(configFrom(cycle));
  }, [open, cycle]);

  const submit = async () => {
    if (!name.trim() || !startDate || !endDate) return;
    if (config.scale_max <= config.scale_min) return;
    setSubmitting(true);
    const ok = await onSave(
      {
        name: name.trim(),
        description: description.trim() || null,
        start_date: toLocalDateString(startDate),
        end_date: toLocalDateString(endDate),
        submission_deadline: deadline ? toLocalDateString(deadline) : null,
        status,
        ...config,
      },
      cycle?.id,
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
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isEdit ? "Editar Ciclo" : "Novo Ciclo de Avaliação"}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basic" className="space-y-4">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="basic">Dados gerais</TabsTrigger>
            <TabsTrigger value="config">Configuração 360º</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cycle-name">Nome do Ciclo</Label>
              <Input
                id="cycle-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Avaliação Anual 2026"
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
              <Label>Prazo de preenchimento (opcional)</Label>
              <DatePicker value={deadline} onChange={setDeadline} placeholder="Prazo limite" />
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
          </TabsContent>

          <TabsContent value="config">
            <CycleConfigFields
              value={config}
              onChange={(patch) => setConfig((c) => ({ ...c, ...patch }))}
            />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            onClick={submit}
            disabled={submitting || !name.trim() || !startDate || !endDate}
            className="gradient-primary"
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isEdit ? "Salvar" : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
