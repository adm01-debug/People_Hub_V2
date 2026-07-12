import { useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Info,
  Minus,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { CartesianGrid } from "@/components/charts/recharts-fixes";
import {
  useCleanupIndexComparison,
  type CleanupComparison,
  type CleanupJobRun,
} from "@/hooks/useCleanupIndexComparison";

function fmtSec(s: number | null | undefined): string {
  if (s == null) return "—";
  if (s < 1) return `${(s * 1000).toFixed(0)} ms`;
  return `${s.toFixed(2)} s`;
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleString("pt-BR");
}

function fmtDateShort(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });
}

interface VerdictMeta {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
  className?: string;
}

function verdictMeta(v: CleanupComparison["verdict"]): VerdictMeta {
  switch (v) {
    case "improvement":
      return { label: "Melhoria significativa", variant: "default", className: "bg-success text-success-foreground hover:bg-success/90" };
    case "regression":
      return { label: "Regressão detectada", variant: "destructive" };
    case "no_change":
      return { label: "Sem ganho claro", variant: "secondary" };
    case "insufficient":
      return { label: "Dados insuficientes", variant: "outline" };
    case "inconclusive":
      return { label: "Inconclusivo", variant: "outline" };
    case "no_marker":
      return { label: "Índice não encontrado", variant: "destructive" };
    case "no_job":
      return { label: "Job não encontrado", variant: "destructive" };
  }
}

