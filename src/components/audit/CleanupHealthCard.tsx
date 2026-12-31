import { useMemo } from "react";
import { CheckCircle2, Database, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCleanupRunLog, type CleanupRunLogEntry } from "@/hooks/useCleanupRunLog";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface TableStats {
  table: string;
  last: CleanupRunLogEntry;
  totalDeleted: number;
  runs: number;
  avgMs: number;
}

export function CleanupHealthCard() {
  const { entries, loading, error, reload, isAdmin } = useCleanupRunLog(100);

  const stats = useMemo<TableStats[]>(() => {
    const byTable = new Map<string, CleanupRunLogEntry[]>();
    for (const e of entries) {
      const arr = byTable.get(e.table_name) ?? [];
      arr.push(e);
      byTable.set(e.table_name, arr);
    }
    return Array.from(byTable.entries())
      .map(([table, rows]) => {
        const sorted = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
        return {
          table,
          last: sorted[0],
          totalDeleted: rows.reduce((s, r) => s + r.deleted_rows, 0),
          runs: rows.length,
          avgMs: Math.round(rows.reduce((s, r) => s + r.duration_ms, 0) / rows.length),
        };
      })
      .sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
  }, [entries]);

  if (!isAdmin) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 gap-4 flex-wrap">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-primary" />
            Saúde dos cleanups automáticos
          </CardTitle>
          <CardDescription>
            Totais e médias das últimas 100 execuções da rotina de manutenção por tabela
            (retenção automática de dados antigos).
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={reload} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {loading && entries.length === 0 ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : stats.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            Nenhuma execução registrada ainda.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {stats.map((s) => {
              const when = formatDistanceToNow(new Date(s.last.created_at), {
                addSuffix: true,
                locale: ptBR,
              });
              return (
                <div key={s.table} className="rounded-lg border p-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-mono font-medium truncate">{s.table}</span>
                    <Badge variant="outline" className="gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      {when}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground flex gap-3 flex-wrap">
                    <span>
                      Última: <span className="font-mono">{s.last.deleted_rows}</span> linhas em{" "}
                      <span className="font-mono">{s.last.duration_ms}ms</span>
                    </span>
                    <span>
                      Total: <span className="font-mono">{s.totalDeleted}</span> ({s.runs} runs, média{" "}
                      <span className="font-mono">{s.avgMs}ms</span>)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
