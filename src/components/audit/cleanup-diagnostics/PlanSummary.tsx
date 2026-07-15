import { CheckCircle2, AlertTriangle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CleanupExplainLogEntry } from "@/hooks/useCleanupDiagnostics";
import { fmtMs, fmtNum } from "./format";

export function PlanSummary({ entry }: { entry: CleanupExplainLogEntry }) {
  const ok = entry.index_scan_used;
  const downloadPlan = () => {
    const blob = new Blob([JSON.stringify(entry.plan_json, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `explain-${entry.target_table}-${entry.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div
        className={`p-4 rounded-lg border flex items-start gap-3 ${
          ok ? "border-success/40 bg-success/10" : "border-destructive/40 bg-destructive/10"
        }`}
        role="status"
      >
        {ok ? (
          <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
        )}
        <div>
          <p className="font-medium">{ok ? "Index Scan em uso ✓" : "Sequential Scan ⚠"}</p>
          <p className="text-sm text-muted-foreground">
            {ok
              ? "O cleanup está usando um índice esperado (idx_nrl_window_start, idx_nrl_user_window ou idx_nrlh_created_at) — varredura eficiente apenas das linhas antigas."
              : "O índice não foi usado. Verifique se idx_nrl_window_start, idx_nrl_user_window ou idx_nrlh_created_at existe e está válido."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Total Cost</p>
          <p className="text-lg font-semibold">{fmtNum(entry.total_cost)}</p>
        </div>
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Tempo real</p>
          <p className="text-lg font-semibold">{fmtMs(entry.actual_time_ms)}</p>
        </div>
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Buffers (hit)</p>
          <p className="text-lg font-semibold">{fmtNum(entry.shared_buffers_hit)}</p>
        </div>
        <div className="p-3 rounded-lg border">
          <p className="text-xs text-muted-foreground">Buffers (read)</p>
          <p className="text-lg font-semibold">{fmtNum(entry.shared_buffers_read)}</p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium">Plano (texto)</p>
          <Button variant="outline" size="sm" onClick={downloadPlan}>
            <Download className="h-4 w-4 mr-2" />
            Baixar JSON
          </Button>
        </div>
        <pre className="text-xs font-mono bg-muted p-3 rounded-lg overflow-auto max-h-80 whitespace-pre">
          {entry.plan_text}
        </pre>
      </div>
    </div>
  );
}
