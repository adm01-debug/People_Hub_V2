import { useMemo } from "react";
import { Flame, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSlowQueries } from "@/hooks/useSlowQueries";
import { cn } from "@/lib/utils";

const TOTAL_WARN_MS = 1_000;      // acumulado
const MEAN_WARN_MS = 100;         // média por chamada

function truncate(text: string, n: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > n ? `${clean.slice(0, n)}…` : clean;
}

export function SlowQueriesCard() {
  const { entries, loading, error, isAdmin, reload } = useSlowQueries({ limit: 15 });

  const totals = useMemo(() => {
    const total = entries.reduce((acc, e) => acc + e.total_ms, 0);
    const worstMean = entries.reduce((acc, e) => Math.max(acc, e.mean_ms), 0);
    return { total, worstMean };
  }, [entries]);

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Flame className="h-5 w-5" />
            Consultas mais lentas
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
            <Flame className="h-5 w-5" />
            Consultas mais lentas
          </CardTitle>
          <CardDescription>
            Top consultas por tempo total (<code className="text-xs">pg_stat_statements</code>).
            Priorize as que combinam alta média e muitas chamadas.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()} disabled={loading}>
          <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Consultas monitoradas</p>
            <p className="text-2xl font-semibold mt-1">{entries.length}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Tempo total acumulado</p>
            <p className="text-2xl font-semibold mt-1">
              {entries.length > 0 ? `${(totals.total / 1000).toFixed(2)}s` : "—"}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Pior média (ms)</p>
            <p className="text-2xl font-semibold mt-1">
              {entries.length > 0 ? totals.worstMean.toFixed(2) : "—"}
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
        ) : entries.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="Sem estatísticas disponíveis"
            description="Nenhuma consulta registrada no pg_stat_statements neste momento."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[380px]">Consulta</TableHead>
                  <TableHead className="text-right">Chamadas</TableHead>
                  <TableHead className="text-right">Média (ms)</TableHead>
                  <TableHead className="text-right">Máx (ms)</TableHead>
                  <TableHead className="text-right">Total (ms)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e, idx) => {
                  const hotTotal = e.total_ms >= TOTAL_WARN_MS;
                  const hotMean = e.mean_ms >= MEAN_WARN_MS;
                  return (
                    <TableRow
                      key={`${idx}-${e.query.slice(0, 40)}`}
                      className={cn((hotTotal || hotMean) && "border-l-4 border-l-destructive")}
                    >
                      <TableCell>
                        <code
                          className="text-xs whitespace-pre-wrap break-all"
                          title={e.query}
                        >
                          {truncate(e.query, 200)}
                        </code>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">{e.calls}</TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {hotMean ? (
                          <Badge variant="destructive">{e.mean_ms.toFixed(2)}</Badge>
                        ) : (
                          e.mean_ms.toFixed(2)
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {e.max_ms.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {hotTotal ? (
                          <Badge variant="destructive">{e.total_ms.toFixed(2)}</Badge>
                        ) : (
                          e.total_ms.toFixed(2)
                        )}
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
