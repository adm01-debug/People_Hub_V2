import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useObjectiveMutations } from "@/hooks/useObjectiveMutations";

const metricOptions = [
  { value: "number", label: "Número" },
  { value: "percent", label: "%" },
  { value: "currency", label: "R$" },
];

export function KeyResultForm({ objectiveId, trigger }: { objectiveId: string; trigger: React.ReactNode }) {
  const { createKeyResult } = useObjectiveMutations();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState("number");
  const [start, setStart] = useState("0");
  const [target, setTarget] = useState("100");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    await createKeyResult({
      objective_id: objectiveId,
      title,
      metric,
      start_value: Number(start) || 0,
      target_value: Number(target) || 0,
      current_value: Number(start) || 0,
    });
    setSaving(false);
    setTitle(""); setStart("0"); setTarget("100");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo Key Result</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="kr-title">Título *</Label>
            <Input id="kr-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Fechar 50 contratos" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="kr-metric">Métrica</Label>
              <NativeSelect
                id="kr-metric"
                value={metric}
                onValueChange={setMetric}
                options={metricOptions}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kr-start">Início</Label>
              <Input id="kr-start" type="number" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="kr-target">Meta</Label>
              <Input id="kr-target" type="number" value={target} onChange={(e) => setTarget(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={submit} disabled={saving || !title.trim()}>Criar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
