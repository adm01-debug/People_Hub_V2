import { Activity, Play, RefreshCw } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import type { CleanupExplainLogEntry } from "@/hooks/useCleanupDiagnostics";
import { PlanSummary } from "./PlanSummary";
import type { ExplainTable } from "./format";

interface Props {
  explainTable: ExplainTable;
  setExplainTable: (v: ExplainTable) => void;
  busy: string | null;
  onRun: (table: ExplainTable) => void;
  lastExplain: CleanupExplainLogEntry | null;
  onClear: () => void;
}

export function ExplainCaptureCard({
  explainTable,
  setExplainTable,
  busy,
  onRun,
  lastExplain,
  onClear,
}: Props) {
  return (
    <Card className="shadow-card" data-cleanup-explain-section>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Capturar EXPLAIN agora
        </CardTitle>
        <CardDescription>
          Roda EXPLAIN (ANALYZE, BUFFERS) na consulta usada pelo cleanup. Não deleta nenhuma linha.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5 min-w-[260px]">
            <label htmlFor="explain-table" className="text-sm font-medium">
              Tabela alvo
            </label>
            <NativeSelect
              id="explain-table"
              aria-label="Tabela alvo do EXPLAIN"
              value={explainTable}
              onValueChange={(v) => setExplainTable(v as ExplainTable)}
              disabled={busy !== null}
              options={[
                { value: "notification_rate_limits", label: "notification_rate_limits" },
                { value: "notification_rate_limit_hits", label: "notification_rate_limit_hits" },
              ]}
            />
          </div>
          <Button onClick={() => onRun(explainTable)} disabled={busy !== null}>
            {busy === explainTable ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Executar EXPLAIN agora
          </Button>
          {lastExplain && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Limpar resultado
            </Button>
          )}
        </div>

        {lastExplain && (
          <div className="space-y-3 border-t pt-4">
            <div>
              <p className="text-sm font-medium">
                Último EXPLAIN — <code>{lastExplain.target_table}</code>
              </p>
              <p className="text-xs text-muted-foreground">
                Cutoff: <code>{new Date(lastExplain.cutoff_used).toLocaleString("pt-BR")}</code> ·{" "}
                Capturado{" "}
                {formatDistanceToNow(new Date(lastExplain.created_at), {
                  addSuffix: true,
                  locale: ptBR,
                })}
              </p>
            </div>
            <PlanSummary entry={lastExplain} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
