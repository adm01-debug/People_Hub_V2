import { useMemo, useState } from "react";
import { Activity, RefreshCw, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ComposedChart,
  Line,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCleanupRecentRuns, type CleanupRecentRun } from "@/hooks/useCleanupRecentRuns";
import { useCleanupExplainLog, type CleanupExplainLogEntry } from "@/hooks/useCleanupDiagnostics";

function fmtMs(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function fmtSec(s: number | null | undefined): string {
  if (s == null) return "—";
  if (s < 1) return `${(s * 1000).toFixed(0)} ms`;
  return `${s.toFixed(2)} s`;
}

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  if (status === "succeeded") return "secondary";
  if (status === "failed") return "destructive";
  return "outline";
}

interface ChartDatum {
  ts: number;
  duration_s: number | null;
  status: string;
  runid: number;
  isOutlier: boolean;
  isFailure: boolean;
}

export function CleanupRecentDurationCard() {
  const [minutes, setMinutes] = useState(60);
  const [selected, setSelected] = useState<CleanupRecentRun | null>(null);
  const { entries, loading, error, reload, isAdmin } = useCleanupRecentRuns(minutes);
  const explainLog = useCleanupExplainLog(20);

  const stats = useMemo(() => {
    const durations = entries
      .map((e) => e.duration_s)
      .filter((d): d is number => d != null)
      .sort((a, b) => a - b);
    if (durations.length === 0) return { count: entries.length, avg: null, max: null, p95: null };
    const sum = durations.reduce((acc, v) => acc + v, 0);
    const avg = sum / durations.length;
    const max = durations[durations.length - 1];
    const p95Idx = Math.min(durations.length - 1, Math.floor(durations.length * 0.95));
    const p95 = durations[p95Idx];
    return { count: entries.length, avg, max, p95 };
  }, [entries]);

  const data = useMemo<ChartDatum[]>(() => {
    return entries.map((e) => ({
      ts: new Date(e.start_time).getTime(),
      duration_s: e.duration_s,
      status: e.status,
      runid: e.runid,
      isFailure: e.status !== "succeeded" && e.status !== "running" && e.status !== "starting",
      isOutlier: stats.p95 != null && e.duration_s != null && e.duration_s > stats.p95,
    }));
  }, [entries, stats.p95]);

  // Find related EXPLAIN: latest capture <= 5 min after the selected run start
  const relatedExplain = useMemo<CleanupExplainLogEntry | null>(() => {
    if (!selected) return null;
    const runStart = new Date(selected.start_time).getTime();
    const candidates = explainLog.entries.filter((e) => {
      const t = new Date(e.created_at).getTime();
      return t >= runStart - 60_000 && t <= runStart + 5 * 60_000;
    });
    if (candidates.length > 0) {
      candidates.sort(
        (a, b) =>
          Math.abs(new Date(a.created_at).getTime() - runStart) -
          Math.abs(new Date(b.created_at).getTime() - runStart),
      );
      return candidates[0];
    }
    return null;
  }, [selected, explainLog.entries]);

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Duração por execução (recente)</CardTitle>
          <CardDescription>Apenas administradores podem visualizar.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <>
      <Card className="shadow-card">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Duração por execução (recente)
            </CardTitle>
            <CardDescription>
              Cada execução do job <code>cleanup-rate-limits</code> na janela escolhida. Clique em
              um ponto para ver detalhes e o EXPLAIN relacionado.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <NativeSelect
              value={String(minutes)}
              onValueChange={(v) => setMinutes(Number(v))}
              className="w-40"
              aria-label="Janela em minutos"
              options={[
                { value: "30", label: "Últimos 30 min" },
                { value: "60", label: "Últimos 60 min" },
                { value: "180", label: "Últimos 180 min" },
              ]}
            />
            <Button variant="outline" size="sm" onClick={() => void reload()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading && entries.length === 0 ? (
            <Skeleton className="h-64 w-full" />
          ) : error ? (
            <EmptyState
              icon={Activity}
              title="Erro ao carregar execuções"
              description={error}
            />
          ) : entries.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="Sem execuções na janela"
              description={`O cron roda periodicamente — aguarde ou execute manualmente abaixo. Janela: últimos ${minutes} min.`}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Execuções</p>
                  <p className="text-lg font-semibold font-mono">{stats.count}</p>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Média</p>
                  <p className="text-lg font-semibold font-mono">{fmtSec(stats.avg)}</p>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">p95</p>
                  <p className="text-lg font-semibold font-mono">{fmtSec(stats.p95)}</p>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Máximo</p>
                  <p className="text-lg font-semibold font-mono">{fmtSec(stats.max)}</p>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="ts"
                      type="number"
                      domain={["dataMin", "dataMax"]}
                      scale="time"
                      tickFormatter={(v) => format(new Date(v as number), "HH:mm", { locale: ptBR })}
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                    />
                    <YAxis
                      dataKey="duration_s"
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={11}
                      tickFormatter={(v) => `${(v as number).toFixed(2)}s`}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as ChartDatum;
                        return (
                          <div className="rounded-lg border bg-background p-3 shadow-lg text-xs space-y-1">
                            <p className="font-medium">
                              {format(new Date(d.ts), "dd/MM HH:mm:ss", { locale: ptBR })}
                            </p>
                            <p className="font-mono">Duração: {fmtSec(d.duration_s)}</p>
                            <p>
                              Status: <Badge variant={statusVariant(d.status)}>{d.status}</Badge>
                            </p>
                            <p className="text-muted-foreground">Clique para ver detalhes</p>
                          </div>
                        );
                      }}
                    />
                    {stats.avg != null && (
                      <ReferenceLine
                        y={stats.avg}
                        stroke="hsl(var(--muted-foreground))"
                        strokeDasharray="4 4"
                        label={{
                          value: `média ${fmtSec(stats.avg)}`,
                          position: "insideTopRight",
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 10,
                        }}
                      />
                    )}
                    {stats.p95 != null && stats.p95 !== stats.avg && (
                      <ReferenceLine
                        y={stats.p95}
                        stroke="hsl(var(--destructive))"
                        strokeDasharray="2 4"
                        label={{
                          value: `p95 ${fmtSec(stats.p95)}`,
                          position: "insideBottomRight",
                          fill: "hsl(var(--destructive))",
                          fontSize: 10,
                        }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="duration_s"
                      stroke="hsl(var(--primary))"
                      strokeWidth={1.5}
                      dot={false}
                      isAnimationActive={false}
                      connectNulls
                    />
                    <Scatter
                      dataKey="duration_s"
                      isAnimationActive={false}
                      onClick={(payload: unknown) => {
                        const d = payload as { payload?: ChartDatum };
                        const datum = d.payload;
                        if (!datum) return;
                        const run = entries.find((e) => e.runid === datum.runid);
                        if (run) setSelected(run);
                      }}
                      shape={(props: unknown) => {
                        const p = props as {
                          cx?: number;
                          cy?: number;
                          payload?: ChartDatum;
                        };
                        if (p.cx == null || p.cy == null || !p.payload) {
                          return <g />;
                        }
                        const fill = p.payload.isFailure
                          ? "hsl(var(--destructive))"
                          : p.payload.isOutlier
                            ? "hsl(var(--warning, 38 92% 50%))"
                            : "hsl(var(--primary))";
                        return (
                          <circle
                            cx={p.cx}
                            cy={p.cy}
                            r={p.payload.isOutlier || p.payload.isFailure ? 6 : 4}
                            fill={fill}
                            stroke="hsl(var(--background))"
                            strokeWidth={1.5}
                            style={{ cursor: "pointer" }}
                          />
                        );
                      }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Execução do cleanup</SheetTitle>
            <SheetDescription>
              {selected && format(new Date(selected.start_time), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
            </SheetDescription>
          </SheetHeader>
          {selected && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Run ID</p>
                  <p className="text-base font-mono font-semibold">{selected.runid}</p>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant={statusVariant(selected.status)}>{selected.status}</Badge>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Duração</p>
                  <p className="text-base font-mono font-semibold">{fmtSec(selected.duration_s)}</p>
                </div>
                <div className="p-3 rounded-lg border">
                  <p className="text-xs text-muted-foreground">Job ID</p>
                  <p className="text-base font-mono">{selected.jobid}</p>
                </div>
                <div className="p-3 rounded-lg border col-span-2">
                  <p className="text-xs text-muted-foreground">Início → Fim</p>
                  <p className="text-sm font-mono">
                    {format(new Date(selected.start_time), "HH:mm:ss.SSS", { locale: ptBR })}
                    {" → "}
                    {selected.end_time
                      ? format(new Date(selected.end_time), "HH:mm:ss.SSS", { locale: ptBR })
                      : "em andamento"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Mensagem de retorno</p>
                {selected.return_message ? (
                  <pre className="text-xs font-mono bg-muted p-3 rounded-lg overflow-auto max-h-64 whitespace-pre-wrap">
                    {selected.return_message}
                  </pre>
                ) : (
                  <p className="text-xs text-muted-foreground italic">Sem mensagem registrada.</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">EXPLAIN relacionado</p>
                  {relatedExplain && (
                    <Badge variant="outline" className="text-xs">
                      {format(new Date(relatedExplain.created_at), "HH:mm:ss", { locale: ptBR })}
                    </Badge>
                  )}
                </div>
                {relatedExplain ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <Badge variant="outline">{relatedExplain.target_table}</Badge>
                      {relatedExplain.index_scan_used ? (
                        <Badge className="bg-success text-success-foreground">Index Scan ✓</Badge>
                      ) : (
                        <Badge variant="destructive">Seq Scan ⚠</Badge>
                      )}
                      <span className="text-muted-foreground">
                        custo {relatedExplain.total_cost?.toFixed?.(0) ?? "—"} · tempo{" "}
                        {fmtMs(relatedExplain.actual_time_ms)}
                      </span>
                    </div>
                    <pre className="text-xs font-mono bg-muted p-3 rounded-lg overflow-auto max-h-72 whitespace-pre">
                      {relatedExplain.plan_text}
                    </pre>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg border bg-muted/30 text-xs text-muted-foreground space-y-2">
                    <p>
                      Nenhum EXPLAIN capturado próximo a esta execução (±5 min). O EXPLAIN é tirado
                      sob demanda — execute "Capturar EXPLAIN agora" abaixo logo após uma execução
                      para vincular automaticamente.
                    </p>
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0"
                      onClick={() => {
                        document
                          .querySelector('[data-cleanup-explain-section]')
                          ?.scrollIntoView({ behavior: "smooth", block: "start" });
                        setSelected(null);
                      }}
                    >
                      Ir para Capturar EXPLAIN
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
