import { useMemo } from "react";
import { Database, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDbStorageStats } from "@/hooks/useDbStorageStats";
import { cn } from "@/lib/utils";

function pct(part: number, total: number) {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

export function DbStorageCard() {
  const { stats, loading, error, isAdmin, reload } = useDbStorageStats({ limit: 10 });

  const topRowsTotal = useMemo(
    () => (stats?.tables ?? []).reduce((acc, t) => acc + t.total_bytes, 0),
    [stats],
  );

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Consumo de armazenamento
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
            <Database className="h-5 w-5" />
            Consumo de armazenamento
          </CardTitle>
          <CardDescription>
            Tamanho total do banco e as 10 maiores tabelas do schema público
            (tabela + índices + toast).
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
            <p className="text-xs text-muted-foreground">Tamanho do banco</p>
            <p className="text-2xl font-semibold mt-1">
              {stats ? stats.db_size_pretty : "—"}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Top-10 (public)</p>
            <p className="text-2xl font-semibold mt-1">
              {stats && stats.db_size_bytes > 0
                ? `${pct(topRowsTotal, stats.db_size_bytes).toFixed(1)}%`
                : "—"}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Tabelas monitoradas</p>
            <p className="text-2xl font-semibold mt-1">{stats?.tables.length ?? 0}</p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : !stats || stats.tables.length === 0 ? (
          <EmptyState
            icon={Database}
            title="Sem dados de armazenamento"
            description="Nenhuma tabela pública encontrada."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tabela</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Índices</TableHead>
                  <TableHead className="text-right">TOAST</TableHead>
                  <TableHead className="text-right">Linhas (est.)</TableHead>
                  <TableHead>Proporção</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.tables.map((t) => {
                  const p = pct(t.total_bytes, stats.db_size_bytes);
                  const idxPct = pct(t.indexes_bytes, t.total_bytes);
                  return (
                    <TableRow key={t.table_name}>
                      <TableCell className="font-mono text-xs">{t.table_name}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{t.total_pretty}</TableCell>
                      <TableCell
                        className="text-right font-mono text-xs text-muted-foreground"
                        title={`${idxPct.toFixed(0)}% do total`}
                      >
                        {(t.indexes_bytes / 1024).toFixed(0)} KB
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {(t.toast_bytes / 1024).toFixed(0)} KB
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {t.row_estimate.toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${Math.min(100, p).toFixed(1)}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono text-muted-foreground w-12 text-right">
                            {p.toFixed(1)}%
                          </span>
                        </div>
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
