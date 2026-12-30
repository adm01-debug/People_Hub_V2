import { useMemo, useState } from "react";
import { Copy, History, Search } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCronJobHistory } from "@/hooks/useCronJobHistory";
import { useToast } from "@/hooks/use-toast";
import { safeFormatDistanceToNow } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ptBR } from "date-fns/locale";
import type { CronJobStatus } from "@/hooks/useCronJobs";

interface JobDetailsSheetProps {
  job: CronJobStatus | null;
  onOpenChange: (open: boolean) => void;
  onOpenHistory: (jobid: number) => void;
}

const LAST_N_OPTIONS = [
  { value: "5", label: "Últimos 5" },
  { value: "10", label: "Últimos 10" },
  { value: "20", label: "Últimos 20" },
  { value: "50", label: "Últimos 50" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "Todos os status" },
  { value: "succeeded", label: "Apenas sucesso" },
  { value: "failed", label: "Apenas falhas" },
  { value: "running", label: "Em execução" },
];

function statusVariant(status: string | null): "default" | "destructive" | "secondary" | "outline" {
  if (status === "succeeded") return "default";
  if (status === "failed") return "destructive";
  if (status === "running") return "secondary";
  return "outline";
}

function humanizeCron(schedule: string): string | null {
  const s = schedule.trim();
  const everyN = s.match(/^\*\/(\d+)\s+\*\s+\*\s+\*\s+\*$/);
  if (everyN) return `a cada ${everyN[1]} min`;
  if (s === "0 * * * *") return "no início de cada hora";
  if (s === "0 0 * * *") return "uma vez por dia (00:00)";
  if (s === "0 0 * * 0") return "uma vez por semana (domingo)";
  if (s === "* * * * *") return "a cada minuto";
  return null;
}

