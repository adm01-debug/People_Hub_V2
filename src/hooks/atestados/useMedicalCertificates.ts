import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";
import { toast } from "@/hooks/use-toast";
import {
  MEDICAL_CERTIFICATE_BUCKET,
  extensionForMime,
  type MedicalCertificate,
  type MedicalCertificateStatus,
  type MedicalCertificateType,
  type SubmitMedicalCertificateInput,
} from "./types";

export interface MedicalCertificateRow {
  id: string;
  user_id: string;
  tipo: MedicalCertificateType;
  data_inicial: string;
  dias_afastamento: number;
  cid: string | null;
  medico_nome: string | null;
  medico_crm: string | null;
  anexo_path: string;
  observacao: string | null;
  status: MedicalCertificateStatus;
  observacao_rh: string | null;
  validado_em: string | null;
  created_at: string;
  profiles?: { full_name: string | null } | null;
}

export const CERTIFICATE_COLUMNS =
  "id, user_id, tipo, data_inicial, dias_afastamento, cid, medico_nome, medico_crm, anexo_path, observacao, status, observacao_rh, validado_em, created_at";

export function mapCertificate(row: MedicalCertificateRow): MedicalCertificate {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.profiles?.full_name ?? null,
    type: row.tipo,
    startDate: row.data_inicial,
    diasAfastamento: row.dias_afastamento,
    cid: row.cid,
    medicoNome: row.medico_nome,
    medicoCrm: row.medico_crm,
    anexoPath: row.anexo_path,
    observacao: row.observacao,
    status: row.status,
    observacaoRh: row.observacao_rh,
    validadoEm: row.validado_em,
    createdAt: row.created_at,
  };
}

export interface Result {
  ok: boolean;
  error?: string;
}

function describeError(error: unknown, fallback: string): string {
  const message = (error as { message?: string } | null)?.message;
  if (!message) return fallback;
  if (/duplicate key|unique constraint/i.test(message)) {
    return "Este atestado já foi enviado.";
  }
  if (/row-level security|permission denied|Sem permiss/i.test(message)) {
    return "Sem permissão para enviar este atestado.";
  }
  return message;
}

/** Caminho único no bucket: `<uid>/<timestamp>-<aleatório>.<ext>`. */
export function buildStoragePath(userId: string, fileName: string, mime: string): string {
  const slug =
    fileName
      .replace(/\.[^.]+$/, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "atestado";
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${userId}/${unique}-${slug}.${extensionForMime(mime)}`;
}

/**
 * Sobe o arquivo e registra o atestado.
 *
 * O arquivo sempre vai para `atestados/<uid>/...` (política do bucket). Se o
 * registro falhar depois do upload, apaga o objeto para não deixar órfão e
 * devolve erro — nunca existe registro sem arquivo nem arquivo sem registro.
 */
export async function submitMedicalCertificate(
  userId: string,
  input: SubmitMedicalCertificateInput,
  file: File,
): Promise<Result & { id?: string }> {
  const path = input.anexoPath || buildStoragePath(userId, file.name, file.type);

  const { error: uploadError } = await supabase.storage
    .from(MEDICAL_CERTIFICATE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    logger.error("Falha ao enviar o arquivo do atestado", uploadError);
    return {
      ok: false,
      error:
        "Não foi possível enviar o arquivo. Verifique a conexão e toque em Enviar novamente.",
    };
  }

  const { data, error } = await supabase.rpc("submit_medical_certificate", {
    _tipo: input.type,
    _data_inicial: input.startDate,
    _dias_afastamento: input.diasAfastamento,
    _cid: input.cid?.trim() || undefined,
    _medico_nome: input.medicoNome?.trim() || undefined,
    _medico_crm: input.medicoCrm?.trim() || undefined,
    _observacao: input.observacao?.trim() || undefined,
    _anexo_path: path,
    _idempotency_key: input.idempotencyKey,
  });

  if (error) {
    logger.error("Falha ao registrar o atestado", error);
    // Sem registro: o arquivo órfão não pode ficar no bucket.
    await supabase.storage.from(MEDICAL_CERTIFICATE_BUCKET).remove([path]);
    return { ok: false, error: describeError(error, "Não foi possível registrar o atestado.") };
  }

  return { ok: true, id: (data as string | null) ?? undefined };
}

export async function cancelMedicalCertificate(id: string): Promise<Result> {
  const { error } = await supabase.rpc("cancel_medical_certificate", { _id: id });
  if (error) return { ok: false, error: describeError(error, "Não foi possível cancelar.") };
  return { ok: true };
}

export async function decideMedicalCertificate(
  id: string,
  decision: Extract<MedicalCertificateStatus, "validado" | "recusado">,
  note?: string,
): Promise<Result> {
  const { error } = await supabase.rpc("decide_medical_certificate", {
    _id: id,
    _decision: decision,
    _note: note?.trim() || undefined,
  });
  if (error) return { ok: false, error: describeError(error, "Não foi possível decidir agora.") };
  return { ok: true };
}

export async function signCertificateUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(MEDICAL_CERTIFICATE_BUCKET)
    .createSignedUrl(path, 60 * 5);
  if (error || !data) return null;
  return data.signedUrl;
}

/** Meus atestados (o mais recente primeiro). */
export function useMyMedicalCertificates(userId?: string) {
  const [items, setItems] = useState<MedicalCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: err } = await supabase
      .from("medical_certificates")
      .select(CERTIFICATE_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (err) {
      logger.error("Falha ao carregar atestados", err);
      setError("Não foi possível carregar seus atestados.");
      setItems([]);
    } else {
      setError(null);
      setItems(((data ?? []) as unknown as MedicalCertificateRow[]).map(mapCertificate));
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { items, loading, error, reload: load };
}

export type CertificateQueueFilter = "pendente" | MedicalCertificateStatus | "todos";

/** Fila do DP/gestor: o que a RLS deixar ver. */
export function useCertificateQueue(filter: CertificateQueueFilter = "pendente") {
  const [items, setItems] = useState<MedicalCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("medical_certificates")
      .select(`${CERTIFICATE_COLUMNS}, profiles!medical_certificates_user_id_fkey (full_name)`)
      .order("created_at", { ascending: true })
      .limit(200);

    if (filter !== "todos") query = query.eq("status", filter);

    const { data, error: err } = await query;
    if (err) {
      logger.error("Falha ao carregar a fila de atestados", err);
      setError("Não foi possível carregar a fila de atestados.");
      setItems([]);
    } else {
      setError(null);
      setItems(((data ?? []) as unknown as MedicalCertificateRow[]).map(mapCertificate));
    }
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  return { items, loading, error, reload: load };
}

export function notifyError(title: string, description?: string) {
  toast({ title, description, variant: "destructive" });
}
