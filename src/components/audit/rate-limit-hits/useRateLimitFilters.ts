import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import type { RateLimitHitsPeriod } from "@/hooks/useRateLimitHits";
import {
  DEFAULT_PAGE_SIZE,
  isValidIsoDate,
  RL_DEFAULTS,
  type PageSize,
  type RLFilters,
  VALID_PAGE_SIZES,
  VALID_PERIODS,
  validateRLFilters,
} from "./constants";

/**
 * Estado + persistência dos filtros de "hits de rate limit".
 * - Deep-link (URL) tem precedência no mount inicial (para links de alerta)
 * - Sincroniza local ↔ cloud (useViewPreferences)
 * - Sincroniza `page` e `pageSize` com a URL
 */
export function useRateLimitFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialPeriod: RateLimitHitsPeriod = (() => {
    const p = searchParams.get("period");
    return p && (VALID_PERIODS as string[]).includes(p) ? (p as RateLimitHitsPeriod) : "all";
  })();
  const initialSinceOverride: string | null = (() => {
    const s = searchParams.get("since");
    return s && isValidIsoDate(s) ? s : null;
  })();
  const initialPageSize: PageSize = (() => {
    const ps = Number(searchParams.get("pageSize"));
    return (VALID_PAGE_SIZES as readonly number[]).includes(ps)
      ? (ps as PageSize)
      : DEFAULT_PAGE_SIZE;
  })();
  const initialPageParam: number = (() => {
    const p = Number(searchParams.get("page"));
    return Number.isInteger(p) && p >= 1 ? p : 1;
  })();

  const validate = useCallback((raw: unknown): RLFilters | null => validateRLFilters(raw), []);
  const {
    values: rlFilters,
    setValues: setRLFilters,
    restore: restoreRLFilters,
  } = useViewPreferences<RLFilters>("rate-limit-hits:filters", RL_DEFAULTS, validate);

  // URL alert deep-links take precedence on first mount.
  const initialEffectivePeriod =
    initialSinceOverride || searchParams.get("period") ? initialPeriod : rlFilters.period;
  const initialEffectiveSince = initialSinceOverride ?? rlFilters.sinceOverride;

  const [searchInput, setSearchInputState] = useState(rlFilters.searchInput);
  const [debouncedSearch, setDebouncedSearch] = useState(rlFilters.searchInput.trim());
  const [period, setPeriodState] = useState<RateLimitHitsPeriod>(initialEffectivePeriod);
  const [type, setTypeState] = useState<string>(rlFilters.type);
  const [sinceOverride, setSinceOverrideState] = useState<string | null>(initialEffectiveSince);
  const [pageSize, setPageSizeState] = useState<PageSize>(initialPageSize);

  const setSearchInput = (v: string) => {
    setSearchInputState(v);
    setRLFilters((p) => ({ ...p, searchInput: v }));
  };
  const setPeriod = (v: RateLimitHitsPeriod) => {
    setPeriodState(v);
    setRLFilters((p) => ({ ...p, period: v }));
  };
  const setType = (v: string) => {
    setTypeState(v);
    setRLFilters((p) => ({ ...p, type: v }));
  };
  const setSinceOverride = (v: string | null) => {
    setSinceOverrideState(v);
    setRLFilters((p) => ({ ...p, sinceOverride: v }));
  };

  // Pull cross-device changes back into local state.
  useEffect(() => {
    setSearchInputState(rlFilters.searchInput);
    setPeriodState(rlFilters.period);
    setTypeState(rlFilters.type);
    setSinceOverrideState(rlFilters.sinceOverride);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rlFilters]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const hasFilters =
    debouncedSearch !== "" || period !== "all" || type !== "all" || sinceOverride !== null;

  const clearFilters = useCallback(() => {
    setSearchInputState("");
    setDebouncedSearch("");
    setPeriodState("all");
    setTypeState("all");
    setSinceOverrideState(null);
    setRLFilters(RL_DEFAULTS);
    const next = new URLSearchParams(searchParams);
    next.delete("period");
    next.delete("since");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, setRLFilters]);

  const restoreRL = useCallback(
    (snapshot: RLFilters) => {
      setSearchInputState(snapshot.searchInput);
      setDebouncedSearch(snapshot.searchInput.trim());
      setPeriodState(snapshot.period);
      setTypeState(snapshot.type);
      setSinceOverrideState(snapshot.sinceOverride);
      restoreRLFilters(snapshot);
    },
    [restoreRLFilters],
  );

  const handlePeriodChange = (value: RateLimitHitsPeriod) => {
    setPeriod(value);
    if (sinceOverride) {
      setSinceOverride(null);
      const next = new URLSearchParams(searchParams);
      next.delete("since");
      setSearchParams(next, { replace: true });
    }
  };

  const clearSinceOverride = () => {
    setSinceOverride(null);
    const next = new URLSearchParams(searchParams);
    next.delete("since");
    setSearchParams(next, { replace: true });
  };

  return {
    searchParams,
    setSearchParams,
    initialPageParam,
    // filters
    rlFilters,
    searchInput,
    setSearchInput,
    setSearchInputState,
    setDebouncedSearch,
    debouncedSearch,
    period,
    setPeriod: handlePeriodChange,
    type,
    setType,
    sinceOverride,
    clearSinceOverride,
    pageSize,
    setPageSizeState,
    hasFilters,
    clearFilters,
    restoreRL,
  };
}
