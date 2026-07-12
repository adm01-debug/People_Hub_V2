import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { CalendarOff, Plus, Ban } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useAbsences,
  requestAbsence,
  cancelAbsence,
  ABSENCE_TYPE_LABEL,
  type AbsenceType,
  type AbsenceStatus,
} from "@/hooks/ponto/useAbsences";
import { toast } from "@/hooks/use-toast";

const STATUS_VARIANTS: Record<AbsenceStatus, { label: string; className: string }> = {
  pendente: { label: "Pendente", className: "bg-amber-500/10 text-amber-600 border-amber-500/30" },
  aprovada: { label: "Aprovada", className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" },
  rejeitada: { label: "Rejeitada", className: "bg-destructive/10 text-destructive border-destructive/30" },
  cancelada: { label: "Cancelada", className: "bg-muted text-muted-foreground border-border" },
};

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Card de ausências: colaborador vê o próprio histórico, solicita novas
 * ausências (férias/atestado/licença/folga/home office) e pode cancelar
 * enquanto pendentes. Aprovação fica sob responsabilidade do gestor.
 */
export function AbsencesCard() {
  const { user } = useAuth();
  const { absences, loading, reload } = useAbsences(user?.id);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<{
    type: AbsenceType;
    startDate: string;
    endDate: string;
    reason: string;
  }>({
    type: "ferias",
    startDate: today(),
    endDate: today(),
    reason: "",
  });

  async function handleSubmit() {
    if (!user) return;
    const res = await requestAbsence({
      userId: user.id,
      type: draft.type,
      startDate: draft.startDate,
      endDate: draft.endDate,
      reason: draft.reason,
    });
    if (res.ok) {
      toast({ title: "Solicitação enviada", description: "Aguarde aprovação do gestor." });
      setDraft({ type: "ferias", startDate: today(), endDate: today(), reason: "" });
      setShowForm(false);
      reload();
    } else {
      toast({ title: "Erro ao solicitar", description: res.error, variant: "destructive" });
    }
  }

  async function handleCancel(id: string) {
    const res = await cancelAbsence(id);
    if (res.ok) {
      toast({ title: "Solicitação cancelada" });
      reload();
    } else {
      toast({ title: "Erro", description: res.error, variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardHeader className="border-b bg-muted/30 flex flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
            <CalendarOff className="w-5 h-5" />
          </div>
          <div>
            <CardTitle>Ausências</CardTitle>
            <CardDescription>
              Férias, atestados e licenças. Períodos aprovados zeram a meta do banco de horas.
            </CardDescription>
          </div>
        </div>
        <Button
          size="sm"
          variant={showForm ? "outline" : "default"}
          onClick={() => setShowForm((v) => !v)}
          className="gap-2"
        >
          <Plus className="w-4 h-4" /> {showForm ? "Fechar" : "Nova ausência"}
        </Button>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        {showForm && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end p-4 border rounded-xl bg-muted/10">
            <div className="space-y-1">
              <Label htmlFor="abs-type">Tipo</Label>
              <NativeSelect
                value={draft.type}
                onValueChange={(v) => setDraft((d) => ({ ...d, type: v as AbsenceType }))}
                options={(Object.keys(ABSENCE_TYPE_LABEL) as AbsenceType[]).map((k) => ({
                  value: k,
                  label: ABSENCE_TYPE_LABEL[k],
                }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="abs-start">Início</Label>
              <Input
                id="abs-start"
                type="date"
                value={draft.startDate}
                onChange={(e) => setDraft((d) => ({ ...d, startDate: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="abs-end">Fim</Label>
              <Input
                id="abs-end"
                type="date"
                min={draft.startDate}
                value={draft.endDate}
                onChange={(e) => setDraft((d) => ({ ...d, endDate: e.target.value }))}
              />
            </div>
            <Button onClick={handleSubmit} className="self-end">Enviar</Button>
            <div className="space-y-1 md:col-span-4">
              <Label htmlFor="abs-reason">Motivo / justificativa</Label>
              <Textarea
                id="abs-reason"
                rows={2}
                maxLength={500}
                placeholder="Descreva brevemente o motivo…"
                value={draft.reason}
                onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))}
              />
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando ausências…</p>
        ) : absences.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhuma ausência registrada.
          </p>
        ) : (
          <ul className="divide-y">
            {absences.map((a) => {
              const badge = STATUS_VARIANTS[a.status];
              const canCancel = a.status === "pendente" && a.userId === user?.id;
              return (
                <li key={a.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">{ABSENCE_TYPE_LABEL[a.type]}</span>
                      <Badge variant="outline" className={badge.className}>{badge.label}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(a.startDate + "T12:00:00").toLocaleDateString("pt-BR")} –{" "}
                      {new Date(a.endDate + "T12:00:00").toLocaleDateString("pt-BR")}
                    </p>
                    {a.reason && (
                      <p className="text-sm mt-2 text-muted-foreground italic">"{a.reason}"</p>
                    )}
                    {a.notes && (
                      <p className="text-xs mt-1 text-muted-foreground">
                        <strong>Resposta:</strong> {a.notes}
                      </p>
                    )}
                  </div>
                  {canCancel && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCancel(a.id)}
                      className="gap-1 text-muted-foreground"
                    >
                      <Ban className="w-4 h-4" /> Cancelar
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
