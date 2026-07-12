import { describe, it, expect } from "vitest";
import { matchesDateRange } from "@/pages/notificacoes/filters";
import type { AppNotification } from "@/hooks/useNotifications";

const mk = (created_at: string): AppNotification => ({
  id: "x",
  user_id: "u",
  type: "system",
  title: "t",
  message: null,
  link: null,
  read: false,
  created_at,
});

const localISO = (y: number, mo: number, d: number, h: number, mi: number, s = 0, ms = 0) =>
  new Date(y, mo - 1, d, h, mi, s, ms).toISOString();

describe("matchesDateRange — recorte inclusivo no fuso local", () => {
  it("inclui item criado às 00:00:00 do dia inicial", () => {
    const n = mk(localISO(2024, 5, 10, 0, 0, 0, 0));
    expect(matchesDateRange(n, "custom", "2024-05-10", "2024-05-10")).toBe(true);
  });

  it("inclui item criado às 23:59:59.999 do dia final", () => {
    const n = mk(localISO(2024, 5, 10, 23, 59, 59, 999));
    expect(matchesDateRange(n, "custom", "2024-05-10", "2024-05-10")).toBe(true);
  });

  it("exclui item criado às 23:59 do dia anterior ao from", () => {
    const n = mk(localISO(2024, 5, 9, 23, 59, 0, 0));
    expect(matchesDateRange(n, "custom", "2024-05-10", "2024-05-15")).toBe(false);
  });

  it("exclui item criado às 00:00:00 do dia seguinte ao to", () => {
    const n = mk(localISO(2024, 5, 16, 0, 0, 0, 0));
    expect(matchesDateRange(n, "custom", "2024-05-10", "2024-05-15")).toBe(false);
  });

  it("inclui itens em qualquer horário dentro do intervalo de vários dias", () => {
    const n1 = mk(localISO(2024, 5, 12, 8, 30));
    const n2 = mk(localISO(2024, 5, 14, 17, 45));
    expect(matchesDateRange(n1, "custom", "2024-05-10", "2024-05-15")).toBe(true);
    expect(matchesDateRange(n2, "custom", "2024-05-10", "2024-05-15")).toBe(true);
  });

  it("trata apenas from (sem to) como aberto à direita", () => {
    const n = mk(localISO(2024, 5, 30, 12, 0));
    expect(matchesDateRange(n, "custom", "2024-05-10", null)).toBe(true);
  });

  it("trata apenas to (sem from) como aberto à esquerda", () => {
    const n = mk(localISO(2020, 1, 1, 12, 0));
    expect(matchesDateRange(n, "custom", null, "2024-05-15")).toBe(true);
  });

  it("range=all sempre inclui", () => {
    const n = mk(localISO(2000, 1, 1, 0, 0));
    expect(matchesDateRange(n, "all", null, null)).toBe(true);
  });
});
