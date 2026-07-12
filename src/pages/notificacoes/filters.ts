import type { AppNotification } from "@/hooks/useNotifications";
import { parseLocalDate } from "@/lib/dates";

export type NotificacoesDateRange = "7d" | "30d" | "90d" | "custom" | "all";

/**
 * Sanitiza o par (dateRange, customFrom, customTo) carregado do localStorage.
 * Casos cobertos:
 *  - JSON parseável mas com tipos errados em from/to → cai para `null` via
 *    `isValidDateString` no chamador.
 *  - dateRange === "custom" porém ambas as datas ausentes/null → mantém custom
 *    com null/null (estado "aberto", já tratado pelo filtro).
 *  - dateRange === "custom" com par inconsistente (De > Até) → descarta as
 *    datas (vira null/null) para evitar restaurar um filtro quebrado num
 *    recarregamento.
 *
 * Retorna `corrected: true` se algum valor foi corrigido — usado para
 * reescrever o payload sanitizado no storage e evitar reincidência.
 */
export const sanitizeCustomRange = (
  dateRange: NotificacoesDateRange,
  customFrom: string | null,
  customTo: string | null,
): { customFrom: string | null; customTo: string | null; corrected: boolean } => {
  if (dateRange !== "custom") {
    return { customFrom, customTo, corrected: false };
  }
  const from = parseLocalDate(customFrom);
  const to = parseLocalDate(customTo);
  if (from && to && from.getTime() > to.getTime()) {
    return { customFrom: null, customTo: null, corrected: true };
  }
  return { customFrom, customTo, corrected: false };
};

/**
 * Aplica o filtro de intervalo de datas sobre uma notificação, respeitando
 * o fuso local (recorte inclusivo de 00:00:00.000 até 23:59:59.999).
 */
export const matchesDateRange = (
  n: AppNotification,
  range: NotificacoesDateRange,
  customFrom: string | null,
  customTo: string | null,
) => {
  if (range === "all") return true;
  const ts = new Date(n.created_at).getTime();
  if (range === "custom") {
    const from = parseLocalDate(customFrom);
    const to = parseLocalDate(customTo);
    if (from) {
      const start = new Date(
        from.getFullYear(),
        from.getMonth(),
        from.getDate(),
        0,
        0,
        0,
        0,
      ).getTime();
      if (ts < start) return false;
    }
    if (to) {
      const end = new Date(
        to.getFullYear(),
        to.getMonth(),
        to.getDate(),
        23,
        59,
        59,
        999,
      ).getTime();
      if (ts > end) return false;
    }
    return true;
  }
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return ts >= cutoff;
};
