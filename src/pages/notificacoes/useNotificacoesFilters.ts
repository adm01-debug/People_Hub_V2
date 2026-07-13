import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { parseLocalDate } from "@/lib/dates";
import { loadFilters, readFiltersFromParams } from "./persistence";
import { DEFAULT_FILTERS, STORAGE_KEY, type Category, type DateRange, type SortOrder } from "./types";

/**
 * Estado + persistência dos filtros da página de Notificações.
 *
 * Responsabilidades:
 * - Estado local (categoria, busca, período, ordenação, auditoria);
 * - Persistência em localStorage (com sanitização em `loadFilters`);
 * - Bidirecional URL ↔ estado (com push/replace inteligente);
 * - Validação do intervalo personalizado (De > Até);
 * - Debounce da busca antes de refletir na URL.
 *
 * O componente de página consome apenas valores derivados + setters — nada
 * de refs, efeitos ou sincronização espalhados no JSX.
 */
export function useNotificacoesFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initial = useMemo(
    () => readFiltersFromParams(searchParams, loadFilters()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [category, setCategory] = useState<Category>(initial.category);
  const [query, setQuery] = useState(initial.query);
  const [unreadOnly, setUnreadOnly] = useState(initial.unreadOnly);
  const [dateRange, setDateRange] = useState<DateRange>(initial.dateRange);
  const [customFrom, setCustomFrom] = useState<string | null>(initial.customFrom);
  const [customTo, setCustomTo] = useState<string | null>(initial.customTo);
  const [sort, setSort] = useState<SortOrder>(initial.sort);
  const [audit, setAudit] = useState<boolean>(initial.audit);

  const lastSyncedQueryRef = useRef<string | null>(null);
  const wasInvalidRef = useRef(false);

  const isCustomRangeInvalid = useMemo(() => {
    if (dateRange !== "custom") return false;
    const from = parseLocalDate(customFrom);
    const to = parseLocalDate(customTo);
    return !!(from && to && from.getTime() > to.getTime());
  }, [dateRange, customFrom, customTo]);

  const persistedFrom = isCustomRangeInvalid ? null : customFrom;
  const persistedTo = isCustomRangeInvalid ? null : customTo;
  const effectiveFrom = persistedFrom;
  const effectiveTo = persistedTo;

  // Persistência em localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          category,
          unreadOnly,
          dateRange,
          customFrom: persistedFrom,
          customTo: persistedTo,
          query,
          sort,
          audit,
        }),
      );
    } catch {
      // ignore storage errors (quota, private mode)
    }
  }, [category, unreadOnly, dateRange, persistedFrom, persistedTo, query, sort, audit]);

  // Debounce da busca para não poluir o histórico da URL
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  // State → URL
  const prevPushKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (category !== "all") next.set("cat", category);
    else next.delete("cat");
    if (unreadOnly) next.set("status", "unread");
    else next.delete("status");
    if (dateRange !== "all") next.set("range", dateRange);
    else next.delete("range");
    if (dateRange === "custom" && persistedFrom) next.set("from", persistedFrom);
    else next.delete("from");
    if (dateRange === "custom" && persistedTo) next.set("to", persistedTo);
    else next.delete("to");
    const trimmedQuery = debouncedQuery.trim();
    if (trimmedQuery) next.set("q", trimmedQuery);
    else next.delete("q");
    if (sort !== DEFAULT_FILTERS.sort) next.set("sort", sort);
    else next.delete("sort");
    if (audit) next.set("audit", "1");
    else next.delete("audit");
    const nextStr = next.toString();
    if (nextStr === searchParams.toString()) return;
    if (nextStr === lastSyncedQueryRef.current) return;
    lastSyncedQueryRef.current = nextStr;
    const pushKey = `${category}|${unreadOnly ? 1 : 0}|${dateRange}`;
    const isMeaningfulChange = prevPushKeyRef.current !== null && prevPushKeyRef.current !== pushKey;
    prevPushKeyRef.current = pushKey;
    setSearchParams(next, { replace: !isMeaningfulChange });
  }, [
    category,
    unreadOnly,
    dateRange,
    persistedFrom,
    persistedTo,
    debouncedQuery,
    sort,
    audit,
    searchParams,
    setSearchParams,
  ]);

  // URL → state (navegação por back/forward do navegador)
  useEffect(() => {
    const currentStr = searchParams.toString();
    if (currentStr === lastSyncedQueryRef.current) return;
    const fromUrl = readFiltersFromParams(searchParams, {
      category,
      unreadOnly,
      dateRange,
      customFrom,
      customTo,
      query,
      sort,
      audit,
    });
    if (fromUrl.category !== category) setCategory(fromUrl.category);
    if (fromUrl.unreadOnly !== unreadOnly) setUnreadOnly(fromUrl.unreadOnly);
    if (fromUrl.dateRange !== dateRange) setDateRange(fromUrl.dateRange);
    if (fromUrl.customFrom !== customFrom) setCustomFrom(fromUrl.customFrom);
    if (fromUrl.customTo !== customTo) setCustomTo(fromUrl.customTo);
    if (fromUrl.query !== query) setQuery(fromUrl.query);
    if (fromUrl.sort !== sort) setSort(fromUrl.sort);
    if (fromUrl.audit !== audit) setAudit(fromUrl.audit);
    lastSyncedQueryRef.current = currentStr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const resetAll = () => {
    setCategory(DEFAULT_FILTERS.category);
    setUnreadOnly(DEFAULT_FILTERS.unreadOnly);
    setDateRange(DEFAULT_FILTERS.dateRange);
    setCustomFrom(DEFAULT_FILTERS.customFrom);
    setCustomTo(DEFAULT_FILTERS.customTo);
    setQuery(DEFAULT_FILTERS.query);
    setSort(DEFAULT_FILTERS.sort);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_FILTERS));
    } catch {
      // ignore
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const hasFiltersActive =
    category !== "all" || unreadOnly || dateRange !== "all" || normalizedQuery.length > 0;

  return {
    // valores brutos
    category,
    query,
    unreadOnly,
    dateRange,
    customFrom,
    customTo,
    sort,
    audit,
    // valores derivados
    normalizedQuery,
    isCustomRangeInvalid,
    effectiveFrom,
    effectiveTo,
    hasFiltersActive,
    wasInvalidRef,
    // setters
    setCategory,
    setQuery,
    setUnreadOnly,
    setDateRange,
    setCustomFrom,
    setCustomTo,
    setSort,
    setAudit,
    resetAll,
  };
}
