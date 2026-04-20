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
