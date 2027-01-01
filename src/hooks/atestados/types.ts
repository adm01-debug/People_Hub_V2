/**
 * Tipos e regras do envio de atestado pelo celular (E481).
 *
 * Regras de aceite do arquivo (espelham o bucket `atestados` da migration
 * 20270108090000_medical_certificates.sql). O servidor continua sendo a
 * autoridade: estas checagens só evitam uma viagem de rede inútil e devolvem
 * o motivo legível para o colaborador.
 */
export const MEDICAL_CERTIFICATE_TYPES = [
  "medico",
  "odontologico",
  "acompanhamento",
  "maternidade",
  "paternidade",
  "luto",
  "casamento",
  "outros",
] as const;

export type MedicalCertificateType = (typeof MEDICAL_CERTIFICATE_TYPES)[number];

export const MEDICAL_CERTIFICATE_TYPE_LABEL: Record<MedicalCertificateType, string> = {
  medico: "Atestado médico",
  odontologico: "Atestado odontológico",
  acompanhamento: "Acompanhamento de familiar",
  maternidade: "Licença-maternidade",
  paternidade: "Licença-paternidade",
  luto: "Luto",
  casamento: "Casamento",
  outros: "Outros",
};

export type MedicalCertificateStatus = "pendente" | "validado" | "recusado" | "cancelado";

export const MEDICAL_CERTIFICATE_STATUS_LABEL: Record<MedicalCertificateStatus, string> = {
  pendente: "Aguardando o DP",
  validado: "Validado",
  recusado: "Recusado",
  cancelado: "Cancelado",
};

export const MEDICAL_CERTIFICATE_STATUS_CLASS: Record<MedicalCertificateStatus, string> = {
  pendente: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  validado: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
  recusado: "bg-destructive/10 text-destructive border-destructive/30",
  cancelado: "bg-muted text-muted-foreground border-border",
};

/** Mesmo limite do bucket: 5 MB. */
export const MEDICAL_CERTIFICATE_MAX_BYTES = 5 * 1024 * 1024;
/** Mesmo limite da coluna `dias_afastamento`. */
export const MEDICAL_CERTIFICATE_MAX_DAYS = 365;

export const MEDICAL_CERTIFICATE_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

const ALLOWED_MIME = MEDICAL_CERTIFICATE_ACCEPT.split(",");

export const MEDICAL_CERTIFICATE_BUCKET = "atestados";

export interface MedicalCertificate {
  id: string;
  userId: string;
  userName: string | null;
  type: MedicalCertificateType;
  startDate: string;
  diasAfastamento: number;
  cid: string | null;
  medicoNome: string | null;
  medicoCrm: string | null;
  anexoPath: string;
  observacao: string | null;
  status: MedicalCertificateStatus;
  observacaoRh: string | null;
  validadoEm: string | null;
  createdAt: string;
}

export interface SubmitMedicalCertificateInput {
  type: MedicalCertificateType;
  startDate: string;
  diasAfastamento: number;
  cid?: string;
  medicoNome?: string;
  medicoCrm?: string;
  observacao?: string;
  anexoPath: string;
  idempotencyKey: string;
}

/** Motivo legível para um arquivo recusado, ou `null` quando aceito. */
export function validateMedicalCertificateFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!file.name?.trim()) return "Escolha o arquivo do atestado.";
  if (!ALLOWED_MIME.includes(file.type)) {
    return "Formato não aceito. Envie foto (JPG, PNG, WEBP) ou PDF.";
  }
  if (file.size <= 0) return "O arquivo está vazio.";
  if (file.size > MEDICAL_CERTIFICATE_MAX_BYTES) {
    return "Arquivo acima de 5 MB. Tire uma foto menor ou envie um PDF reduzido.";
  }
  return null;
}

/** Extensão usada no caminho do bucket, derivada do tipo do arquivo. */
export function extensionForMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default:
      return "jpg";
  }
}
