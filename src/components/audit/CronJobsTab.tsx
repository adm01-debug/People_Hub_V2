import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Calendar, History, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCronJobs } from "@/hooks/useCronJobs";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { ptBR } from "date-fns/locale";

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

export function CronJobsTab() {
  const { jobs, loading, error, isAdmin, reload } = useCronJobs();
  const [searchParams, setSearchParams] = useSearchParams();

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

  return (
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
                  <TableRow key={j.jobid}>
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
    </Card>
  );
}
