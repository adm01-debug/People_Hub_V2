import { sanitizeCustomRange } from "./filters";
import {
  DEFAULT_FILTERS,
  STORAGE_KEY,
  VALID_CATEGORIES,
  VALID_RANGES,
  VALID_SORTS,
  isValidDateString,
  sanitizeQuery,
  type Category,
  type DateRange,
  type PersistedFilters,
  type SortOrder,
} from "./types";

/**
 * Lê os filtros do localStorage com validação estrita. Se algum campo estiver
 * corrompido (datas inválidas ou par inconsistente De > Até), reescreve o
 * payload sanitizado no storage para evitar reincidência em recarregamentos.
 */
export const loadFilters = (): PersistedFilters => {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FILTERS;
    const parsed = JSON.parse(raw) as Partial<PersistedFilters>;
    const dateRange = VALID_RANGES.includes(parsed.dateRange as DateRange)
      ? (parsed.dateRange as DateRange)
      : DEFAULT_FILTERS.dateRange;
    const rawFrom = isValidDateString(parsed.customFrom) ? parsed.customFrom : null;
    const rawTo = isValidDateString(parsed.customTo) ? parsed.customTo : null;
    const fromCorrupt = parsed.customFrom != null && rawFrom === null;
    const toCorrupt = parsed.customTo != null && rawTo === null;
    const { customFrom, customTo, corrected } = sanitizeCustomRange(dateRange, rawFrom, rawTo);
    const sanitized: PersistedFilters = {
      category: VALID_CATEGORIES.includes(parsed.category as Category)
        ? (parsed.category as Category)
        : DEFAULT_FILTERS.category,
      unreadOnly:
        typeof parsed.unreadOnly === "boolean" ? parsed.unreadOnly : DEFAULT_FILTERS.unreadOnly,
      dateRange,
      customFrom,
      customTo,
      query: sanitizeQuery(parsed.query),
      sort: VALID_SORTS.includes(parsed.sort as SortOrder)
        ? (parsed.sort as SortOrder)
        : DEFAULT_FILTERS.sort,
      audit: typeof parsed.audit === "boolean" ? parsed.audit : DEFAULT_FILTERS.audit,
    };
    if (fromCorrupt || toCorrupt || corrected) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      } catch {
        // ignore storage errors (quota, private mode)
      }
    }
    return sanitized;
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return DEFAULT_FILTERS;
  }
};

/**
 * Mescla os filtros vindos da URL com um fallback (tipicamente os filtros
 * atuais). Campos ausentes/inválidos preservam o fallback.
 */
export const readFiltersFromParams = (
  params: URLSearchParams,
  fallback: PersistedFilters,
): PersistedFilters => {
  const catParam = params.get("cat");
  const statusParam = params.get("status");
  const rangeParam = params.get("range");
  const fromParam = params.get("from");
  const toParam = params.get("to");
  const queryParam = params.get("q");
  const sortParam = params.get("sort");
  const auditParam = params.get("audit");

  const category = VALID_CATEGORIES.includes(catParam as Category)
    ? (catParam as Category)
    : fallback.category;
  const unreadOnly =
    statusParam === "unread" ? true : statusParam === "all" ? false : fallback.unreadOnly;
  const dateRange = VALID_RANGES.includes(rangeParam as DateRange)
    ? (rangeParam as DateRange)
    : fallback.dateRange;
  const customFrom =
    dateRange === "custom"
      ? isValidDateString(fromParam)
        ? fromParam
        : fallback.customFrom
      : fallback.customFrom;
  const customTo =
    dateRange === "custom"
      ? isValidDateString(toParam)
        ? toParam
        : fallback.customTo
      : fallback.customTo;
  const query = queryParam !== null ? sanitizeQuery(queryParam) : fallback.query;
  const sort = VALID_SORTS.includes(sortParam as SortOrder)
    ? (sortParam as SortOrder)
    : fallback.sort;
  const audit = auditParam === "1" ? true : auditParam === "0" ? false : fallback.audit;

  return { category, unreadOnly, dateRange, customFrom, customTo, query, sort, audit };
};
