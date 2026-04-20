import { formatDistanceToNow, type FormatDistanceToNowOptions } from "date-fns";

/**
 * Safe wrapper around formatDistanceToNow — never throws on invalid dates.
 * Returns the fallback string instead of crashing the render tree.
 */
export function safeFormatDistanceToNow(
  value: string | number | Date | null | undefined,
  options?: FormatDistanceToNowOptions,
  fallback = "—"
): string {
  if (value == null) return fallback;
  try {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return fallback;
    return formatDistanceToNow(d, options);
  } catch {
    return fallback;
  }
}

/**
 * Serializa uma Date para "yyyy-MM-dd" usando componentes LOCAIS,
 * evitando shift de fuso ao salvar campos `date` no Postgres.
 */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Converte string "YYYY-MM-DD" (coluna `date` do Postgres) para Date local,
 * evitando shift de fuso causado por parsing UTC de ISO date-only.
 * Strings com horário (timestamptz) passam direto.
 */
export function parseLocalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = new Date(dateOnly ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Atalho: parseLocalDate + toLocaleDateString("pt-BR").
 * Use para exibir colunas `date` do Postgres sem shift de fuso.
 */
export function formatLocalDateBR(
  value: string | null | undefined,
  options?: Intl.DateTimeFormatOptions,
  fallback = "—"
): string {
  const d = parseLocalDate(value);
  return d ? d.toLocaleDateString("pt-BR", options) : fallback;
}
