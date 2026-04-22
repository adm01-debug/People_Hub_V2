import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, RefreshCw, Activity, Search, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useRateLimitHits, type RateLimitHitEntry, type RateLimitHitsPeriod, type RateLimitHitsSortBy, type RateLimitHitsSortDir } from "@/hooks/useRateLimitHits";
import { useRateLimitHitTypes } from "@/hooks/useRateLimitHitTypes";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { ClearFiltersAction } from "@/components/filters/ClearFiltersAction";
import { RateLimitHitsSummaryCard } from "@/components/audit/RateLimitHitsSummaryCard";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

function PersonCell({
  uuid,
  name,
  email,
  fallbackLabel,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
  fallbackLabel?: string;
}) {
  if (!uuid) {
    return <span className="text-xs text-muted-foreground">{fallbackLabel ?? "—"}</span>;
  }
  if (!name && !email) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-xs font-mono text-muted-foreground cursor-help">
            {uuid.slice(0, 8)}…
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <span className="font-mono text-xs">{uuid}</span>
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex flex-col leading-tight cursor-help">
          <span className="text-sm font-medium">{name ?? "—"}</span>
          {email && <span className="text-xs text-muted-foreground">{email}</span>}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-mono text-xs">{uuid}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function buildPageList(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 2);
  const end = Math.min(total - 1, current + 2);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

const PERIOD_OPTIONS: { value: RateLimitHitsPeriod; label: string }[] = [
  { value: "all", label: "Todos os períodos" },
  { value: "1h", label: "Última 1 hora" },
  { value: "today", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
];

const VALID_PERIODS: RateLimitHitsPeriod[] = ["all", "1h", "today", "7d", "30d"];

type SortKey = "recent" | "oldest" | "most_hits" | "least_hits";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "oldest", label: "Mais antigos" },
  { value: "most_hits", label: "Mais hits" },
  { value: "least_hits", label: "Menos hits" },
];

function sortKeyToParams(key: SortKey): { sortBy: RateLimitHitsSortBy; sortDir: RateLimitHitsSortDir } {
  switch (key) {
    case "oldest":
      return { sortBy: "created_at", sortDir: "asc" };
    case "most_hits":
      return { sortBy: "hit_count", sortDir: "desc" };
    case "least_hits":
      return { sortBy: "hit_count", sortDir: "asc" };
    case "recent":
    default:
      return { sortBy: "created_at", sortDir: "desc" };
  }
}

