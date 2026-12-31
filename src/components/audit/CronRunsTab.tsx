import { useEffect, useMemo, useRef, useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock, History, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NativeSelect } from "@/components/ui/native-select";
import { useCronRuns } from "@/hooks/useCronRuns";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { ClearFiltersAction } from "@/components/filters/ClearFiltersAction";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

const WINDOW_OPTIONS = [
  { value: "60", label: "60 min" },
  { value: "360", label: "6 h" },
  { value: "1440", label: "24 h" },
];

const WINDOW_LABELS: Record<string, string> = {
  "60": "60 min",
  "360": "6 h",
  "1440": "24 h",
};

const STATUS_OPTIONS = [
  { value: "all", label: "Todos" },
  { value: "succeeded", label: "succeeded" },
  { value: "failed", label: "failed" },
  { value: "running", label: "running" },
  { value: "starting", label: "starting" },
];

function statusVariant(status: string): "default" | "destructive" | "secondary" | "outline" {
  if (status === "succeeded") return "default";
  if (status === "failed") return "destructive";
  if (status === "running") return "secondary";
  return "outline";
}

function truncate(text: string | null, n: number) {
  if (!text) return "—";
  return text.length > n ? `${text.slice(0, n)}…` : text;
}

export function CronRunsTab() {
  const [minutes, setMinutes] = useState(60);
  const { entries, loading, error, isAdmin, reload } = useCronRuns({ minutes });
  const windowLabel = WINDOW_LABELS[String(minutes)] ?? `${minutes} min`;
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightRunId = searchParams.get("runid");

  const openJobHistory = (jobid: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "audit");
    next.set("view", "job-history");
    next.set("jobid", String(jobid));
    next.delete("runid");
    setSearchParams(next, { replace: true });
  };
  const highlightedRowRef = useRef<HTMLTableRowElement | null>(null);

  type CronFilters = { jobFilter: string; statusFilter: string };
  const DEFAULTS: CronFilters = { jobFilter: "all", statusFilter: "all" };
  const validate = useCallback((raw: unknown): CronFilters | null => {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    return {
      jobFilter: typeof r.jobFilter === "string" ? r.jobFilter : DEFAULTS.jobFilter,
      statusFilter: typeof r.statusFilter === "string" ? r.statusFilter : DEFAULTS.statusFilter,
    };
  }, []);
  const { values: filters, setValues: setFilters, restore } = useViewPreferences<CronFilters>(
    "cron-runs:filters",
    DEFAULTS,
    validate,
  );
  const { jobFilter, statusFilter } = filters;
  const setJobFilter = (v: string) => setFilters((p) => ({ ...p, jobFilter: v }));
  const setStatusFilter = (v: string) => setFilters((p) => ({ ...p, statusFilter: v }));

  useEffect(() => {
    if (highlightRunId && highlightedRowRef.current) {
      highlightedRowRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightRunId, entries]);

  const jobOptions = useMemo(() => {
    const names = Array.from(new Set(entries.map((e) => e.jobname ?? "—"))).sort();
    return [
      { value: "all", label: "Todos" },
      ...names.map((n) => ({ value: n, label: n })),
    ];
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      const jname = e.jobname ?? "—";
      if (jobFilter !== "all" && jname !== jobFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      return true;
    });
  }, [entries, jobFilter, statusFilter]);

  const metrics = useMemo(() => {
    const total = filtered.length;
    const succeeded = filtered.filter((e) => e.status === "succeeded").length;
    const succeededPct = total > 0 ? (succeeded / total) * 100 : 0;
    const durations = filtered.map((e) => e.duration_s).filter((d): d is number => d != null);
    const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    return { total, succeededPct, avgDuration };
  }, [filtered]);

  const succeededVariant = metrics.succeededPct === 100
    ? "default"
    : metrics.succeededPct >= 90
      ? "secondary"
      : "destructive";

  const clearFilters = useCallback(() => {
    setFilters(DEFAULTS);
  }, [setFilters]);

  const describeFilters = useCallback((v: CronFilters) => {
    const items: { label: string; value: string }[] = [];
    if (v.jobFilter !== "all") items.push({ label: "Job agendado", value: v.jobFilter });
    if (v.statusFilter !== "all") {
      const opt = STATUS_OPTIONS.find((o) => o.value === v.statusFilter);
      items.push({ label: "Status", value: opt?.label ?? v.statusFilter });
    }
    return items;
  }, []);

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Execuções de jobs agendados
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const hasFilters = jobFilter !== "all" || statusFilter !== "all";

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Execuções de jobs agendados
          </CardTitle>
          <CardDescription>
            Últimos {windowLabel} de <code className="text-xs">cron.job_run_details</code>. Janela rolante.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <NativeSelect
            value={String(minutes)}
            onValueChange={(v) => setMinutes(Number(v))}
            options={WINDOW_OPTIONS}
            aria-label="Janela de tempo"
            className="w-[110px]"
          />
          <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Métricas agregadas */}
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Total de execuções</p>
            <p className="text-2xl font-semibold mt-1">{metrics.total}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">% succeeded</p>
            <div className="mt-1">
              <Badge variant={succeededVariant} className="text-base px-2.5 py-1">
                {metrics.total > 0 ? `${metrics.succeededPct.toFixed(0)}%` : "—"}
              </Badge>
            </div>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Duração média</p>
            <p className="text-2xl font-semibold mt-1">
              {metrics.total > 0 ? `${metrics.avgDuration.toFixed(2)}s` : "—"}
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Job</label>
            <NativeSelect
              value={jobFilter}
              onValueChange={setJobFilter}
              options={jobOptions}
              aria-label="Filtrar por job"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Status</label>
            <NativeSelect
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={STATUS_OPTIONS}
              aria-label="Filtrar por status"
            />
          </div>
        </div>
        {hasFilters && (
          <div className="flex justify-end">
            <ClearFiltersAction
              current={filters}
              describe={describeFilters}
              onClear={clearFilters}
              onRestore={restore}
              hasActiveFilters={hasFilters}
              clearedStorageKeys={["view-prefs:cron-runs:filters"]}
            />
          </div>
        )}

        {/* Tabela */}
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={`Nenhuma execução nos últimos ${windowLabel}`}
            description="Jobs agendados aparecerão aqui assim que rodarem."
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="Nenhum resultado para os filtros"
            description="Ajuste ou limpe os filtros para ver as execuções."
            cta="Limpar filtros"
            onAction={clearFilters}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Duração</TableHead>
                  <TableHead>Mensagem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((e) => {
                  const isFailure = e.status !== "succeeded" && e.status !== "running" && e.status !== "starting";
                  const isHighlighted = highlightRunId != null && String(e.runid) === highlightRunId;
                  return (
                  <TableRow
                    key={e.runid}
                    ref={isHighlighted ? highlightedRowRef : undefined}
                    className={cn(
                      isFailure && "border-l-4 border-l-destructive",
                      isHighlighted && "bg-primary/10 ring-2 ring-primary/40",
                    )}
                  >
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(e.start_time), { addSuffix: true, locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <span>{e.jobname ?? "—"}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => openJobHistory(e.jobid)}
                          title="Ver histórico deste job"
                          aria-label={`Ver histórico do job ${e.jobname ?? e.jobid}`}
                        >
                          <History className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(e.status)}>{e.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {e.duration_s != null ? `${e.duration_s.toFixed(2)}s` : "—"}
                    </TableCell>
                    <TableCell
                      className="text-xs text-muted-foreground max-w-md"
                      title={e.return_message ?? undefined}
                    >
                      {truncate(e.return_message, 80)}
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
