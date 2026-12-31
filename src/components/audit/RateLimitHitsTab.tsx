import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, RefreshCw, Activity, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { useRateLimitHits } from "@/hooks/useRateLimitHits";
import { useRateLimitHitTypes } from "@/hooks/useRateLimitHitTypes";
import { useAnnounce } from "@/hooks/useAnnounce";
import { RateLimitHitsSummaryCard } from "@/components/audit/RateLimitHitsSummaryCard";
import { useRateLimitFilters } from "./rate-limit-hits/useRateLimitFilters";
import {
  DEFAULT_PAGE_SIZE,
  PERIOD_OPTIONS,
  sortKeyToParams,
  VALID_PAGE_SIZES,
  type PageSize,
  type RLFilters,
  type SortKey,
} from "./rate-limit-hits/constants";
import { RateLimitFiltersBar } from "./rate-limit-hits/RateLimitFiltersBar";
import { RateLimitTable } from "./rate-limit-hits/RateLimitTable";
import { RateLimitPagination } from "./rate-limit-hits/RateLimitPagination";
import { AlertSinceBanner } from "./rate-limit-hits/AlertSinceBanner";

/** Limite por minuto aplicado pela função SQL `public.notify_user` (migration 20260420171630_...sql). */
const NOTIFY_USER_RATE_LIMIT = 20;

/**
 * Aba de "Limites de notificação atingidos" — orquestrador enxuto.
 *
 * Estado + persistência: `./rate-limit-hits/useRateLimitFilters`.
 * UI modular: `./rate-limit-hits/*`.
 */
export function RateLimitHitsTab() {
  const f = useRateLimitFilters();
  const announce = useAnnounce();

  const [sort, setSort] = useState<SortKey>("recent");
  const [summaryReloadKey, setSummaryReloadKey] = useState(0);

  const { sortBy, sortDir } = sortKeyToParams(sort);
  const { entries, loading, error, isAdmin, reload, page, totalCount, totalPages, setPage } =
    useRateLimitHits({
      pageSize: f.pageSize,
      search: f.debouncedSearch,
      period: f.period,
      type: f.type,
      sinceOverride: f.sinceOverride,
      sortBy,
      sortDir,
    });
  const { types: typeOptions, error: typesError } = useRateLimitHitTypes();

  // Hydrate initial page from URL once on mount.
  useEffect(() => {
    if (f.initialPageParam > 1) setPage(f.initialPageParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync page & pageSize to URL.
  useEffect(() => {
    const next = new URLSearchParams(f.searchParams);
    if (page > 1) next.set("page", String(page));
    else next.delete("page");
    if (f.pageSize !== DEFAULT_PAGE_SIZE) next.set("pageSize", String(f.pageSize));
    else next.delete("pageSize");
    if (next.toString() !== f.searchParams.toString()) {
      f.setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, f.pageSize]);

  // Announce result count for screen readers when filters take effect.
  useEffect(() => {
    if (loading) return;
    if (!f.hasFilters) return;
    announce(
      `${totalCount} resultado${totalCount === 1 ? "" : "s"} encontrado${totalCount === 1 ? "" : "s"}`,
    );
  }, [loading, f.hasFilters, totalCount, announce]);

  // Announce once on mount when arriving via alert link.
  useEffect(() => {
    if (f.sinceOverride) announce("Filtrado pelo alerta de rate limit");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const typeSelectOptions = useMemo(
    () => [
      { value: "all", label: "Todos os tipos" },
      ...typeOptions.map((t) => ({ value: t, label: t })),
    ],
    [typeOptions],
  );

  const describeRL = useCallback((v: RLFilters) => {
    const items: { label: string; value: string }[] = [];
    if (v.searchInput.trim()) items.push({ label: "Nome ou email", value: v.searchInput.trim() });
    if (v.period !== "all") {
      const opt = PERIOD_OPTIONS.find((o) => o.value === v.period);
      items.push({ label: "Período", value: opt?.label ?? v.period });
    }
    if (v.type !== "all") items.push({ label: "Tipo de notificação", value: v.type });
    if (v.sinceOverride) items.push({ label: "Desde (link de alerta)", value: v.sinceOverride });
    return items;
  }, []);

  const handlePageSizeChange = (value: string) => {
    const n = Number(value);
    if (!(VALID_PAGE_SIZES as readonly number[]).includes(n)) return;
    f.setPageSizeState(n as PageSize);
    setPage(1);
  };

  const selectPerson = (term: string) => {
    if (!term) return;
    f.setSearchInput(term);
    f.setDebouncedSearch(term);
    announce(`Filtrando por ${term}`);
  };

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Limites de notificação atingidos
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const showPagination = totalCount > f.pageSize;

  return (
    <div className="space-y-4">
      <RateLimitHitsSummaryCard onFilterRecipient={selectPerson} reloadKey={summaryReloadKey} />
      <Card className="shadow-card">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Limites de notificação atingidos
            </CardTitle>
            <CardDescription>
              {`Tentativas que excederam ${NOTIFY_USER_RATE_LIMIT} notificações/minuto. Útil para detectar loops ou abuso.`}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                f.setSearchParams({ tab: "audit", view: "cleanup-diagnostics" }, { replace: true })
              }
            >
              <Activity className="h-4 w-4 mr-2" />
              Diagnóstico de cleanup
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                reload();
                setSummaryReloadKey((k) => k + 1);
              }}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {f.sinceOverride && (
            <AlertSinceBanner since={f.sinceOverride} onClear={f.clearSinceOverride} />
          )}

          <RateLimitFiltersBar
            searchInput={f.searchInput}
            onSearchChange={f.setSearchInput}
            period={f.period}
            onPeriodChange={f.setPeriod}
            type={f.type}
            onTypeChange={f.setType}
            typeOptions={typeSelectOptions}
            sort={sort}
            onSortChange={setSort}
            hasFilters={f.hasFilters}
            rlFilters={f.rlFilters}
            describeRL={describeRL}
            onClearFilters={f.clearFilters}
            onRestore={f.restoreRL}
          />

          {typesError && (
            <p className="mb-3 text-sm text-destructive">
              Não foi possível carregar os tipos de notificação: {typesError}
            </p>
          )}

          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
          ) : entries.length === 0 ? (
            f.hasFilters ? (
              <EmptyState
                icon={Search}
                title="Nenhum hit corresponde aos filtros"
                description="Ajuste os filtros de busca, período ou tipo para ver mais resultados."
                cta="Limpar filtros"
                onAction={f.clearFilters}
              />
            ) : (
              <EmptyState
                icon={AlertTriangle}
                title="Nenhum limite atingido"
                description={`Quando alguém ultrapassar ${NOTIFY_USER_RATE_LIMIT} notificações por minuto, aparecerá aqui.`}
              />
            )
          ) : (
            <>
              <RateLimitTable entries={entries} />
              <RateLimitPagination
                page={page}
                totalPages={totalPages}
                totalCount={totalCount}
                pageSize={f.pageSize}
                setPage={setPage}
                onPageSizeChange={handlePageSizeChange}
                showPagination={showPagination}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
