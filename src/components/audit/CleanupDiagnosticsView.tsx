import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCleanupRunLog } from "@/hooks/useCleanupRunLog";
import {
  useCleanupExplainLog,
  runExplainNow,
  runCleanupNow,
  type CleanupExplainLogEntry,
} from "@/hooks/useCleanupDiagnostics";
import { CleanupIndexComparisonCard } from "@/components/audit/CleanupIndexComparisonCard";
import { CleanupRecentDurationCard } from "@/components/audit/CleanupRecentDurationCard";
import { CleanupHealthCard } from "@/components/audit/CleanupHealthCard";
import { PlanSummary } from "./cleanup-diagnostics/PlanSummary";
import { CompareView } from "./cleanup-diagnostics/CompareView";
import { ExplainCaptureCard } from "./cleanup-diagnostics/ExplainCaptureCard";
import { RunCleanupCard } from "./cleanup-diagnostics/RunCleanupCard";
import { ExplainHistoryCard } from "./cleanup-diagnostics/ExplainHistoryCard";
import type { ExplainTable } from "./cleanup-diagnostics/format";

/**
 * `/auditoria?tab=cleanup` — orquestrador do diagnóstico de cleanup.
 *
 * Estrutura extraída em `./cleanup-diagnostics/*`:
 * - `format.ts`, `PlanSummary`, `CompareView` — utilitários e views puras.
 * - `ExplainCaptureCard` — dispara EXPLAIN sob demanda e mostra último plano.
 * - `RunCleanupCard` — dispara cleanup incremental e lista execuções.
 * - `ExplainHistoryCard` — histórico com seleção múltipla para comparação.
 *
 * Este arquivo controla apenas estado local (seleção, sheets, busy) e wiring.
 */
export function CleanupDiagnosticsView() {
  const [, setSearchParams] = useSearchParams();
  const runLog = useCleanupRunLog(50);
  const explainLog = useCleanupExplainLog(20);
  const [sheetEntry, setSheetEntry] = useState<CleanupExplainLogEntry | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [explainTable, setExplainTable] = useState<ExplainTable>("notification_rate_limits");
  const [lastExplain, setLastExplain] = useState<CleanupExplainLogEntry | null>(null);

  if (!runLog.isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>Diagnóstico de cleanup</CardTitle>
          <CardDescription>Apenas administradores podem visualizar este diagnóstico.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const handleExplain = async (table: ExplainTable) => {
    setBusy(table);
    const entry = await runExplainNow(table);
    setBusy(null);
    if (entry) {
      setLastExplain(entry);
      void explainLog.reload();
    }
  };

  const handleRunCleanup = async () => {
    setBusy("cleanup");
    await runCleanupNow();
    setBusy(null);
    void runLog.reload();
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 2 ? [prev[1], id] : [...prev, id],
    );
  };

  const compareA = explainLog.entries.find((e) => e.id === selected[0]);
  const compareB = explainLog.entries.find((e) => e.id === selected[1]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setSearchParams({ tab: "audit" }, { replace: true })}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar para Auditoria
        </Button>
      </div>

      <CleanupIndexComparisonCard />
      <CleanupRecentDurationCard />
      <CleanupHealthCard />

      <ExplainCaptureCard
        explainTable={explainTable}
        setExplainTable={setExplainTable}
        busy={busy}
        onRun={handleExplain}
        lastExplain={lastExplain}
        onClear={() => setLastExplain(null)}
      />

      <RunCleanupCard runLog={runLog} busy={busy} onRun={handleRunCleanup} />

      <ExplainHistoryCard
        explainLog={explainLog}
        selected={selected}
        onToggleSelect={toggleSelect}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenEntry={setSheetEntry}
      />

      <Sheet open={sheetEntry !== null} onOpenChange={(open) => !open && setSheetEntry(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Plano de execução</SheetTitle>
            <SheetDescription>
              {sheetEntry?.target_table} —{" "}
              {sheetEntry && new Date(sheetEntry.created_at).toLocaleString("pt-BR")}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4">{sheetEntry && <PlanSummary entry={sheetEntry} />}</div>
        </SheetContent>
      </Sheet>

      <Sheet open={compareOpen} onOpenChange={setCompareOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Comparação A × B</SheetTitle>
            <SheetDescription>Verde indica o melhor valor.</SheetDescription>
          </SheetHeader>
          <div className="mt-4">{compareA && compareB && <CompareView a={compareA} b={compareB} />}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
