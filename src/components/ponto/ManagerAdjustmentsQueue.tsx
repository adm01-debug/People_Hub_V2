import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, XCircle, Users, AlertCircle } from "lucide-react";
import { useManagerAdjustments, adjustmentTypeLabel } from "@/hooks/ponto/useTimeAdjustments";
import { toast } from "@/hooks/use-toast";

type StatusFilter = "pending" | "approved" | "rejected" | "all";

export function ManagerAdjustmentsQueue() {
  const [status, setStatus] = useState<StatusFilter>("pending");
  const { queue, isLoading, isError, reviewAdjustment, isReviewing } = useManagerAdjustments(status);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleReview = async (id: string, decision: "approved" | "rejected") => {
    setPendingId(id);
    try {
      await reviewAdjustment({
        id,
        status: decision,
        review_notes: notesById[id]?.trim() || null,
      });
      toast({
        title: decision === "approved" ? "Ajuste aprovado" : "Ajuste rejeitado",
        description: "A decisão foi registrada e o colaborador será notificado.",
      });
      setNotesById((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch (err) {
      toast({
        title: "Erro ao registrar decisão",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setPendingId(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" aria-hidden="true" /> Aprovações da Equipe
          </CardTitle>
          <CardDescription>Analise e decida sobre os ajustes solicitados pelo seu time.</CardDescription>
        </div>
        <div className="w-full md:w-56">
          <label htmlFor="mgr-status-filter" className="sr-only">
            Filtrar por status
          </label>
          <NativeSelect
            id="mgr-status-filter"
            value={status}
            onValueChange={(v) => setStatus(v as StatusFilter)}
            options={[
              { value: "pending", label: "Pendentes" },
              { value: "approved", label: "Aprovados" },
              { value: "rejected", label: "Rejeitados" },
              { value: "all", label: "Todos" },
            ]}
          />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3" aria-live="polite">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex items-center gap-2 text-sm text-destructive" role="alert">
            <AlertCircle className="w-4 h-4" /> Falha ao carregar a fila. Tente novamente.
          </div>
        ) : queue.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum ajuste {status === "pending" ? "pendente" : status === "all" ? "" : status === "approved" ? "aprovado" : "rejeitado"} no momento.
          </p>
        ) : (
          <ul className="space-y-4">
            {queue.map((adj) => {
              const isBusy = pendingId === adj.id && isReviewing;
              return (
                <li
                  key={adj.id}
                  className="border rounded-lg p-4 bg-card space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">
                        {adj.requester_name ?? "Colaborador"}
                        {adj.requester_email ? (
                          <span className="ml-2 text-xs text-muted-foreground font-normal">
                            {adj.requester_email}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {adjustmentTypeLabel(adj.requested_type)} —{" "}
                        {format(new Date(adj.requested_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </p>
                    </div>
                    <Badge
                      variant={
                        adj.status === "approved"
                          ? "default"
                          : adj.status === "rejected"
                          ? "destructive"
                          : "secondary"
                      }
                      className="w-fit"
                    >
                      {adj.status === "pending" ? "Pendente" : adj.status === "approved" ? "Aprovado" : "Rejeitado"}
                    </Badge>
                  </div>

                  <div className="rounded-md bg-muted/40 p-3 text-sm border border-border/50">
                    <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">Justificativa</p>
                    <p className="whitespace-pre-wrap break-words">{adj.reason}</p>
                  </div>

                  {adj.status === "pending" ? (
                    <>
                      <div className="space-y-1">
                        <label htmlFor={`notes-${adj.id}`} className="text-xs font-semibold text-muted-foreground">
                          Observações do gestor (opcional)
                        </label>
                        <Textarea
                          id={`notes-${adj.id}`}
                          rows={2}
                          maxLength={500}
                          placeholder="Adicione um comentário sobre a decisão"
                          value={notesById[adj.id] ?? ""}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [adj.id]: e.target.value }))
                          }
                          disabled={isBusy}
                        />
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleReview(adj.id, "approved")}
                          disabled={isBusy}
                          aria-label={`Aprovar ajuste de ${adj.requester_name ?? "colaborador"}`}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" aria-hidden="true" />
                          {isBusy ? "Processando..." : "Aprovar"}
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="flex-1"
                          onClick={() => handleReview(adj.id, "rejected")}
                          disabled={isBusy}
                          aria-label={`Rejeitar ajuste de ${adj.requester_name ?? "colaborador"}`}
                        >
                          <XCircle className="w-4 h-4 mr-2" aria-hidden="true" />
                          {isBusy ? "Processando..." : "Rejeitar"}
                        </Button>
                      </div>
                    </>
                  ) : adj.review_notes ? (
                    <div className="rounded-md border p-3 text-xs">
                      <span className="font-semibold text-muted-foreground">Observação da revisão: </span>
                      <span className="whitespace-pre-wrap">{adj.review_notes}</span>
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