function isValidIsoDate(value: string): boolean {
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

const VALID_PAGE_SIZES = [25, 50, 100] as const;
type PageSize = (typeof VALID_PAGE_SIZES)[number];
const DEFAULT_PAGE_SIZE: PageSize = 25;

const PAGE_SIZE_OPTIONS = VALID_PAGE_SIZES.map((n) => ({
  value: String(n),
  label: `${n} por página`,
}));

export function RateLimitHitsTab() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Initial state derived from URL (e.g. when arriving from a rate-limit alert link).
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
    return (VALID_PAGE_SIZES as readonly number[]).includes(ps) ? (ps as PageSize) : DEFAULT_PAGE_SIZE;
  })();
  const initialPage: number = (() => {
    const p = Number(searchParams.get("page"));
    return Number.isInteger(p) && p >= 1 ? p : 1;
  })();

  type RLFilters = {
    searchInput: string;
    period: RateLimitHitsPeriod;
    type: string;
    sinceOverride: string | null;
  };
  const RL_DEFAULTS: RLFilters = { searchInput: "", period: "all", type: "all", sinceOverride: null };
  const validateRL = useCallback((raw: unknown): RLFilters | null => {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    const periodOk = (VALID_PERIODS as string[]).includes(r.period as string)
      ? (r.period as RateLimitHitsPeriod)
      : "all";
    return {
      searchInput: typeof r.searchInput === "string" ? r.searchInput : "",
      period: periodOk,
      type: typeof r.type === "string" ? r.type : "all",
      sinceOverride: typeof r.sinceOverride === "string" ? r.sinceOverride : null,
    };
  }, []);

  const {
    values: rlFilters,
    setValues: setRLFilters,
    restore: restoreRLFilters,
  } = useViewPreferences<RLFilters>("rate-limit-hits:filters", RL_DEFAULTS, validateRL);

  // URL alert deep-links take precedence on first mount.
  const initialEffectivePeriod = (initialSinceOverride || searchParams.get("period")) ? initialPeriod : rlFilters.period;
  const initialEffectiveSince = initialSinceOverride ?? rlFilters.sinceOverride;

  const [searchInput, setSearchInputState] = useState(rlFilters.searchInput);
  const [debouncedSearch, setDebouncedSearch] = useState(rlFilters.searchInput.trim());
  const [period, setPeriodState] = useState<RateLimitHitsPeriod>(initialEffectivePeriod);
  const [type, setTypeState] = useState<string>(rlFilters.type);
  const [sinceOverride, setSinceOverrideState] = useState<string | null>(initialEffectiveSince);
  const [summaryReloadKey, setSummaryReloadKey] = useState(0);
  const [sort, setSort] = useState<SortKey>("recent");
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

  // Pull cross-device changes back into local component state.
  useEffect(() => {
    setSearchInputState(rlFilters.searchInput);
    setPeriodState(rlFilters.period);
    setTypeState(rlFilters.type);
    setSinceOverrideState(rlFilters.sinceOverride);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rlFilters]);


  // Debounce the search input (300ms) so we don't fire RPC on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { sortBy, sortDir } = sortKeyToParams(sort);
  const { entries, loading, error, isAdmin, reload, page, totalCount, totalPages, setPage } =
    useRateLimitHits({ pageSize, search: debouncedSearch, period, type, sinceOverride, sortBy, sortDir });
  const { types: typeOptions } = useRateLimitHitTypes();
  const announce = useAnnounce();

  // Hydrate initial page from URL once on mount (after the hook is wired up).
  useEffect(() => {
    if (initialPage > 1) setPage(initialPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync page & pageSize to the URL (defaults stay implicit to keep links clean).
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (page > 1) next.set("page", String(page));
    else next.delete("page");
    if (pageSize !== DEFAULT_PAGE_SIZE) next.set("pageSize", String(pageSize));
    else next.delete("pageSize");
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  const handlePageSizeChange = (value: string) => {
    const n = Number(value);
    if (!(VALID_PAGE_SIZES as readonly number[]).includes(n)) return;
    setPageSizeState(n as PageSize);
    setPage(1);
  };

  const hasFilters =
    debouncedSearch !== "" || period !== "all" || type !== "all" || sinceOverride !== null;

  // Announce result count to screen readers when filters take effect.
  useEffect(() => {
    if (loading) return;
    if (!hasFilters) return;
    announce(`${totalCount} resultado${totalCount === 1 ? "" : "s"} encontrado${totalCount === 1 ? "" : "s"}`);
  }, [loading, hasFilters, totalCount, announce]);

  // Announce once on mount when arriving via alert link.
  useEffect(() => {
    if (initialSinceOverride) {
      announce("Filtrado pelo alerta de rate limit");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const typeSelectOptions = useMemo(
    () => [
      { value: "all", label: "Todos os tipos" },
      ...typeOptions.map((t) => ({ value: t, label: t })),
    ],
    [typeOptions],
  );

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

  const handlePeriodChange = (value: RateLimitHitsPeriod) => {
    setPeriod(value);
    // Manual period change overrides any alert-driven `since`.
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

  const selectPerson = (term: string) => {
    if (!term) return;
    setSearchInput(term);
    setDebouncedSearch(term);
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

  const showPagination = totalCount > pageSize;
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);
  const pageList = buildPageList(page, totalPages);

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
              Tentativas que excederam 20 notificações/minuto. Útil para detectar loops ou abuso.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchParams({ tab: "audit", view: "cleanup-diagnostics" }, { replace: true })}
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
        {/* Banner: arriving from a rate-limit alert link */}
        {sinceOverride && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex flex-col gap-2 rounded-md border border-warning/30 bg-warning/10 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 text-warning shrink-0" aria-hidden="true" />
              <span>
                Mostrando hits desde{" "}
                <span className="font-medium">
                  {(() => {
                    const d = new Date(sinceOverride);
                    return Number.isNaN(d.getTime()) ? sinceOverride : format(d, "HH:mm");
                  })()}
                </span>{" "}
                — vindo de alerta de rate limit.
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearSinceOverride}
              aria-label="Limpar filtro do alerta"
              className="shrink-0"
            >
              <X className="h-4 w-4 mr-1" />
              Limpar
            </Button>
          </div>
        )}

        {/* Filters toolbar */}
        <div
          role="search"
          aria-label="Filtros de hits de rate limit"
          className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por nome ou email…"
              aria-label="Buscar por nome ou email"
              className="pl-9"
            />
          </div>
          <div className="sm:w-48">
            <NativeSelect
              value={period}
              onValueChange={(v) => handlePeriodChange(v as RateLimitHitsPeriod)}
              aria-label="Filtrar por período"
              options={PERIOD_OPTIONS}
            />
          </div>
          <div className="sm:w-56">
            <NativeSelect
              value={type}
              onValueChange={(v) => setType(v)}
              aria-label="Filtrar por tipo de notificação"
              options={typeSelectOptions}
            />
          </div>
          <div className="sm:w-44">
            <NativeSelect
              value={sort}
              onValueChange={(v) => setSort(v as SortKey)}
              aria-label="Ordenar por"
              options={SORT_OPTIONS}
            />
          </div>
          {hasFilters && (
            <ClearFiltersAction
              current={rlFilters}
              describe={describeRL}
              onClear={clearFilters}
              onRestore={restoreRL}
              hasActiveFilters={hasFilters}
              className="shrink-0"
              clearedStorageKeys={["view-prefs:rate-limit-hits:filters"]}
            />
          )}
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : entries.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={Search}
              title="Nenhum hit corresponde aos filtros"
              description="Ajuste os filtros de busca, período ou tipo para ver mais resultados."
              cta="Limpar filtros"
              onAction={clearFilters}
            />
          ) : (
            <EmptyState
              icon={AlertTriangle}
              title="Nenhum limite atingido"
              description="Quando alguém ultrapassar 20 notificações por minuto, aparecerá aqui."
            />
          )
        ) : (
          <TooltipProvider delayDuration={200}>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead className="min-w-[180px]">Ator</TableHead>
                    <TableHead className="min-w-[180px]">Destinatário</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Título</TableHead>
                    <TableHead className="text-right">Hits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((e: RateLimitHitEntry) => (
                    <TableRow key={e.id}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <PersonCell
                          uuid={e.actor_id}
                          name={e.actor_name}
                          email={e.actor_email}
                          fallbackLabel="— (sistema)"
                        />
                      </TableCell>
                      <TableCell>
                        <PersonCell
                          uuid={e.user_id}
                          name={e.recipient_name}
                          email={e.recipient_email}
                        />
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{e.type}</Badge>
                      </TableCell>
                      <TableCell className="text-sm max-w-xs truncate">{e.title}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{e.hit_count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="w-40">
                  <NativeSelect
                    value={String(pageSize)}
                    onValueChange={handlePageSizeChange}
                    aria-label="Itens por página"
                    options={PAGE_SIZE_OPTIONS}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  Mostrando <span className="font-medium text-foreground">{rangeStart}</span>–
                  <span className="font-medium text-foreground">{rangeEnd}</span> de{" "}
                  <span className="font-medium text-foreground">{totalCount}</span>
                </p>
              </div>
              {showPagination && (
                <Pagination className="mx-0 w-auto justify-end">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(ev) => {
                          ev.preventDefault();
                          if (page > 1) setPage(page - 1);
                        }}
                        aria-disabled={page === 1}
                        className={page === 1 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                    {pageList.map((p, idx) =>
                      p === "ellipsis" ? (
                        <PaginationItem key={`ellipsis-${idx}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      ) : (
                        <PaginationItem key={p}>
                          <PaginationLink
                            href="#"
                            isActive={p === page}
                            onClick={(ev) => {
                              ev.preventDefault();
                              setPage(p);
                            }}
                          >
                            {p}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(ev) => {
                          ev.preventDefault();
                          if (page < totalPages) setPage(page + 1);
                        }}
                        aria-disabled={page === totalPages}
                        className={page === totalPages ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </div>
          </TooltipProvider>
        )}
      </CardContent>
    </Card>
    </div>
  );
}
