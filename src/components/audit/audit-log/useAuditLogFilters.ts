import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import {
  DEFAULT_FILTERS,
  STORAGE_KEY,
  loadPersistedFilters,
  sanitizeFilters,
  type PersistedFilters,
} from "./constants";

/**
 * Estado + persistência dos filtros da auditoria de segurança.
 * - Prioriza deep-links de burst (URL params `actor`, `from`, `to`, `highlight`)
 * - Sincroniza com localStorage e com preferências cross-device (`useViewPreferences`)
 * - Expõe setters simples e helpers derivados (`hasActiveFilters`, `activeFilterCount`)
 */
export function useAuditLogFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlActor = searchParams.get("actor");
  const urlFrom = searchParams.get("from");
  const urlTo = searchParams.get("to");
  const urlHighlight = searchParams.get("highlight");

  const highlightIds = useMemo(() => {
    if (!urlHighlight) return new Set<string>();
    return new Set(urlHighlight.split(",").map((s) => s.trim()).filter(Boolean));
  }, [urlHighlight]);

  const fromBurst = !!(urlActor || urlFrom || urlTo || urlHighlight);

  const persisted = useMemo(
    () => (fromBurst ? DEFAULT_FILTERS : loadPersistedFilters()),
    [fromBurst],
  );

  const validate = useMemo(
    () => (raw: unknown): PersistedFilters | null => sanitizeFilters(raw),
    [],
  );

  const { values: cloudFilters, setValues: setCloudFilters } =
    useViewPreferences<PersistedFilters>("audit-log:filters", DEFAULT_FILTERS, validate);

  const [actionFilter, setActionFilter] = useState<string>(persisted.actionFilter);
  const [actorEmail, setActorEmail] = useState(urlActor ?? persisted.actorEmail);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    urlFrom ? new Date(urlFrom) : persisted.dateFrom ? new Date(persisted.dateFrom) : undefined,
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(
    urlTo ? new Date(urlTo) : persisted.dateTo ? new Date(persisted.dateTo) : undefined,
  );
  const [targetUserId, setTargetUserId] = useState(persisted.targetUserId);
  const [targetTable, setTargetTable] = useState<string>(persisted.targetTable);
  const [targetIdSearch, setTargetIdSearch] = useState(persisted.targetIdSearch);

  // Pull cloud → local (skip during burst deep-link).
  useEffect(() => {
    if (fromBurst) return;
    setActionFilter(cloudFilters.actionFilter);
    setActorEmail(cloudFilters.actorEmail);
    setTargetUserId(cloudFilters.targetUserId);
    setTargetTable(cloudFilters.targetTable);
    setTargetIdSearch(cloudFilters.targetIdSearch);
    setDateFrom(cloudFilters.dateFrom ? new Date(cloudFilters.dateFrom) : undefined);
    setDateTo(cloudFilters.dateTo ? new Date(cloudFilters.dateTo) : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudFilters]);

  // Push local → cloud.
  useEffect(() => {
    if (fromBurst) return;
    setCloudFilters({
      actionFilter,
      actorEmail,
      targetUserId,
      targetTable,
      targetIdSearch,
      dateFrom: dateFrom ? dateFrom.toISOString() : null,
      dateTo: dateTo ? dateTo.toISOString() : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, actorEmail, targetUserId, targetTable, targetIdSearch, dateFrom, dateTo]);

  // Persist to localStorage.
  useEffect(() => {
    if (typeof window === "undefined" || fromBurst) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          actionFilter,
          actorEmail,
          targetUserId,
          targetTable,
          targetIdSearch,
          dateFrom: dateFrom ? dateFrom.toISOString() : null,
          dateTo: dateTo ? dateTo.toISOString() : null,
        } satisfies PersistedFilters),
      );
    } catch {
      // ignore quota / private mode errors
    }
  }, [fromBurst, actionFilter, actorEmail, targetUserId, targetTable, targetIdSearch, dateFrom, dateTo]);

  const activeFilterCount =
    (actionFilter !== "all" ? 1 : 0) +
    (actorEmail !== "" ? 1 : 0) +
    (targetUserId !== "" ? 1 : 0) +
    (targetTable !== "all" ? 1 : 0) +
    (targetIdSearch !== "" ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

  const clearFilters = () => {
    setActionFilter("all");
    setActorEmail("");
    setDateFrom(undefined);
    setDateTo(undefined);
    setTargetUserId("");
    setTargetTable("all");
    setTargetIdSearch("");
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("actor");
        next.delete("from");
        next.delete("to");
        next.delete("highlight");
        return next;
      },
      { replace: true },
    );
  };

  return {
    // deep-link state
    urlFrom,
    urlTo,
    highlightIds,
    fromBurst,
    // filters
    actionFilter, setActionFilter,
    actorEmail, setActorEmail,
    dateFrom, setDateFrom,
    dateTo, setDateTo,
    targetUserId, setTargetUserId,
    targetTable, setTargetTable,
    targetIdSearch, setTargetIdSearch,
    // derived
    activeFilterCount,
    hasActiveFilters,
    clearFilters,
    // router
    searchParams,
    setSearchParams,
  };
}
