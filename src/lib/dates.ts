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
