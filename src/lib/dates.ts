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

/**
 * Normalização ÚNICA do pipeline DatePicker ↔ banco.
 *
 * - `dateFromDb(value)` recebe a string `YYYY-MM-DD` que veio do Postgres
 *   e devolve um `Date` local à meia-noite — pronto pra alimentar o
 *   `<DatePicker value={...}>`. Usa `parseLocalDate` por baixo.
 * - `dateToDb(date)` recebe o `Date` que o `<DatePicker onChange>` emitiu
 *   e devolve a string `YYYY-MM-DD` correspondente ao dia LOCAL do
 *   usuário — pronta pra enviar pro Supabase em colunas `date`.
 *
 * Toda tela que persiste datas em colunas `date` (clima, PDI, objetivos,
 * ciclos de avaliação) deve passar por essas duas funções pra garantir
 * que o dia exibido no calendário bate com o dia salvo, independente do
 * fuso (UTC-3, UTC, UTC+9, etc.). Não use `new Date(str)` cru nem
 * `date.toISOString().slice(0,10)` — ambos shiftam.
 */
export function dateFromDb(value: string | null | undefined): Date | undefined {
  return parseLocalDate(value) ?? undefined;
}

export function dateToDb(date: Date | null | undefined): string | undefined {
  if (!date) return undefined;
  return toLocalDateString(date);
}
