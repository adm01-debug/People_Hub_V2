import { useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Inbox, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { formatLocalDateBR } from "@/lib/dates";
import {
  MEDICAL_CERTIFICATE_STATUS_CLASS,
  MEDICAL_CERTIFICATE_STATUS_LABEL,
  MEDICAL_CERTIFICATE_TYPE_LABEL,
  type MedicalCertificateStatus,
} from "@/hooks/atestados/types";
import {
  decideMedicalCertificate,
  signCertificateUrl,
  useCertificateQueue,
  type CertificateQueueFilter,
} from "@/hooks/atestados/useMedicalCertificates";


const FILTER_OPTIONS: Array<{ value: CertificateQueueFilter; label: string }> = [
  { value: "pendente", label: "Aguardando decisão" },
  { value: "validado", label: "Validados" },
  { value: "recusado", label: "Recusados" },
  { value: "cancelado", label: "Cancelados" },
  { value: "todos", label: "Todos" },
];

export function ReviewQueue() {
  const [filter, setFilter] = useState<CertificateQueueFilter>("pendente");
  const { items, loading, error, reload } = useCertificateQueue(filter);
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(null);

  async function handleOpen(path: string) {
    const url = await signCertificateUrl(path);
    if (!url) {
      toast({
        title: "Não foi possível abrir o anexo",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function handleDecision(
    id: string,
    decision: Extract<MedicalCertificateStatus, "validado" | "recusado">,
  ) {
    setRowError(null);
    if (decision === "recusado" && !note.trim()) {
      setRowError({ id, message: "Informe o motivo da recusa para avisar o colaborador." });
      return;
    }
    setBusy(id);
    const result = await decideMedicalCertificate(id, decision, decision === "recusado" ? note : undefined);
    setBusy(null);
    if (!result.ok) {
      setRowError({ id, message: result.error ?? "Não foi possível decidir agora." });
      // Alguém já decidiu: traz a situação atualizada em vez de insistir.
      reload();
      return;
    }
    toast({
      title: decision === "validado" ? "Atestado validado" : "Atestado recusado",
      description: "O colaborador foi avisado.",
    });
    setNote("");
    setOpenId(null);
    reload();
  }

  return (
    <Card>
      <CardHeader className="border-b bg-muted/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Inbox className="w-5 h-5 text-primary" /> Fila de atestados
          </CardTitle>
          <CardDescription>
            Confira o documento, a data e os dias informados antes de validar ou recusar.
          </CardDescription>
        </div>
        <div className="w-full sm:w-56">
          <NativeSelect
            value={filter}
            onValueChange={(v) => setFilter(v as CertificateQueueFilter)}
            options={FILTER_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : error ? (
          <div
            className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
            role="alert"
          >
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <CheckCircle2 className="w-8 h-8 mx-auto text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground mt-2">
              {filter === "pendente"
                ? "Nenhum atestado aguardando decisão."
                : "Nenhum atestado nesta situação."}
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((item) => {
              const status = item.status as MedicalCertificateStatus;
              const isOpen = openId === item.id;
              return (
                <li key={item.id} className="py-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm">
                          {item.userName ?? "Colaborador"}
                        </span>
                        <Badge variant="outline" className={MEDICAL_CERTIFICATE_STATUS_CLASS[status]}>
                          {MEDICAL_CERTIFICATE_STATUS_LABEL[status] ?? item.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {MEDICAL_CERTIFICATE_TYPE_LABEL[item.type] ?? item.type} ·{" "}
                        {formatLocalDateBR(item.startDate)} · {item.diasAfastamento} dia(s) de afastamento
                      </p>
                      {(item.cid || item.medicoNome) && (
                        <p className="text-xs text-muted-foreground">
                          {item.cid ? `CID ${item.cid}` : ""}
                          {item.cid && item.medicoNome ? " · " : ""}
                          {item.medicoNome ?? ""}
                          {item.medicoCrm ? ` (CRM ${item.medicoCrm})` : ""}
                        </p>
                      )}
                      {item.observacao && (
                        <p className="text-sm mt-2 text-muted-foreground italic">
                          "{item.observacao}"
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() => handleOpen(item.anexoPath)}
                    >
                      <FileText className="w-4 h-4" /> Anexo
                    </Button>
                  </div>

                  {status === "pendente" && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="gap-1"
                          disabled={busy === item.id}
                          onClick={() => handleDecision(item.id, "validado")}
                        >
                          {busy === item.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          Validar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          onClick={() => setOpenId(isOpen ? null : item.id)}
                        >
                          <XCircle className="w-4 h-4" /> Recusar
                        </Button>
                      </div>
                      {isOpen && (
                        <div className="space-y-2 rounded-lg border p-3">
                          <Textarea
                            rows={2}
                            maxLength={500}
                            aria-label="Motivo da recusa"
                            placeholder="Motivo da recusa (o colaborador vê este texto)…"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={busy === item.id}
                            onClick={() => handleDecision(item.id, "recusado")}
                          >
                            Confirmar recusa
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {item.observacaoRh && (
                    <p className="text-xs text-muted-foreground">
                      <strong>Motivo registrado:</strong> {item.observacaoRh}
                    </p>
                  )}

                  {rowError?.id === item.id && (
                    <p className="text-xs text-destructive flex items-center gap-1" role="alert">
                      <AlertCircle className="w-3 h-3" /> {rowError.message}
                    </p>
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