function DeltaPill({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-muted-foreground text-sm">—</span>;
  const isImprov = pct > 0;
  const isFlat = Math.abs(pct) < 1;
  const Icon = isFlat ? Minus : isImprov ? ArrowDown : ArrowUp;
  const cls = isFlat
    ? "text-muted-foreground"
    : isImprov
      ? "text-success"
      : "text-destructive";
  return (
    <span className={`inline-flex items-center gap-1 font-medium ${cls}`}>
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

function ScatterPlot({
  runs,
  marker,
  beforeAvg,
  afterAvg,
}: {
  runs: CleanupJobRun[];
  marker: string | null;
  beforeAvg: number | null;
  afterAvg: number | null;
}) {
  const points = runs
    .filter((r) => r.duration_s != null)
    .map((r) => ({
      x: new Date(r.start_time).getTime(),
      y: r.duration_s as number,
      phase: r.phase,
    }));
  const before = points.filter((p) => p.phase === "before");
  const after = points.filter((p) => p.phase === "after");
  const markerMs = marker ? new Date(marker).getTime() : null;

  return (
    <div className="h-48 w-full" aria-label="Gráfico de duração das execuções do cleanup">
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis
            type="number"
            dataKey="x"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(v) => fmtDateShort(new Date(v).toISOString())}
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
          />
          <YAxis
            type="number"
            dataKey="y"
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            tickFormatter={(v) => `${v}s`}
          />
          <ZAxis range={[40, 40]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            contentStyle={{
              background: "hsl(var(--popover))",
              border: "1px solid hsl(var(--border))",
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(value: number, name: string) => {
              if (name === "y") return [`${value.toFixed(3)} s`, "Duração"];
              return [value, name];
            }}
            labelFormatter={(v) => fmtDate(new Date(Number(v)).toISOString())}
          />
          {markerMs != null && (
            <ReferenceLine
              x={markerMs}
              stroke="hsl(var(--primary))"
              strokeDasharray="4 4"
              label={{ value: "índice", position: "top", fill: "hsl(var(--primary))", fontSize: 11 }}
            />
          )}
          {beforeAvg != null && (
            <ReferenceLine y={beforeAvg} stroke="hsl(var(--muted-foreground))" strokeDasharray="2 4" />
          )}
          {afterAvg != null && (
            <ReferenceLine y={afterAvg} stroke="hsl(var(--primary))" strokeDasharray="2 4" />
          )}
          <Scatter data={before} fill="hsl(var(--muted-foreground))" />
          <Scatter data={after} fill="hsl(var(--primary))" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

function DetailsPanel({
  data,
  runs,
}: {
  data: CleanupComparison;
  runs: CleanupJobRun[];
}) {
  const before = runs.filter((r) => r.phase === "before");
  const after = runs.filter((r) => r.phase === "after");
  const successBefore = before.filter((r) => r.status === "succeeded").length;
  const successAfter = after.filter((r) => r.status === "succeeded").length;
  const failBefore = before.length - successBefore;
  const failAfter = after.length - successAfter;

  return (
    <div className="space-y-5 pt-2">
      {/* Reason banner */}
      <div className="p-3 rounded-lg border bg-muted/40 flex items-start gap-2">
        <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium mb-0.5">Por que esse veredicto?</p>
          <p className="text-muted-foreground">{data.verdict_reason || "—"}</p>
        </div>
      </div>

      {/* Window summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3 rounded-lg border space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Janela "Antes"
          </p>
          <p className="text-sm">
            {fmtDate(data.before_from)} <span className="text-muted-foreground">→</span>{" "}
            {fmtDate(data.before_to)}
          </p>
          <p className="text-xs text-muted-foreground">
            {data.before_n} execução{data.before_n === 1 ? "" : "ões"} —{" "}
            <span className="text-success">{successBefore} ok</span>
            {failBefore > 0 && (
              <>
                {" / "}
                <span className="text-destructive">{failBefore} falha{failBefore === 1 ? "" : "s"}</span>
              </>
            )}
          </p>
        </div>
        <div className="p-3 rounded-lg border space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Janela "Depois"
          </p>
          <p className="text-sm">
            {fmtDate(data.after_from)} <span className="text-muted-foreground">→</span>{" "}
            {fmtDate(data.after_to)}
          </p>
          <p className="text-xs text-muted-foreground">
            {data.after_n} execução{data.after_n === 1 ? "" : "ões"} —{" "}
            <span className="text-success">{successAfter} ok</span>
            {failAfter > 0 && (
              <>
                {" / "}
                <span className="text-destructive">{failAfter} falha{failAfter === 1 ? "" : "s"}</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Job identification */}
      <div className="text-xs text-muted-foreground">
        Job:{" "}
        <code className="text-foreground font-mono">{data.jobname ?? "(não encontrado)"}</code>
        {data.jobid != null && <> (id <code className="font-mono">{data.jobid}</code>)</>} · Marco do
        índice: <strong className="text-foreground">{fmtDate(data.index_created_at)}</strong>
      </div>

      {/* Runs table */}
      {runs.length === 0 ? (
        <div className="p-6 rounded-lg border border-dashed text-center text-sm text-muted-foreground">
          Nenhuma execução encontrada na janela selecionada.
        </div>
      ) : (
        <div>
          <p className="text-sm font-medium mb-2">
            Execuções utilizadas ({runs.length})
          </p>
          <div className="rounded-lg border overflow-hidden">
            <div className="max-h-72 overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="w-20">Fase</TableHead>
                    <TableHead>Início</TableHead>
                    <TableHead className="text-right">Duração</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runs.map((r) => (
                    <TableRow key={r.runid}>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            r.phase === "before"
                              ? "border-muted-foreground/40 text-muted-foreground"
                              : "border-primary/40 text-primary"
                          }
                        >
                          {r.phase === "before" ? "Antes" : "Depois"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {fmtDate(r.start_time)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {fmtSec(r.duration_s)}
                      </TableCell>
                      <TableCell>
                        {r.status === "succeeded" ? (
                          <span className="inline-flex items-center gap-1 text-success text-xs">
                            <CheckCircle2 className="h-3.5 w-3.5" /> ok
                          </span>
                        ) : (
                          <span className="text-destructive text-xs">{r.status}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CleanupIndexComparisonCard() {
  const [windowDays, setWindowDays] = useState(30);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { data, runs, loading, error, reload, isAdmin } = useCleanupIndexComparison(windowDays);

  if (!isAdmin) return null;

  const meta = data ? verdictMeta(data.verdict) : null;
  const insufficient =
    data?.verdict === "insufficient" ||
    data?.verdict === "no_marker" ||
    data?.verdict === "no_job";

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Impacto do índice idx_nrl_window_start
          </CardTitle>
          <CardDescription>
            Compara a duração do job de cleanup antes e depois da criação do índice.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          {meta && <Badge variant={meta.variant} className={meta.className}>{meta.label}</Badge>}
          <NativeSelect
            value={String(windowDays)}
            onValueChange={(v) => setWindowDays(Number(v))}
            className="w-28"
            aria-label="Janela em dias"
            options={[
              { value: "7", label: "7 dias" },
              { value: "30", label: "30 dias" },
              { value: "90", label: "90 dias" },
            ]}
          />
          <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="sr-only">Atualizar</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {loading && !data ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro: {error}</p>
        ) : !data ? (
          <p className="text-sm text-muted-foreground">Sem dados.</p>
        ) : (
          <>
            {/* Summary banner for insufficient data */}
            {insufficient && (
              <div className="p-3 rounded-lg border border-warning/40 bg-warning/10 flex items-start gap-2">
                <Info className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <p className="text-sm">{data.verdict_reason}</p>
              </div>
            )}

            {/* Metrics grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Antes ({data.before_n} execuções)
                </p>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Média</span>
                    <span className="font-mono">{fmtSec(data.before_avg_s)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">p95</span>
                    <span className="font-mono">{fmtSec(data.before_p95_s)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Máx</span>
                    <span className="font-mono">{fmtSec(data.before_max_s)}</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                  Depois ({data.after_n} execuções)
                </p>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Média</span>
                    <span className="font-mono flex items-center gap-2">
                      {fmtSec(data.after_avg_s)} <DeltaPill pct={data.delta_avg_pct} />
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">p95</span>
                    <span className="font-mono flex items-center gap-2">
                      {fmtSec(data.after_p95_s)} <DeltaPill pct={data.delta_p95_pct} />
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Máx</span>
                    <span className="font-mono">{fmtSec(data.after_max_s)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Scatter */}
            {runs.length > 0 ? (
              <ScatterPlot
                runs={runs}
                marker={data.index_created_at}
                beforeAvg={data.before_avg_s}
                afterAvg={data.after_avg_s}
              />
            ) : (
              <div className="h-32 rounded-lg border border-dashed flex items-center justify-center text-sm text-muted-foreground gap-2">
                <Activity className="h-4 w-4" /> Sem execuções na janela.
              </div>
            )}

            {/* Details collapsible */}
            <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-between">
                  <span className="flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Detalhes da comparação
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${detailsOpen ? "rotate-180" : ""}`}
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <DetailsPanel data={data} runs={runs} />
              </CollapsibleContent>
            </Collapsible>
          </>
        )}
      </CardContent>
    </Card>
  );
}
