import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, Calendar, History, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { NativeSelect } from "@/components/ui/native-select";
import { useCronJobs, type CronJobStatus } from "@/hooks/useCronJobs";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ptBR } from "date-fns/locale";
import { JobDetailsSheet } from "./JobDetailsSheet";
import { AnalyzeHotTablesCard } from "./AnalyzeHotTablesCard";
import { SlowQueriesCard } from "./SlowQueriesCard";
import { DbStorageCard } from "./DbStorageCard";
import { DbConnectionsCard } from "./DbConnectionsCard";

function statusVariant(status: string | null): "default" | "destructive" | "secondary" | "outline" {
  if (status === "succeeded") return "default";
  if (status === "failed") return "destructive";
  if (status === "running") return "secondary";
  return "outline";
}

function truncate(text: string | null, n: number) {
  if (!text) return "—";
  return text.length > n ? `${text.slice(0, n)}…` : text;
}

const WINDOW_OPTIONS = [
  { value: "15", label: "Últimos 15 min" },
  { value: "30", label: "Últimos 30 min" },
  { value: "60", label: "Últimos 60 min" },
  { value: "120", label: "Últimos 120 min" },
];

export function CronJobsTab() {
  const { jobs, loading, error, isAdmin, reload } = useCronJobs();
  const [searchParams, setSearchParams] = useSearchParams();
  const [failedWindowMin, setFailedWindowMin] = useState<number>(60);
  const [highlightedJobId, setHighlightedJobId] = useState<number | null>(null);
  const [selectedJob, setSelectedJob] = useState<CronJobStatus | null>(null);
  const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());

  const openHistory = (jobid: number) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "audit");
    next.set("view", "job-history");
    next.set("jobid", String(jobid));
    next.delete("runid");
    setSearchParams(next, { replace: true });
  };

  const metrics = useMemo(() => {
    const total = jobs.length;
    const active = jobs.filter((j) => j.active).length;
    const lastFailure = jobs
      .filter((j) => j.last_status === "failed" && j.last_start_time)
      .map((j) => new Date(j.last_start_time!).getTime())
      .sort((a, b) => b - a)[0];
    return { total, active, lastFailure: lastFailure ? new Date(lastFailure) : null };
  }, [jobs]);

  const recentFailures = useMemo(() => {
    const now = Date.now();
    const windowMs = failedWindowMin * 60_000;
    return jobs
      .filter((j) => {
        if (j.last_status !== "failed" || !j.last_start_time) return false;
        const t = new Date(j.last_start_time).getTime();
        if (Number.isNaN(t)) return false;
        return now - t <= windowMs;
      })
      .sort(
        (a, b) =>
          new Date(b.last_start_time!).getTime() - new Date(a.last_start_time!).getTime(),
      );
  }, [jobs, failedWindowMin]);

  const goToJob = (jobid: number) => {
    const row = rowRefs.current.get(jobid);
    if (!row) return;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.setAttribute("tabindex", "-1");
    row.focus({ preventScroll: true });
    setHighlightedJobId(jobid);
    window.setTimeout(() => {
      setHighlightedJobId((curr) => (curr === jobid ? null : curr));
    }, 2500);
  };

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Jobs agendados (pg_cron)
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const visibleFailures = recentFailures.slice(0, 5);
  const extraFailures = Math.max(0, recentFailures.length - visibleFailures.length);

  return (
    <div className="space-y-6">
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Jobs agendados (pg_cron)
          </CardTitle>
          <CardDescription>
            Visão geral dos jobs registrados em <code className="text-xs">cron.job</code> e o resultado da última execução de cada um.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <AnalyzeHotTablesCard />
        {recentFailures.length > 0 && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-lg border border-destructive/50 bg-destructive/10 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-destructive mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-destructive">
                    {recentFailures.length} job{recentFailures.length > 1 ? "s" : ""} falharam nos últimos {failedWindowMin} min
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Clique em "Ir para linha" para localizar o job na tabela abaixo.
                  </p>
                </div>
              </div>
              <div className="min-w-[180px]">
                <NativeSelect
                  aria-label="Janela de detecção de falhas"
                  value={String(failedWindowMin)}
                  onValueChange={(v) => setFailedWindowMin(Number(v))}
                  options={WINDOW_OPTIONS}
                />
              </div>
            </div>
            <ul className="space-y-1.5">
              {visibleFailures.map((j) => (
                <li
                  key={j.jobid}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-background/60 px-3 py-2"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono text-sm truncate">{j.jobname ?? `job#${j.jobid}`}</span>
                    <Badge variant="destructive" className="text-xs">{j.last_status}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {safeFormatDistanceToNow(j.last_start_time, { addSuffix: true, locale: ptBR })}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToJob(j.jobid)}
                    aria-label={`Ir para a linha do job ${j.jobname ?? j.jobid}`}
                  >
                    Ir para linha
                  </Button>
                </li>
              ))}
              {extraFailures > 0 && (
                <li className="text-xs text-muted-foreground px-3">+{extraFailures} outras falhas na janela</li>
              )}
            </ul>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Total de jobs</p>
            <p className="text-2xl font-semibold mt-1">{metrics.total}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Ativos</p>
            <div className="mt-1">
              <Badge variant="default" className="text-base px-2.5 py-1">
                {metrics.active}
              </Badge>
            </div>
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

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Nenhum job agendado"
            description="Jobs registrados em pg_cron aparecerão aqui."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead>Ativo</TableHead>
                  <TableHead>Última execução</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Duração</TableHead>
                  <TableHead>Mensagem</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((j) => (
                  <TableRow
                    key={j.jobid}
                    ref={(el) => {
                      if (el) rowRefs.current.set(j.jobid, el);
                      else rowRefs.current.delete(j.jobid);
                    }}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("button, a")) return;
                      setSelectedJob(j);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        if ((e.target as HTMLElement).closest("button, a")) return;
                        e.preventDefault();
                        setSelectedJob(j);
                      }
                    }}
                    className={cn(
                      "outline-none transition-shadow cursor-pointer hover:bg-muted/50",
                      highlightedJobId === j.jobid &&
                        "ring-2 ring-destructive ring-offset-2 ring-offset-background bg-destructive/5",
                    )}
                  >
                    <TableCell className="text-sm font-mono" title={j.command ?? undefined}>
                      {j.jobname ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm font-mono whitespace-nowrap">{j.schedule}</TableCell>
                    <TableCell>
                      <Badge variant={j.active ? "default" : "outline"}>{j.active ? "Sim" : "Não"}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {j.last_start_time
                        ? safeFormatDistanceToNow(j.last_start_time, { addSuffix: true, locale: ptBR })
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {j.last_status ? (
                        <Badge variant={statusVariant(j.last_status)}>{j.last_status}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {j.last_duration_s != null ? `${j.last_duration_s.toFixed(2)}s` : "—"}
                    </TableCell>
                    <TableCell
                      className="text-xs text-muted-foreground max-w-md"
                      title={j.last_message ?? undefined}
                    >
                      {truncate(j.last_message, 80)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openHistory(j.jobid)}
                        aria-label={`Ver histórico do job ${j.jobname ?? j.jobid}`}
                      >
                        <History className="h-3.5 w-3.5 mr-1.5" />
                        Histórico
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <JobDetailsSheet
        job={selectedJob}
        onOpenChange={(open) => !open && setSelectedJob(null)}
        onOpenHistory={(id) => {
          setSelectedJob(null);
          openHistory(id);
        }}
      />
    </Card>
    <SlowQueriesCard />
    <DbStorageCard />
    <DbConnectionsCard />
    </div>
  );
}
