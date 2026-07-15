import { Activity, Play, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { useCleanupRunLog } from "@/hooks/useCleanupDiagnostics";
import { fmtMs, fmtNum } from "./format";

type RunLog = ReturnType<typeof useCleanupRunLog>;

interface Props {
  runLog: RunLog;
  busy: string | null;
  onRun: () => void;
}

export function RunCleanupCard({ runLog, busy, onRun }: Props) {
  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Executar cleanup agora</CardTitle>
          <CardDescription>
            Dispara o cleanup incremental e grava a execução em <code>cleanup_run_log</code>.
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => runLog.reload()} disabled={runLog.loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${runLog.loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
          <Button onClick={onRun} disabled={busy !== null}>
            {busy === "cleanup" ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Executar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {runLog.loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : runLog.entries.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="Nenhuma execução registrada"
            description="Quando o cleanup rodar (cron ou manual), aparecerá aqui."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Tabela</TableHead>
                  <TableHead className="text-right">Linhas</TableHead>
                  <TableHead className="text-right">Lotes</TableHead>
                  <TableHead className="text-right">Duração</TableHead>
                  <TableHead>Origem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runLog.entries.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.table_name}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">{fmtNum(e.deleted_rows)}</TableCell>
                    <TableCell className="text-right font-mono">{e.batches_run}</TableCell>
                    <TableCell className="text-right font-mono">{fmtMs(e.duration_ms)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {e.triggered_by_email ?? e.triggered_by_name ?? "cron"}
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
