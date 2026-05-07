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
 *
 * VALIDAÇÃO ESTRITA (date-only): rejeita datas calendarialmente inválidas
 * como "2099-02-30", "2024-04-31", "2025-02-29" (não-bissexto). O JS
 * normalizaria silenciosamente esses valores (30/fev → 02/mar), mascarando
 * bugs de digitação ou corrupção de dados. Aqui retornamos `null` para
 * forçar o caller a tratar a entrada inválida explicitamente.
 *
 * Strings com horário (timestamptz) seguem o parsing nativo do construtor.
 */
export function parseLocalDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  if (dateOnly) {
    const [yStr, mStr, dStr] = trimmed.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    const day = Number(dStr);
    // Constrói via componentes locais e checa se o JS normalizou (= inválida).
    const candidate = new Date(y, m - 1, day, 0, 0, 0, 0);
    if (
      candidate.getFullYear() !== y ||
      candidate.getMonth() !== m - 1 ||
      candidate.getDate() !== day
    ) {
      return null;
    }
    return candidate;
  }
  // Strict check for malformed date-only lookalikes that fall through regex
  // If it's not a valid ISO date-only but looks like one (e.g. 2025-1-1),
  // and it's not a full ISO timestamp (with T or space), we reject it
  // if it's a format we explicitly want to block to avoid JS quirks.
  if (/^(\d{1,4}-\d{1,2}-\d{1,2}|\d{2,4}\/\d{1,2}\/\d{1,2}|\d{1,2}-\d{1,2}-\d{2,4})$/.test(trimmed)) {
     // If it failed the strict regex above but matches these common patterns, 
     // it's likely a malformed date-only string.
     return null;
  }

  const d = new Date(trimmed);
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
