import { describe, it, expect } from "vitest";
import {
  buildFailureLink,
  buildFailureMessage,
  buildFailureNotification,
  buildFailureTitle,
  dedupePattern,
  failureJobName,
  NOTIFICATION_MESSAGE_MAX,
  NOTIFICATION_TITLE_MAX,
  uniqueAdminIds,
  type CronFailure,
} from "../../../supabase/functions/notify-cron-failures/logic.ts";

/**
 * Regressao de notify-cron-failures sobre o codigo real (logic.ts, o mesmo
 * modulo importado por index.ts). Lock in:
 * (1) link da auditoria e padrao de dedupe usados no banco (.like);
 * (2) mensagem sem retorno valido, corte em 1900 e titulo cortado em 200;
 * (3) admins repetidos notificados uma unica vez.
 */

const base: CronFailure = {
  runid: 42,
  jobid: 7,
  jobname: "notify-training-due-soon-daily",
  status: "failed",
  start_time: "2026-01-01T00:00:00Z",
  end_time: "2026-01-01T00:01:00Z",
  return_message: "ERROR: connection refused",
};

describe("notify-cron-failures logic", () => {
  it("monta o link da auditoria e o padrao de busca de duplicado", () => {
    const link = buildFailureLink(base);
    expect(link).toBe(
      "/configuracoes?tab=audit&runid=42&job=notify-training-due-soon-daily",
    );
    expect(dedupePattern(42)).toBe("/configuracoes?tab=audit&runid=42%");
    // O filtro do banco aceita qualquer sufixo depois do runid (link com ou sem job).
    expect(dedupePattern(42).endsWith("%")).toBe(true);
    expect(link.startsWith(dedupePattern(42).slice(0, -1))).toBe(true);
  });

  it("usa job-{id} no link e job#{id} no titulo quando jobname e nulo", () => {
    const semNome: CronFailure = { ...base, runid: 5, jobid: 13, jobname: null };
    expect(buildFailureLink(semNome)).toBe(
      "/configuracoes?tab=audit&runid=5&job=job-13",
    );
    expect(failureJobName(semNome)).toBe("job#13");
    expect(buildFailureTitle(semNome)).toBe("⚠️ Job agendado falhou: job#13");
  });

  it("escapa caracteres especiais do nome do job no link", () => {
    const link = buildFailureLink({ ...base, jobname: "job/cron diario&x" });
    expect(link).toBe(
      "/configuracoes?tab=audit&runid=42&job=job%2Fcron%20diario%26x",
    );
  });

  it("usa fallback quando a mensagem de retorno esta vazia", () => {
    expect(buildFailureMessage({ status: "failed", return_message: null })).toBe(
      "failed — (sem mensagem de retorno)",
    );
    expect(buildFailureMessage({ status: "failed", return_message: "   " })).toBe(
      "failed — (sem mensagem de retorno)",
    );
    expect(
      buildFailureMessage({ status: "failed", return_message: "  boom  " }),
    ).toBe("failed — boom");
  });

  it("corta a mensagem em 1900 e o titulo em 200 caracteres", () => {
    const longa = buildFailureMessage({
      status: "failed",
      return_message: "x".repeat(3000),
    });
    expect(longa).toHaveLength(NOTIFICATION_MESSAGE_MAX);
    expect(NOTIFICATION_MESSAGE_MAX).toBe(1900);
    expect(longa.startsWith("failed — ")).toBe(true);

    const notif = buildFailureNotification({
      ...base,
      jobname: "y".repeat(400),
      return_message: "z".repeat(3000),
    });
    expect(notif.title).toHaveLength(NOTIFICATION_TITLE_MAX);
    expect(NOTIFICATION_TITLE_MAX).toBe(200);
    expect(notif.message).toHaveLength(1900);
    expect(notif.link).toBe(buildFailureLink({ ...base, jobname: "y".repeat(400) }));
  });

  it("monta titulo, mensagem e link coerentes para uma falha nova", () => {
    expect(buildFailureNotification(base)).toEqual({
      title: "⚠️ Job agendado falhou: notify-training-due-soon-daily",
      message: "failed — ERROR: connection refused",
      link: "/configuracoes?tab=audit&runid=42&job=notify-training-due-soon-daily",
    });
  });

  it("deduplica admins repetidos e trata lista ausente", () => {
    expect(
      uniqueAdminIds([
        { user_id: "admin-1" },
        { user_id: "admin-1" },
        { user_id: "admin-2" },
      ]),
    ).toEqual(["admin-1", "admin-2"]);
    expect(uniqueAdminIds([])).toEqual([]);
    expect(uniqueAdminIds(null)).toEqual([]);
    expect(uniqueAdminIds(undefined)).toEqual([]);
  });
});
