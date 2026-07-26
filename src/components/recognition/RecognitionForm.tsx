import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Slider } from "@/components/ui/slider";
import type {
  CompanyValue,
  PersonOption,
  RecognitionInput,
  RecognitionVisibility,
} from "@/hooks/useRecognition";

export interface RecognitionFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  people: PersonOption[];
  values: CompanyValue[];
  currentUserId: string;
  onSubmit: (input: RecognitionInput) => Promise<boolean>;
}

const MAX_MESSAGE = 2000;

/** Diálogo para enviar um reconhecimento público ou privado. */
export function RecognitionForm({
  open,
  onOpenChange,
  people,
  values,
  currentUserId,
  onSubmit,
}: RecognitionFormProps) {
  const [receiverId, setReceiverId] = useState("");
  const [valueId, setValueId] = useState("");
  const [message, setMessage] = useState("");
  const [points, setPoints] = useState(10);
  const [visibility, setVisibility] = useState<RecognitionVisibility>("public");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setReceiverId("");
    setValueId("");
    setMessage("");
    setPoints(10);
    setVisibility("public");
  };

  const canSubmit =
    receiverId !== "" && message.trim().length >= 3 && !saving;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    const ok = await onSubmit({
      receiver_id: receiverId,
      value_id: valueId || null,
      message,
      points,
      visibility,
    });
    setSaving(false);
    if (ok) {
      reset();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reconhecer uma pessoa</DialogTitle>
          <DialogDescription>
            Registre um elogio associado a um valor da empresa.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rec-receiver">Quem você quer reconhecer?</Label>
            <NativeSelect
              id="rec-receiver"
              value={receiverId}
              onValueChange={setReceiverId}
              placeholder="Selecione uma pessoa"
              options={people
                .filter((p) => p.id !== currentUserId)
                .map((p) => ({ value: p.id, label: p.full_name }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rec-value">Valor da empresa</Label>
            <NativeSelect
              id="rec-value"
              value={valueId}
              onValueChange={setValueId}
              placeholder="Sem valor específico"
              options={values
                .filter((v) => v.is_active)
                .map((v) => ({ value: v.id, label: v.name }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rec-message">Mensagem</Label>
            <Textarea
              id="rec-message"
              value={message}
              maxLength={MAX_MESSAGE}
              rows={4}
              placeholder="Conte o que essa pessoa fez de especial…"
              onChange={(e) => setMessage(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {message.trim().length}/{MAX_MESSAGE} caracteres
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rec-points">Pontos: {points}</Label>
            <Slider
              id="rec-points"
              value={[points]}
              min={0}
              max={100}
              step={5}
              onValueChange={(v) => setPoints(v[0] ?? 0)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rec-visibility">Visibilidade</Label>
            <NativeSelect
              id="rec-visibility"
              value={visibility}
              onValueChange={(v) => setVisibility(v as RecognitionVisibility)}
              options={[
                { value: "public", label: "Público — aparece no mural" },
                { value: "private", label: "Privado — só entre vocês" },
              ]}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            {saving ? "Enviando…" : "Enviar reconhecimento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
