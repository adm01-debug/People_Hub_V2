import { useMemo, useRef, useState } from "react";
import { AlertCircle, Ban, Camera, CheckCircle2, FileText, Loader2, Send, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { formatLocalDateBR, toLocalDateString } from "@/lib/dates";
import {
  MEDICAL_CERTIFICATE_ACCEPT,
  MEDICAL_CERTIFICATE_MAX_DAYS,
  MEDICAL_CERTIFICATE_STATUS_CLASS,
  MEDICAL_CERTIFICATE_STATUS_LABEL,
  MEDICAL_CERTIFICATE_TYPES,
  MEDICAL_CERTIFICATE_TYPE_LABEL,
  validateMedicalCertificateFile,
  type MedicalCertificateStatus,
  type MedicalCertificateType,
} from "@/hooks/atestados/types";
import {
  cancelMedicalCertificate,
  signCertificateUrl,
  submitMedicalCertificate,
  useMyMedicalCertificates,
} from "@/hooks/atestados/useMedicalCertificates";

function today(): string {
  return toLocalDateString(new Date());
}

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function SubmitCertificateForm({ onSubmitted }: { onSubmitted: () => void }) {
  const { user } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [tipo, setTipo] = useState<MedicalCertificateType>("medico");
  const [dataInicial, setDataInicial] = useState(today());
  const [dias, setDias] = useState("1");
  const [cid, setCid] = useState("");
  const [medicoNome, setMedicoNome] = useState("");
  const [medicoCrm, setMedicoCrm] = useState("");
  const [observacao, setObservacao] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // Uma chave por tentativa: dois toques no mesmo envio não criam dois registros.
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0] ?? null;
    if (!chosen) {
      setFile(null);
      return;
    }
    const reason = validateMedicalCertificateFile(chosen);
    if (reason) {
      setFile(null);
      setFileError(reason);
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setFileError(null);
    setFile(chosen);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    setFormError(null);

    if (!user) {
      setFormError("Sessão expirada. Entre novamente para enviar o atestado.");
      return;
    }
    const diasNumero = Number(dias);
    if (!dataInicial) {
      setFormError("Informe o primeiro dia do afastamento.");
      return;
    }
    if (!Number.isInteger(diasNumero) || diasNumero < 1 || diasNumero > MEDICAL_CERTIFICATE_MAX_DAYS) {
      setFormError(`Informe de 1 a ${MEDICAL_CERTIFICATE_MAX_DAYS} dias de afastamento.`);
      return;
    }
    if (!file) {
      setFormError("Anexe a foto ou o PDF do atestado.");
      return;
    }

    setSending(true);
    const result = await submitMedicalCertificate(
      user.id,
      {
        type: tipo,
        startDate: dataInicial,
        diasAfastamento: diasNumero,
        cid,
        medicoNome,
        medicoCrm,
        observacao,
        anexoPath: "",
        idempotencyKey,
      },
      file,
    );
    setSending(false);

    if (!result.ok) {
      setFormError(result.error ?? "Não foi possível enviar o atestado.");
      toast({ title: "Atestado não enviado", description: result.error, variant: "destructive" });
      return;
    }

    toast({
      title: "Atestado enviado",
      description: "O DP e seu gestor foram avisados e vão validar o documento.",
    });
    setTipo("medico");
    setDataInicial(today());
    setDias("1");
    setCid("");
    setMedicoNome("");
    setMedicoCrm("");
    setObservacao("");
    setFile(null);
    setFileError(null);
    setIdempotencyKey(newIdempotencyKey());
    if (fileInput.current) fileInput.current.value = "";
    onSubmitted();
  }

  return (
    <Card>
      <CardHeader className="border-b bg-muted/30">
        <CardTitle className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-primary" /> Enviar atestado
        </CardTitle>
        <CardDescription>
          Fotografe o atestado e envie agora. O documento fica visível apenas para você, para o
          DP e para o seu gestor.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1">
            <Label htmlFor="mc-tipo">Tipo</Label>
            <NativeSelect
              value={tipo}
              onValueChange={(v) => setTipo(v as MedicalCertificateType)}
              options={MEDICAL_CERTIFICATE_TYPES.map((t) => ({
                value: t,
                label: MEDICAL_CERTIFICATE_TYPE_LABEL[t],
              }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="mc-inicio">Primeiro dia</Label>
              <Input
                id="mc-inicio"
                type="date"
                value={dataInicial}
                onChange={(e) => setDataInicial(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="mc-dias">Dias de afastamento</Label>
              <Input
                id="mc-dias"
                type="number"
                inputMode="numeric"
                min={1}
                max={MEDICAL_CERTIFICATE_MAX_DAYS}
                value={dias}
                onChange={(e) => setDias(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="mc-file">Foto ou PDF do atestado</Label>
            <Input
              id="mc-file"
              ref={fileInput}
              type="file"
              accept={MEDICAL_CERTIFICATE_ACCEPT}
              capture="environment"
              aria-describedby="mc-file-help"
              onChange={handleFileChange}
            />
            <p id="mc-file-help" className="text-xs text-muted-foreground">
              JPG, PNG, WEBP ou PDF, até 5 MB.
            </p>
            {file && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" /> {file.name} ({(file.size / 1024).toFixed(0)} KB)
              </p>
            )}
            {fileError && (
              <p className="text-xs text-destructive flex items-center gap-1" role="alert">
                <AlertCircle className="w-3 h-3" /> {fileError}
              </p>
            )}
          </div>

          <details className="rounded-lg border p-3">
            <summary className="text-sm cursor-pointer">Dados do documento (opcional)</summary>
            <div className="grid grid-cols-2 gap-3 pt-3">
              <div className="space-y-1">
                <Label htmlFor="mc-cid">CID</Label>
                <Input
                  id="mc-cid"
                  maxLength={10}
                  value={cid}
                  onChange={(e) => setCid(e.target.value.toUpperCase())}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="mc-crm">CRM</Label>
                <Input
                  id="mc-crm"
                  maxLength={40}
                  value={medicoCrm}
                  onChange={(e) => setMedicoCrm(e.target.value)}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor="mc-medico">Médico / profissional</Label>
                <Input
                  id="mc-medico"
                  maxLength={120}
                  value={medicoNome}
                  onChange={(e) => setMedicoNome(e.target.value)}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor="mc-obs">Observação para o DP</Label>
                <Textarea
                  id="mc-obs"
                  rows={2}
                  maxLength={500}
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                />
              </div>
            </div>
          </details>

          {formError && (
            <div
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Button type="submit" disabled={sending} className="w-full gap-2 h-11">
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {sending ? "Enviando…" : formError ? "Enviar novamente" : "Enviar atestado"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function MyCertificatesList() {
  const { user } = useAuth();
  const { items, loading, error, reload } = useMyMedicalCertificates(user?.id);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleCancel(id: string) {
    setBusyId(id);
    const result = await cancelMedicalCertificate(id);
    setBusyId(null);
    if (!result.ok) {
      toast({ title: "Não foi possível cancelar", description: result.error, variant: "destructive" });
      reload();
      return;
    }
    toast({ title: "Atestado cancelado" });
    reload();
  }

  async function handleOpen(path: string) {
    const url = await signCertificateUrl(path);
    if (!url) {
      toast({
        title: "Não foi possível abrir o arquivo",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        <AlertCircle className="w-4 h-4" /> {error}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <CheckCircle2 className="w-8 h-8 mx-auto text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground mt-2">
          Você ainda não enviou nenhum atestado.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y rounded-lg border">
      {items.map((item) => {
        const status = item.status as MedicalCertificateStatus;
        return (
          <li key={item.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">
                    {MEDICAL_CERTIFICATE_TYPE_LABEL[item.type] ?? item.type}
                  </span>
                  <Badge variant="outline" className={MEDICAL_CERTIFICATE_STATUS_CLASS[status]}>
                    {MEDICAL_CERTIFICATE_STATUS_LABEL[status] ?? item.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatLocalDateBR(item.startDate)} · {item.diasAfastamento} dia(s) · enviado em{" "}
                  {formatLocalDateBR(item.createdAt)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1 shrink-0"
                onClick={() => handleOpen(item.anexoPath)}
              >
                <Upload className="w-4 h-4 rotate-180" /> Ver
              </Button>
            </div>
            {item.observacaoRh && (
              <p className="text-xs text-muted-foreground">
                <strong>Resposta do DP:</strong> {item.observacaoRh}
              </p>
            )}
            {status === "pendente" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1 text-muted-foreground px-0"
                disabled={busyId === item.id}
                onClick={() => handleCancel(item.id)}
              >
                {busyId === item.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Ban className="w-4 h-4" />
                )}
                Cancelar envio
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Autosserviço do colaborador: enviar pelo celular e acompanhar a situação. */
export function MyCertificatesTab() {
  const { user } = useAuth();
  const { reload } = useMyMedicalCertificates(user?.id);
  const heading = useMemo(
    () => (user ? `Olá${user.email ? `, ${user.email.split("@")[0]}` : ""}` : ""),
    [user],
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{heading}</p>
      <SubmitCertificateForm onSubmitted={reload} />
      <div className="space-y-2">
        <h2 className="font-semibold text-sm">Meus envios</h2>
        <MyCertificatesList />
      </div>
    </div>
  );
}
