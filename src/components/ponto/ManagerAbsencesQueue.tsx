import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarClock, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { ABSENCE_TYPE_LABEL, reviewAbsence } from "@/hooks/ponto/useAbsences";
import {
  useManagerAbsences,
  type ManagerAbsenceFilter,
} from "@/hooks/ponto/useManagerAbsences";

const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  aprovada: "Aprovada",
  rejeitada: "Rejeitada",
  cancelada: "Cancelada",
};

function daysBetween(startISO: string, endISO: string): number {
  const s = new Date(startISO + "T00:00:00").getTime();
  const e = new Date(endISO + "T00:00:00").getTime();
  return Math.round((e - s) / 86_400_000) + 1;
}

export function ManagerAbsencesQueue() {
  const [status, setStatus] = useState<ManagerAbsenceFilter>("pendente");
  const { items, loading, error, reload } = useManagerAbsences(status);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleReview = async (id: string, decision: "aprovada" | "rejeitada") => {
    setPendingId(id);
    const res = await reviewAbsence(id, decision, notesById[id]?.trim() || undefined);
    setPendingId(null);
    if (!res.ok) {
      toast({
        title: "Erro ao registrar decisão",
        description: res.error ?? "Tente novamente.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: decision === "aprovada" ? "Ausência aprovada" : "Ausência rejeitada",
      description: "A decisão foi registrada e refletida no banco de horas.",
    });
    setNotesById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    reload();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-primary" aria-hidden="true" />
            Aprovações de ausências
          </CardTitle>
          <CardDescription>
            Analise férias, atestados e demais solicitações da equipe. Ausências aprovadas
            zeram automaticamente a meta do banco de horas nos dias cobertos.
          </CardDescription>
        </div>
        <div className="w-full md:w-56">
          <label htmlFor="mgr-abs-status" className="sr-only">
            Filtrar por status
          </label>
          <NativeSelect
            id="mgr-abs-status"
            value={status}
            onValueChange={(v) => setStatus(v as ManagerAbsenceFilter)}
            options={[
              { value: "pendente", label: "Pendentes" },
              { value: "aprovada", label: "Aprovadas" },
              { value: "rejeitada", label: "Rejeitadas" },
              { value: "all", label: "Todas" },
            ]}
          />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3" aria-live="polite">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 text-sm text-destructive" role="alert">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhuma solicitação{" "}
            {status === "all" ? "" : STATUS_LABEL[status]?.toLowerCase()} no momento.
          </p>
        ) : (
          <ul className="space-y-4">
            {items.map((a) => {
              const isBusy = pendingId === a.id;
              const dias = daysBetween(a.startDate, a.endDate);
              return (
                <li key={a.id} className="border rounded-lg p-4 bg-card space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">
                        {a.requesterName ?? "Colaborador"}
                        {a.requesterEmail ? (
                          <span className="ml-2 text-xs text-muted-foreground font-normal">
                            {a.requesterEmail}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ABSENCE_TYPE_LABEL[a.type]} —{" "}
                        {format(new Date(a.startDate + "T00:00:00"), "dd/MM/yyyy", {
                          locale: ptBR,
                        })}{" "}
                        até{" "}
                        {format(new Date(a.endDate + "T00:00:00"), "dd/MM/yyyy", {
                          locale: ptBR,
                        })}{" "}
                        · {dias} {dias === 1 ? "dia" : "dias"}
                      </p>
                    </div>
                    <Badge
                      variant={
                        a.status === "aprovada"
                          ? "default"
                          : a.status === "rejeitada" || a.status === "cancelada"
                          ? "destructive"
                          : "secondary"
                      }
                      className="w-fit"
                    >
                      {STATUS_LABEL[a.status] ?? a.status}
                    </Badge>
                  </div>

                  {a.reason ? (
                    <div className="rounded-md bg-muted/40 p-3 text-sm border border-border/50">
                      <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                        Justificativa
                      </p>
                      <p className="whitespace-pre-wrap break-words">{a.reason}</p>
                    </div>
                  ) : null}

                  {a.status === "pendente" ? (
                    <>
                      <div className="space-y-1">
                        <label
                          htmlFor={`abs-notes-${a.id}`}
                          className="text-xs font-semibold text-muted-foreground"
                        >
                          Observações do gestor (opcional)
                        </label>
                        <Textarea
                          id={`abs-notes-${a.id}`}
                          rows={2}
                          maxLength={500}
                          placeholder="Adicione um comentário sobre a decisão"
                          value={notesById[a.id] ?? ""}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [a.id]: e.target.value }))
                          }
                          disabled={isBusy}
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleReview(a.id, "aprovada")}
                          disabled={isBusy}
                          aria-label={`Aprovar ausência de ${a.requesterName ?? "colaborador"}`}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" aria-hidden="true" />
                          {isBusy ? "Processando..." : "Aprovar"}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="flex-1"
                          onClick={() => handleReview(a.id, "rejeitada")}
                          disabled={isBusy}
                          aria-label={`Rejeitar ausência de ${a.requesterName ?? "colaborador"}`}
                        >
                          <XCircle className="w-4 h-4 mr-2" aria-hidden="true" />
                          {isBusy ? "Processando..." : "Rejeitar"}
                        </Button>
                      </div>
                    </>
                  ) : a.notes ? (
                    <div className="rounded-md border p-3 text-xs">
                      <span className="font-semibold text-muted-foreground">
                        Observação da revisão:{" "}
                      </span>
                      <span className="whitespace-pre-wrap">{a.notes}</span>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
