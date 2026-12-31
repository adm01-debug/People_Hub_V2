import { Activity, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import type { CleanupExplainLogEntry, useCleanupExplainLog } from "@/hooks/useCleanupDiagnostics";
import { fmtMs, fmtNum } from "./format";

type ExplainLog = ReturnType<typeof useCleanupExplainLog>;

interface Props {
  explainLog: ExplainLog;
  selected: string[];
  onToggleSelect: (id: string) => void;
  onOpenCompare: () => void;
  onOpenEntry: (entry: CleanupExplainLogEntry) => void;
}

export function ExplainHistoryCard({
  explainLog,
  selected,
  onToggleSelect,
  onOpenCompare,
  onOpenEntry,
}: Props) {
  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Histórico de EXPLAIN</CardTitle>
          <CardDescription>
            Últimas capturas. Selecione 2 linhas para comparar antes/depois (ex.: validar índice).
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => explainLog.reload()} disabled={explainLog.loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${explainLog.loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
          <Button size="sm" disabled={selected.length !== 2} onClick={onOpenCompare}>
            Comparar ({selected.length}/2)
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {explainLog.loading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : explainLog.entries.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="Nenhuma captura ainda"
            description="Use o botão Capturar EXPLAIN para registrar o plano atual."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Quando</TableHead>
                  <TableHead>Tabela</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead className="text-right">Custo</TableHead>
                  <TableHead className="text-right">Tempo</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {explainLog.entries.map((e) => (
                  <TableRow key={e.id} className="cursor-pointer" onClick={() => onOpenEntry(e)}>
                    <TableCell onClick={(ev) => ev.stopPropagation()}>
                      <Checkbox
                        checked={selected.includes(e.id)}
                        onCheckedChange={() => onToggleSelect(e.id)}
                        aria-label="Selecionar para comparação"
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.target_table}</Badge>
                    </TableCell>
                    <TableCell>
                      {e.index_scan_used ? (
                        <Badge className="bg-success text-success-foreground">Index Scan ✓</Badge>
                      ) : (
                        <Badge variant="destructive">Seq Scan ⚠</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{fmtNum(e.total_cost)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{fmtMs(e.actual_time_ms)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={(ev) => { ev.stopPropagation(); onOpenEntry(e); }}>Ver</Button>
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
