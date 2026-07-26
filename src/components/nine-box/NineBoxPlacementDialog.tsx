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
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import type { BoxIndex, NineBoxConfig, NineBoxPerson, PlacementInput } from "@/hooks/useNineBox";

interface Props {
  cycleId: string;
  person: NineBoxPerson | null;
  config: NineBoxConfig | null;
  canEdit: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (input: PlacementInput) => Promise<boolean>;
  onClear: (cycleId: string, userId: string) => Promise<boolean>;
}

const BOX_OPTIONS = [
  { value: "1", label: "1 — Baixo" },
  { value: "2", label: "2 — Médio" },
  { value: "3", label: "3 — Alto" },
];

const toBox = (v: string): BoxIndex => (Number(v) === 3 ? 3 : Number(v) === 2 ? 2 : 1);

/** Diálogo de posicionamento manual do comitê para um colaborador. */
export function NineBoxPlacementDialog({
  cycleId,
  person,
  config,
  canEdit,
  open,
  onOpenChange,
  onSave,
  onClear,
}: Props) {
  const [perfBox, setPerfBox] = useState("2");
  const [potBox, setPotBox] = useState("2");
  const [potScore, setPotScore] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!person) return;
    setPerfBox(String(person.finalPerfBox ?? person.suggestedPerfBox ?? 2));
    setPotBox(String(person.finalPotBox ?? person.suggestedPotBox ?? 2));
    setPotScore(person.potScore !== null ? String(person.potScore) : "");
    setNotes(person.notes ?? "");
  }, [person]);

  if (!person) return null;

  const handleSave = async () => {
    setSaving(true);
    const parsedPot = potScore.trim() === "" ? null : Number(potScore);
    const ok = await onSave({
      cycleId,
      userId: person.userId,
      configId: config?.id ?? person.configId,
      perfBox: toBox(perfBox),
      potBox: toBox(potBox),
      perfScore: person.perfScore,
      potScore: parsedPot !== null && Number.isFinite(parsedPot) ? parsedPot : null,
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{person.fullName}</DialogTitle>
          <DialogDescription>
            {person.jobTitle ?? "Sem cargo"}
            {person.department ? ` · ${person.department}` : ""} · Nota consolidada:{" "}
            {person.perfScore !== null ? person.perfScore.toFixed(2) : "—"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="nb-perf">{config?.perf_axis_label ?? "Desempenho"}</Label>
              <NativeSelect
                id="nb-perf"
                value={perfBox}
                onChange={(e) => setPerfBox(e.target.value)}
                disabled={!canEdit}
              >
                {BOX_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nb-pot">{config?.pot_axis_label ?? "Potencial"}</Label>
              <NativeSelect
                id="nb-pot"
                value={potBox}
                onChange={(e) => setPotBox(e.target.value)}
                disabled={!canEdit}
              >
                {BOX_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nb-potscore">Nota de potencial (opcional)</Label>
            <Input
              id="nb-potscore"
              type="number"
              step="0.1"
              min={0}
              max={10}
              value={potScore}
              onChange={(e) => setPotScore(e.target.value)}
              disabled={!canEdit}
              placeholder="Ex.: 4.2"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nb-notes">Justificativa do comitê</Label>
            <Textarea
              id="nb-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={!canEdit}
              placeholder="Contexto que sustenta o posicionamento…"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {canEdit && person.finalPerfBox !== null && (
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={async () => {
                const ok = await onClear(cycleId, person.userId);
                if (ok) onOpenChange(false);
              }}
            >
              Voltar ao automático
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
            {canEdit && (
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Salvando…" : "Salvar"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