function percentile(arr: number[], p: number): number | null {
  if (arr.length === 0) return null;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

export function JobDetailsSheet({ job, onOpenChange, onOpenHistory }: JobDetailsSheetProps) {
  const { toast } = useToast();
  const [lastN, setLastN] = useState<number>(10);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  const { entries, loading } = useCronJobHistory({
    jobid: job?.jobid ?? null,
    minutes: 1440,
  });

  const slice = useMemo(() => entries.slice(0, lastN), [entries, lastN]);

  const stats = useMemo(() => {
    if (slice.length === 0) {
      return { total: 0, succeeded: 0, failed: 0, successRate: null as number | null, avgS: null as number | null, p95S: null as number | null, lastFailureAt: null as string | null };
    }
    const succeeded = slice.filter((r) => r.status === "succeeded").length;
    const failed = slice.filter((r) => r.status === "failed").length;
    const durations = slice.map((r) => r.duration_s).filter((d): d is number => d != null);
    const avgS = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;
    const p95S = percentile(durations, 95);
    const lastFailureAt = slice.find((r) => r.status === "failed")?.start_time ?? null;
    return {
      total: slice.length,
      succeeded,
      failed,
      successRate: (succeeded / slice.length) * 100,
      avgS,
      p95S,
      lastFailureAt,
    };
  }, [slice]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return slice.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      const msg = (r.return_message ?? "").toLowerCase();
      const runid = String(r.runid);
      return msg.includes(q) || runid.includes(q);
    });
  }, [slice, statusFilter, search]);

  const copyCommand = async () => {
    if (!job?.command) return;
    try {
      await navigator.clipboard.writeText(job.command);
      toast({ title: "Comando copiado", description: "Conteúdo enviado para a área de transferência." });
    } catch {
      toast({ title: "Falha ao copiar", description: "Não foi possível acessar a área de transferência.", variant: "destructive" });
    }
  };

  const open = job !== null;
  const human = job ? humanizeCron(job.schedule) : null;
  const hasActiveFilter = statusFilter !== "all" || search.trim().length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        {job && (
          <>
            <SheetHeader className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <SheetTitle className="font-mono text-base break-all">
                  {job.jobname ?? `job#${job.jobid}`}
                </SheetTitle>
                <Badge variant={job.active ? "default" : "outline"}>
                  {job.active ? "Ativo" : "Inativo"}
                </Badge>
              </div>
              <SheetDescription>
                <span className="font-mono text-xs">{job.schedule}</span>
                {human && <span className="text-muted-foreground"> · {human}</span>}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-6 space-y-6">
              {/* Metadata */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Job ID</p>
                  <p className="font-mono mt-1">{job.jobid}</p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Última execução</p>
                  <p className="mt-1">
                    {job.last_start_time
                      ? safeFormatDistanceToNow(job.last_start_time, { addSuffix: true, locale: ptBR })
                      : "—"}
                  </p>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Último status</p>
                  <div className="mt-1">
                    {job.last_status ? (
                      <Badge variant={statusVariant(job.last_status)}>{job.last_status}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">Última duração</p>
                  <p className="font-mono mt-1">
                    {job.last_duration_s != null ? `${job.last_duration_s.toFixed(2)}s` : "—"}
                  </p>
                </div>
              </div>

              {/* Comando completo */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Comando completo</h3>
                  <Button variant="outline" size="sm" onClick={copyCommand} disabled={!job.command}>
                    <Copy className="h-3.5 w-3.5 mr-1.5" />
                    Copiar
                  </Button>
                </div>
                <pre className="text-xs bg-muted rounded-md p-3 max-h-48 overflow-auto whitespace-pre-wrap break-all">
                  {job.command ?? "—"}
                </pre>
              </div>

              {/* Resumo de execuções */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Resumo de execuções</h3>
                  <div className="w-[150px]">
                    <NativeSelect
                      aria-label="Quantidade de execuções no resumo"
                      value={String(lastN)}
                      onValueChange={(v) => setLastN(Number(v))}
                      options={LAST_N_OPTIONS}
                    />
                  </div>
                </div>

                {/* Stats cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="rounded-md border p-2">
                    <p className="text-overline uppercase text-muted-foreground">Sucesso</p>
                    <p className="text-sm font-semibold mt-0.5">
                      {stats.successRate != null ? `${stats.successRate.toFixed(1)}%` : "—"}
                    </p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-overline uppercase text-muted-foreground">Falhas</p>
                    <p className="text-sm font-semibold mt-0.5 text-destructive">{stats.failed}</p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-overline uppercase text-muted-foreground">Média</p>
                    <p className="text-sm font-semibold mt-0.5 font-mono">
                      {stats.avgS != null ? `${stats.avgS.toFixed(2)}s` : "—"}
                    </p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-overline uppercase text-muted-foreground">p95</p>
                    <p className="text-sm font-semibold mt-0.5 font-mono">
                      {stats.p95S != null ? `${stats.p95S.toFixed(2)}s` : "—"}
                    </p>
                  </div>
                </div>

                {stats.lastFailureAt && (
                  <p className="text-xs text-muted-foreground">
                    Última falha:{" "}
                    {safeFormatDistanceToNow(stats.lastFailureAt, { addSuffix: true, locale: ptBR })}
                  </p>
                )}

                {/* Filtros: busca + status */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      type="search"
                      placeholder="Buscar por mensagem ou run ID…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-9"
                      aria-label="Buscar nas execuções"
                    />
                  </div>
                  <div className="w-full sm:w-[180px]">
                    <NativeSelect
                      aria-label="Filtrar execuções por status"
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                      options={STATUS_OPTIONS}
                    />
                  </div>
                </div>

                {hasActiveFilter && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Mostrando {filtered.length} de {slice.length} execuções
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-auto py-0.5 px-2 text-xs"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                      }}
                    >
                      Limpar filtros
                    </Button>
                  </div>
                )}

                {/* Lista de runs */}
                {loading ? (
                  <div className="space-y-1.5">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {slice.length === 0
                      ? "Nenhuma execução nas últimas 24h."
                      : "Nenhuma execução corresponde aos filtros."}
                  </p>
                ) : (
                  <ul className="space-y-1.5" role="list">
                    {filtered.map((r) => (
                      <li
                        key={r.runid}
                        className={cn(
                          "rounded-md border px-3 py-2 text-xs",
                          r.status === "failed" && "border-destructive/40 bg-destructive/5",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusVariant(r.status)} className="text-overline">
                            {r.status}
                          </Badge>
                          <span className="text-muted-foreground">
                            {safeFormatDistanceToNow(r.start_time, { addSuffix: true, locale: ptBR })}
                          </span>
                          <span className="font-mono text-muted-foreground">
                            #{r.runid}
                          </span>
                          {r.duration_s != null && (
                            <span className="font-mono ml-auto">{r.duration_s.toFixed(2)}s</span>
                          )}
                        </div>
                        {r.return_message && (
                          <p
                            className="mt-1 text-muted-foreground break-words"
                            title={r.return_message}
                          >
                            {r.return_message.length > 160
                              ? `${r.return_message.slice(0, 160)}…`
                              : r.return_message}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => onOpenHistory(job.jobid)}
                >
                  <History className="h-3.5 w-3.5 mr-1.5" />
                  Ver histórico completo
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
