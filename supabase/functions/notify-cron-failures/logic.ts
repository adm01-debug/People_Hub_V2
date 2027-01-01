// Logica pura de notify-cron-failures: sem Deno e sem rede, importada tanto por
// index.ts (execucao em producao) quanto pelo teste de regressao (codigo real).
// Mantem exatamente o contrato de index.ts: mesmo link, mesmo filtro de dedupe,
// mesmos limites de titulo (200) e mensagem (1900).

export interface CronFailure {
  runid: number;
  jobid: number;
  jobname: string | null;
  status: string;
  start_time: string;
  end_time: string | null;
  return_message: string | null;
}

export interface AdminRow {
  user_id: string;
}

export const NOTIFICATION_TITLE_MAX = 200;
export const NOTIFICATION_MESSAGE_MAX = 1900;
export const EMPTY_RETURN_MESSAGE = "(sem mensagem de retorno)";

/** Lista unica de admins: remove ids repetidos preservando a primeira ocorrencia. */
export function uniqueAdminIds(rows: AdminRow[] | null | undefined): string[] {
  return Array.from(new Set((rows ?? []).map((r) => r.user_id)));
}

export function jobSlug(failure: Pick<CronFailure, "jobid" | "jobname">): string {
  return encodeURIComponent(failure.jobname ?? `job-${failure.jobid}`);
}

/** Link clicado na notificacao (vai para a aba de auditoria das configuracoes). */
export function buildFailureLink(failure: Pick<CronFailure, "runid" | "jobid" | "jobname">): string {
  return `/configuracoes?tab=audit&runid=${failure.runid}&job=${jobSlug(failure)}`;
}

/** Padrao usado no `.like("link", ...)` para achar notificacao ja enviada do mesmo run. */
export function dedupePattern(runid: number): string {
  return `/configuracoes?tab=audit&runid=${runid}%`;
}

export function failureJobName(failure: Pick<CronFailure, "jobid" | "jobname">): string {
  return failure.jobname ?? `job#${failure.jobid}`;
}

export function buildFailureTitle(failure: Pick<CronFailure, "jobid" | "jobname">): string {
  return `⚠️ Job agendado falhou: ${failureJobName(failure)}`;
}

export function buildFailureMessage(failure: Pick<CronFailure, "status" | "return_message">): string {
  const msgBase = failure.return_message?.trim() || EMPTY_RETURN_MESSAGE;
  return `${failure.status} — ${msgBase}`.slice(0, NOTIFICATION_MESSAGE_MAX);
}

/** Payload final do RPC notify_user para uma falha (titulo ja cortado em 200). */
export function buildFailureNotification(
  failure: CronFailure,
): { title: string; message: string; link: string } {
  return {
    title: buildFailureTitle(failure).slice(0, NOTIFICATION_TITLE_MAX),
    message: buildFailureMessage(failure),
    link: buildFailureLink(failure),
  };
}
