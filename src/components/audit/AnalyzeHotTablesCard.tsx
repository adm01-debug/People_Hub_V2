import { useMemo } from "react";
import { Activity, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCronJobs, type CronJobStatus } from "@/hooks/useCronJobs";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const JOB_NAME = "analyze-hot-tables-weekly";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STALE_MS = 8 * 24 * 60 * 60 * 1000; // >8 dias sem rodar = stale

interface Props {
  className?: string;
}

/**
 * Card compacto de saúde do job semanal `analyze-hot-tables-weekly`.
 *
 * Exibe: status da última execução, quando rodou, próxima janela estimada
 * (last_start + 7 dias) e alerta visual quando o job está "stale" — não
 * executou dentro da janela esperada.
 *
 * Sem chamadas de rede próprias: reaproveita o cache do `useCronJobs`,
 * já consumido por `CronJobsTab`, filtrando pelo `jobname`.
 */
export function AnalyzeHotTablesCard({ className }: Props) {
  const { jobs, loading, isAdmin } = useCronJobs();

  const job = useMemo<CronJobStatus | null>(
    () => jobs.find((j) => j.jobname === JOB_NAME) ?? null,
    [jobs],
  );

  const derived = useMemo(() => {
    if (!job?.last_start_time) return { nextRun: null as Date | null, isStale: false };
    const last = new Date(job.last_start_time).getTime();
    if (Number.isNaN(last)) return { nextRun: null as Date | null, isStale: false };
    return {
      nextRun: new Date(last + WEEK_MS),
      isStale: Date.now() - last > STALE_MS,
    };
  }, [job]);

  if (!isAdmin) return null;

  if (loading) {
    return <Skeleton className={cn("h-24 w-full rounded-lg", className)} />;
  }

  const status = job?.last_status ?? null;
  const succeeded = status === "succeeded";
  const failed = status === "failed";

  return (
    <div
      className={cn(
        "rounded-lg border p-4 space-y-3",
        derived.isStale || failed
          ? "border-destructive/50 bg-destructive/5"
          : "border-border bg-card",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          <Activity className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">Estatísticas do otimizador (ANALYZE semanal)</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Job <code className="text-overline">{JOB_NAME}</code> — mantém o planner do PostgreSQL atualizado nas tabelas quentes.
            </p>
          </div>
        </div>
        {job ? (
          <Badge
            variant={succeeded ? "default" : failed ? "destructive" : "outline"}
            className="shrink-0"
          >
            {succeeded && <CheckCircle2 className="h-3 w-3 mr-1" />}
            {failed && <XCircle className="h-3 w-3 mr-1" />}
            {status ?? "sem execuções"}
          </Badge>
        ) : (
          <Badge variant="outline" className="shrink-0">
            não agendado
          </Badge>
        )}
      </div>

      {job && (
        <div className="grid gap-2 sm:grid-cols-3 text-xs">
          <div className="rounded border bg-background/60 p-2">
            <p className="text-muted-foreground">Última execução</p>
            <p className="font-medium mt-0.5">
              {job.last_start_time
                ? safeFormatDistanceToNow(job.last_start_time, { addSuffix: true, locale: ptBR })
                : "nunca"}
            </p>
          </div>
          <div className="rounded border bg-background/60 p-2">
            <p className="text-muted-foreground">Duração</p>
            <p className="font-mono font-medium mt-0.5">
              {job.last_duration_s != null ? `${job.last_duration_s.toFixed(2)}s` : "—"}
            </p>
          </div>
          <div className="rounded border bg-background/60 p-2 flex items-start gap-1.5">
            <Clock className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-muted-foreground">Próxima janela</p>
              <p className="font-medium mt-0.5">
                {derived.nextRun
                  ? safeFormatDistanceToNow(derived.nextRun, { addSuffix: true, locale: ptBR })
                  : "domingos 03:15 UTC"}
              </p>
            </div>
          </div>
        </div>
      )}

      {derived.isStale && (
        <p className="text-xs text-destructive font-medium">
          ⚠ O job não roda há mais de 8 dias. Verifique se o pg_cron está saudável.
        </p>
      )}
    </div>
  );
}
