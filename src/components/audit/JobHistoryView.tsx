import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, Calendar, Minus, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { useCronJobs } from "@/hooks/useCronJobs";
import { useCronJobHistory } from "@/hooks/useCronJobHistory";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const WINDOW_OPTIONS = [
  { value: "60", label: "Última 1h" },
  { value: "360", label: "Últimas 6h" },
  { value: "1440", label: "Últimas 24h" },
  { value: "10080", label: "Últimos 7 dias" },
];

function statusVariant(status: string): "default" | "destructive" | "secondary" | "outline" {
  if (status === "succeeded") return "default";
  if (status === "failed") return "destructive";
  if (status === "running") return "secondary";
  return "outline";
}

function bulletColor(status: string): string {
  if (status === "succeeded") return "bg-green-500";
  if (status === "failed") return "bg-destructive";
  return "bg-muted-foreground";
}

function truncate(text: string | null, n: number) {
  if (!text) return "—";
  return text.length > n ? `${text.slice(0, n)}…` : text;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

function formatAbsolute(ts: string): string {
  try {
    return new Date(ts).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return ts;
  }
}

const WINDOW_LABELS: Record<string, string> = {
  "60": "vs. 1h anterior",
  "360": "vs. 6h anteriores",
  "1440": "vs. 24h anteriores",
  "10080": "vs. 7 dias anteriores",
};

interface DeltaInfo {
  pct: number | null;
  direction: "up" | "down" | "flat";
}

function computeDelta(current: number, previous: number): DeltaInfo {
  if (previous <= 0 || !isFinite(previous)) return { pct: null, direction: "flat" };
  const pct = ((current - previous) / previous) * 100;
  const direction = Math.abs(pct) < 1 ? "flat" : pct > 0 ? "up" : "down";
  return { pct, direction };
}

function DeltaBadge({
  delta,
  goodWhenDown = true,
  windowLabel,
}: {
  delta: DeltaInfo;
  goodWhenDown?: boolean;
  windowLabel: string;
}) {
  if (delta.pct === null) {
    return <p className="text-[11px] text-muted-foreground mt-1">Sem dados {windowLabel}</p>;
  }
  const Icon = delta.direction === "up" ? ArrowUp : delta.direction === "down" ? ArrowDown : Minus;
  const isImprovement =
    delta.direction === "flat"
      ? null
      : goodWhenDown
        ? delta.direction === "down"
        : delta.direction === "up";
  const significant = Math.abs(delta.pct) >= 10;
  const colorClass =
    isImprovement === null
      ? "text-muted-foreground"
      : isImprovement
        ? "text-green-600 dark:text-green-500"
        : significant
          ? "text-destructive"
          : "text-amber-600 dark:text-amber-500";
  const sign = delta.pct > 0 ? "+" : "";
  return (
    <p
      className={cn("text-[11px] mt-1 flex items-center gap-0.5 font-medium", colorClass)}
      aria-label={`Variação ${windowLabel}: ${sign}${delta.pct.toFixed(1)} por cento`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>
        {sign}
        {delta.pct.toFixed(1)}% {windowLabel}
      </span>
    </p>
  );
}

export function JobHistoryView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const jobidParam = searchParams.get("jobid");
  const minutesParam = searchParams.get("minutes") ?? "1440";
  const jobid = jobidParam ? Number(jobidParam) : null;
  const minutes = Number(minutesParam);

  const { jobs, loading: jobsLoading, isAdmin } = useCronJobs();
  const { entries: allEntries, loading, error, reload } = useCronJobHistory({ jobid, minutes });

  const selectedJob = useMemo(() => jobs.find((j) => j.jobid === jobid) ?? null, [jobs, jobid]);

  const jobOptions = useMemo(
    () => jobs.map((j) => ({ value: String(j.jobid), label: j.jobname ?? `job#${j.jobid}` })),
    [jobs],
  );

  // Split entries into current period (last `minutes`) vs previous period (minutes..2*minutes ago)
  const { entries, previousEntries, cutoffMs } = useMemo(() => {
    const cutoff = Date.now() - minutes * 60 * 1000;
    const current: typeof allEntries = [];
    const previous: typeof allEntries = [];
    for (const e of allEntries) {
      const t = new Date(e.start_time).getTime();
      if (t >= cutoff) current.push(e);
      else previous.push(e);
    }
    return { entries: current, previousEntries: previous, cutoffMs: cutoff };
  }, [allEntries, minutes]);

  const computeStats = (rows: typeof allEntries) => {
    const total = rows.length;
    const succeeded = rows.filter((e) => e.status === "succeeded").length;
    const succeededPct = total > 0 ? (succeeded / total) * 100 : 0;
    const durations = rows.map((e) => e.duration_s).filter((d): d is number => d != null);
    const avg = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
    const p95 = percentile([...durations].sort((a, b) => a - b), 95);
    return { total, succeededPct, avg, p95, hasDurations: durations.length > 0 };
  };

  const metrics = useMemo(() => {
    const current = computeStats(entries);
    const previous = computeStats(previousEntries);
    const lastFailureEntry = entries.find(
      (e) => e.status !== "succeeded" && e.status !== "running" && e.status !== "starting",
    );
    return { ...current, lastFailure: lastFailureEntry?.start_time ?? null, previous };
  }, [entries, previousEntries]);

  const succeededVariant = metrics.succeededPct === 100
    ? "default"
    : metrics.succeededPct >= 90
      ? "secondary"
      : "destructive";

  const handleJobChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("jobid", value);
    setSearchParams(next, { replace: true });
  };

  const handleWindowChange = (value: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("minutes", value);
    setSearchParams(next, { replace: true });
  };

  const handleBack = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("view");
    next.delete("jobid");
    next.delete("minutes");
    setSearchParams(next, { replace: true });
  };

  const handleInvestigate = (runid: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("view", "runs");
    next.set("runid", String(runid));
    next.delete("jobid");
    next.delete("minutes");
    setSearchParams(next, { replace: true });
  };

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Histórico do job
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" onClick={handleBack} className="-ml-2 h-8">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Voltar para auditoria
          </Button>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Histórico do job: <span className="font-mono text-base">{selectedJob?.jobname ?? "—"}</span>
          </CardTitle>
          <CardDescription>
            Linha do tempo de execuções para investigação detalhada. Clique em <strong>Investigar</strong> para abrir a execução na aba de runs.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Filtros */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Job</label>
            <NativeSelect
              value={jobid != null ? String(jobid) : ""}
              onValueChange={handleJobChange}
              options={jobOptions}
              placeholder={jobsLoading ? "Carregando jobs…" : "Selecione um job"}
              aria-label="Selecionar job"
              disabled={jobsLoading || jobOptions.length === 0}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Janela</label>
            <NativeSelect
              value={String(minutes)}
              onValueChange={handleWindowChange}
              options={WINDOW_OPTIONS}
              aria-label="Selecionar janela de tempo"
            />
          </div>
        </div>

        {/* Métricas */}
        <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Total de execuções</p>
            <p className="text-2xl font-semibold mt-1">{metrics.total}</p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {metrics.previous.total > 0 ? `${metrics.previous.total} no período anterior` : "—"}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">% succeeded</p>
            <div className="mt-1">
              <Badge variant={succeededVariant} className="text-base px-2.5 py-1">
                {metrics.total > 0 ? `${metrics.succeededPct.toFixed(0)}%` : "—"}
              </Badge>
            </div>
            {metrics.total > 0 && (
              <DeltaBadge
                delta={computeDelta(metrics.succeededPct, metrics.previous.succeededPct)}
                goodWhenDown={false}
                windowLabel={WINDOW_LABELS[String(minutes)] ?? "vs. período anterior"}
              />
            )}
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Duração média</p>
            <p className="text-base font-semibold mt-1 font-mono">
              {metrics.hasDurations ? `${metrics.avg.toFixed(2)}s` : "—"}
            </p>
            {metrics.hasDurations && (
              <DeltaBadge
                delta={computeDelta(metrics.avg, metrics.previous.avg)}
                goodWhenDown
                windowLabel={WINDOW_LABELS[String(minutes)] ?? "vs. período anterior"}
              />
            )}
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Duração p95</p>
            <p className="text-base font-semibold mt-1 font-mono">
              {metrics.hasDurations ? `${metrics.p95.toFixed(2)}s` : "—"}
            </p>
            {metrics.hasDurations && (
              <DeltaBadge
                delta={computeDelta(metrics.p95, metrics.previous.p95)}
                goodWhenDown
                windowLabel={WINDOW_LABELS[String(minutes)] ?? "vs. período anterior"}
              />
            )}
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Última falha</p>
            <p className="text-sm font-medium mt-2">
              {metrics.lastFailure
                ? safeFormatDistanceToNow(metrics.lastFailure, { addSuffix: true, locale: ptBR })
                : "—"}
            </p>
          </div>
        </div>

        {/* Timeline */}
        {jobid == null ? (
          <EmptyState
            icon={Calendar}
            title="Selecione um job"
            description="Escolha um job no seletor acima para ver o histórico de execuções."
          />
        ) : loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Nenhuma execução nesta janela"
            description="Tente uma janela maior ou verifique se o job está ativo."
          />
        ) : (
          <ol className="relative space-y-0" aria-label="Linha do tempo de execuções">
            {entries.map((e, idx) => {
              const isLast = idx === entries.length - 1;
              return (
                <li key={e.runid} className="relative flex gap-4 pb-6">
                  {/* Bullet + connector */}
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        "mt-1.5 h-3 w-3 rounded-full ring-4 ring-background",
                        bulletColor(e.status),
                      )}
                      aria-hidden="true"
                    />
                    {!isLast && (
                      <span className="w-px flex-1 bg-border" aria-hidden="true" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-2">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-sm font-medium">{formatAbsolute(e.start_time)}</span>
                      <span className="text-xs text-muted-foreground">
                        ({safeFormatDistanceToNow(e.start_time, { addSuffix: true, locale: ptBR })})
                      </span>
                      <Badge variant={statusVariant(e.status)}>{e.status}</Badge>
                      <span className="text-xs font-mono text-muted-foreground">
                        {e.duration_s != null ? `${e.duration_s.toFixed(2)}s` : "—"}
                      </span>
                    </div>
                    <p
                      className="text-sm text-muted-foreground mb-2"
                      title={e.return_message ?? undefined}
                    >
                      {truncate(e.return_message, 120)}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleInvestigate(e.runid)}
                      aria-label={`Investigar execução ${e.runid}`}
                    >
                      <Search className="h-3.5 w-3.5 mr-1.5" />
                      Investigar
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
