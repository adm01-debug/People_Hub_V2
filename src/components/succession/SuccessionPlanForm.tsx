import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { CRITICALITY_OPTIONS, RISK_OPTIONS } from "./labels";
import {
  SUCCESSION_TEXT_LIMIT_MESSAGE,
  SUCCESSION_TEXT_MAX,
  type Criticality,
  type PersonOption,
  type RiskLevel,
  type SuccessionPlan,
  type SuccessionPlanInput,
} from "@/hooks/useSuccession";

interface Props {
  plan?: SuccessionPlan | null;
  people: PersonOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (input: SuccessionPlanInput, id?: string) => Promise<boolean>;
}

/** Criação/edição de um plano de sucessão para um cargo-chave. */
export function SuccessionPlanForm({ plan, people, open, onOpenChange, onSave }: Props) {
  const [title, setTitle] = useState("");
  const [incumbentId, setIncumbentId] = useState("");
  const [department, setDepartment] = useState("");
  const [criticality, setCriticality] = useState<Criticality>("medium");
  const [risk, setRisk] = useState<RiskLevel>("low");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [tooLong, setTooLong] = useState<{ title?: boolean; department?: boolean; notes?: boolean }>({});

  useEffect(() => {
    if (!open) return;
    setTitle(plan?.position_title ?? "");
    setIncumbentId(plan?.incumbent_id ?? "");
    setDepartment(plan?.department ?? "");
    setCriticality(plan?.criticality ?? "medium");
    setRisk(plan?.incumbent_risk ?? "low");
    setNotes(plan?.notes ?? "");
    setTooLong({});
  }, [open, plan]);

  const handleSave = async () => {
    if (saving || !title.trim()) return;
    const invalid = {
      title: title.trim().length > SUCCESSION_TEXT_MAX,
      department: department.trim().length > SUCCESSION_TEXT_MAX,
      notes: notes.trim().length > SUCCESSION_TEXT_MAX,
    };
    if (invalid.title || invalid.department || invalid.notes) {
      setTooLong(invalid);
      return;
    }
    setTooLong({});
    setSaving(true);
    try {
      const ok = await onSave(
        {
          position_title: title.trim(),
          incumbent_id: incumbentId || null,
          department: department.trim() || null,
          criticality,
          incumbent_risk: risk,
          notes: notes.trim() || null,
        },
        plan?.id,
      );
      if (ok) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{plan ? "Editar cargo-chave" : "Novo cargo-chave"}</DialogTitle>
          <DialogDescription>
            Mapeie posições críticas e o risco de sucessão associado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sp-title">Cargo</Label>
            <Input
              id="sp-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setTooLong((prev) => ({ ...prev, title: false }));
              }}
              placeholder="Ex.: Head de Engenharia"
              maxLength={SUCCESSION_TEXT_MAX}
              aria-required="true"
              aria-invalid={!title.trim() || Boolean(tooLong.title)}
              aria-describedby="sp-title-help"
            />
            <p id="sp-title-help" role={tooLong.title ? "alert" : undefined} className={!title.trim() || tooLong.title ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {tooLong.title
                ? SUCCESSION_TEXT_LIMIT_MESSAGE
                : !title.trim()
                  ? "Informe o cargo para salvar."
                  : `${title.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-incumbent">Ocupante atual</Label>
            <NativeSelect
              id="sp-incumbent"
              value={incumbentId}
              onValueChange={setIncumbentId}
              placeholder="Sem ocupante definido"
              options={people.map((p) => ({ value: p.id, label: p.full_name }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-dept">Área</Label>
            <Input
              id="sp-dept"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setTooLong((prev) => ({ ...prev, department: false }));
              }}
              placeholder="Ex.: Tecnologia"
              maxLength={SUCCESSION_TEXT_MAX}
              aria-invalid={tooLong.department || undefined}
              aria-describedby={tooLong.department ? "sp-dept-error" : "sp-dept-help"}
            />
            <p
              id={tooLong.department ? "sp-dept-error" : "sp-dept-help"}
              role={tooLong.department ? "alert" : undefined}
              className={tooLong.department ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
            >
              {tooLong.department
                ? SUCCESSION_TEXT_LIMIT_MESSAGE
                : `${department.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sp-crit">Criticidade</Label>
              <NativeSelect
                id="sp-crit"
                value={criticality}
                onValueChange={(v) => setCriticality(v as Criticality)}
                options={CRITICALITY_OPTIONS}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sp-risk">Risco de saída</Label>
              <NativeSelect
                id="sp-risk"
                value={risk}
                onValueChange={(v) => setRisk(v as RiskLevel)}
                options={RISK_OPTIONS}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-notes">Observações</Label>
            <Textarea
              id="sp-notes"
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setTooLong((prev) => ({ ...prev, notes: false }));
              }}
              placeholder="Contexto do cargo, plano de contingência…"
              maxLength={SUCCESSION_TEXT_MAX}
              aria-invalid={tooLong.notes || undefined}
              aria-describedby={tooLong.notes ? "sp-notes-error" : "sp-notes-help"}
            />
            <p
              id={tooLong.notes ? "sp-notes-error" : "sp-notes-help"}
              role={tooLong.notes ? "alert" : undefined}
              className={tooLong.notes ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
            >
              {tooLong.notes
                ? SUCCESSION_TEXT_LIMIT_MESSAGE
                : `${notes.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || !title.trim()}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
