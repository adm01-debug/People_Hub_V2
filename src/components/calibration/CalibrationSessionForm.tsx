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
import { useAuth } from "@/hooks/useAuth";
import type { CalibrationSession, CalibrationSessionInput } from "@/hooks/useCalibration";

interface Props {
  cycleId: string;
  session?: CalibrationSession | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (input: CalibrationSessionInput, id?: string) => Promise<boolean>;
}

/** Criação/edição de uma sessão de calibração do comitê. */
export function CalibrationSessionForm({
  cycleId,
  session,
  open,
  onOpenChange,
  onSave,
}: Props) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [department, setDepartment] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(session?.name ?? "");
    setDepartment(session?.department ?? "");
    setScheduledAt(session?.scheduled_at ? session.scheduled_at.slice(0, 16) : "");
    setNotes(session?.notes ?? "");
  }, [open, session]);

  const handleSave = async () => {
    if (!user || !name.trim()) return;
    setSaving(true);
    const ok = await onSave(
      {
        cycle_id: cycleId,
        name: name.trim(),
        description: null,
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
        status: session?.status ?? "draft",
        facilitator_id: session?.facilitator_id ?? user.id,
        department: department.trim() || null,
        notes: notes.trim() || null,
      },
      session?.id,
    );
    setSaving(false);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{session ? "Editar sessão" : "Nova sessão de calibração"}</DialogTitle>
          <DialogDescription>
            Defina o comitê que revisará as notas consolidadas do ciclo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="cs-name">Nome</Label>
            <Input
              id="cs-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Calibração Engenharia Q1"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs-dept">Área (opcional)</Label>
            <Input
              id="cs-dept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Ex.: Engenharia"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs-date">Data prevista</Label>
            <Input
              id="cs-date"
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs-notes">Observações</Label>
            <Textarea
              id="cs-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pauta, critérios e combinados do comitê…"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || !name.trim()}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
