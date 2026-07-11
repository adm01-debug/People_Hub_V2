import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { toast } from "@/hooks/use-toast";
import {
  useTimeAdjustments,
  type AdjustmentType,
} from "@/hooks/ponto/useTimeAdjustments";
import { Loader2 } from "lucide-react";

const schema = z.object({
  date: z.string().min(1, "Informe a data"),
  time: z.string().min(1, "Informe o horário"),
  type: z.enum(["check_in", "break_start", "break_end", "check_out"]),
  reason: z
    .string()
    .trim()
    .min(10, "Descreva a justificativa (mínimo 10 caracteres)")
    .max(500, "Máximo 500 caracteres"),
});

const TYPE_OPTIONS: Array<{ value: AdjustmentType; label: string }> = [
  { value: "check_in", label: "Entrada" },
  { value: "break_start", label: "Início do intervalo" },
  { value: "break_end", label: "Fim do intervalo" },
  { value: "check_out", label: "Saída" },
];

export function NewAdjustmentDialog({ trigger }: { trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [type, setType] = useState<AdjustmentType>("check_in");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { createAdjustment, isCreating } = useTimeAdjustments();

  const reset = () => {
    setDate("");
    setTime("");
    setType("check_in");
    setReason("");
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ date, time, type, reason });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setErrors(Object.fromEntries(Object.entries(flat).map(([k, v]) => [k, v?.[0] ?? ""])));
      return;
    }
    setErrors({});
    try {
      // Constrói ISO no fuso local para preservar o instante escolhido pelo usuário.
      const [y, m, d] = parsed.data.date.split("-").map(Number);
      const [hh, mm] = parsed.data.time.split(":").map(Number);
      const requestedAt = new Date(y, (m ?? 1) - 1, d, hh ?? 0, mm ?? 0, 0, 0).toISOString();
      await createAdjustment({
        requested_at: requestedAt,
        requested_type: parsed.data.type,
        reason: parsed.data.reason,
      });
      toast({ title: "Solicitação enviada", description: "Seu gestor foi notificado." });
      reset();
      setOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      toast({ title: "Erro ao enviar solicitação", description: message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        {trigger ?? <Button className="w-full">Nova Solicitação</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Solicitar ajuste de ponto</DialogTitle>
          <DialogDescription>
            Preencha os dados do registro que precisa ser corrigido. Seu gestor receberá a solicitação.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="adj-date">Data</Label>
              <Input
                id="adj-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                max={new Date().toISOString().slice(0, 10)}
                required
              />
              {errors.date && <p className="text-xs text-destructive">{errors.date}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="adj-time">Horário</Label>
              <Input
                id="adj-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
              />
              {errors.time && <p className="text-xs text-destructive">{errors.time}</p>}
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="adj-type">Tipo de registro</Label>
            <NativeSelect
              id="adj-type"
              value={type}
              onChange={(e) => setType(e.target.value as AdjustmentType)}
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label htmlFor="adj-reason">Justificativa</Label>
            <Textarea
              id="adj-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Esqueci de bater ponto ao chegar."
              rows={4}
              maxLength={500}
              required
            />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isCreating}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enviando...</>
              ) : (
                "Enviar solicitação"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
