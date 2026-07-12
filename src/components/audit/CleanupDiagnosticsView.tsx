import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Play, Activity, Download, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/native-select";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  useCleanupRunLog,
  useCleanupExplainLog,
  runExplainNow,
  runCleanupNow,
  type CleanupExplainLogEntry,
} from "@/hooks/useCleanupDiagnostics";
import { CleanupIndexComparisonCard } from "@/components/audit/CleanupIndexComparisonCard";
import { CleanupRecentDurationCard } from "@/components/audit/CleanupRecentDurationCard";
import { CleanupHealthCard } from "@/components/audit/CleanupHealthCard";

function fmtMs(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms < 1) return `${ms.toFixed(2)} ms`;
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
function fmtNum(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-BR").format(n);
}

function PlanSummary({ entry }: { entry: CleanupExplainLogEntry }) {
  const ok = entry.index_scan_used;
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
          <p className="font-medium">
            {ok ? "Index Scan em uso ✓" : "Sequential Scan ⚠"}
          </p>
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const blob = new Blob([JSON.stringify(entry.plan_json, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `explain-${entry.target_table}-${entry.id.slice(0, 8)}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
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

function CompareView({ a, b }: { a: CleanupExplainLogEntry; b: CleanupExplainLogEntry }) {
  const rows: Array<{ label: string; aVal: string; bVal: string; better?: "a" | "b" | null }> = [
    {
      label: "Índice usado",
      aVal: a.index_scan_used ? "✓ Index Scan" : "⚠ Seq Scan",
      bVal: b.index_scan_used ? "✓ Index Scan" : "⚠ Seq Scan",
      better: a.index_scan_used === b.index_scan_used ? null : a.index_scan_used ? "a" : "b",
    },
    {
      label: "Total Cost",
      aVal: fmtNum(a.total_cost),
      bVal: fmtNum(b.total_cost),
      better:
        a.total_cost == null || b.total_cost == null
          ? null
          : a.total_cost < b.total_cost
            ? "a"
            : a.total_cost > b.total_cost
              ? "b"
              : null,
    },
    {
      label: "Tempo real",
      aVal: fmtMs(a.actual_time_ms),
      bVal: fmtMs(b.actual_time_ms),
      better:
        a.actual_time_ms == null || b.actual_time_ms == null
          ? null
          : a.actual_time_ms < b.actual_time_ms
            ? "a"
            : a.actual_time_ms > b.actual_time_ms
              ? "b"
              : null,
    },
    {
      label: "Buffers (read)",
      aVal: fmtNum(a.shared_buffers_read),
      bVal: fmtNum(b.shared_buffers_read),
      better:
        a.shared_buffers_read == null || b.shared_buffers_read == null
          ? null
          : a.shared_buffers_read < b.shared_buffers_read
            ? "a"
            : a.shared_buffers_read > b.shared_buffers_read
              ? "b"
              : null,
    },
  ];
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Comparando captura de <strong>{new Date(a.created_at).toLocaleString("pt-BR")}</strong> com{" "}
        <strong>{new Date(b.created_at).toLocaleString("pt-BR")}</strong>.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Métrica</TableHead>
            <TableHead>A</TableHead>
            <TableHead>B</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.label}>
              <TableCell className="font-medium">{r.label}</TableCell>
              <TableCell className={r.better === "a" ? "text-success font-semibold" : ""}>{r.aVal}</TableCell>
              <TableCell className={r.better === "b" ? "text-success font-semibold" : ""}>{r.bVal}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function CleanupDiagnosticsView() {
  const [, setSearchParams] = useSearchParams();
  const runLog = useCleanupRunLog(50);
  const explainLog = useCleanupExplainLog(20);
  const [sheetEntry, setSheetEntry] = useState<CleanupExplainLogEntry | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [explainTable, setExplainTable] = useState<
    "notification_rate_limits" | "notification_rate_limit_hits"
  >("notification_rate_limits");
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

  const handleExplain = async (table: "notification_rate_limits" | "notification_rate_limit_hits") => {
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

      {/* Impacto do índice */}
      <CleanupIndexComparisonCard />

      {/* Duração recente por execução */}
      <CleanupRecentDurationCard />

      {/* Saúde por tabela (retenção automática) */}
      <CleanupHealthCard />


      {/* Capturar EXPLAIN */}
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
                onValueChange={(v) =>
                  setExplainTable(v as "notification_rate_limits" | "notification_rate_limit_hits")
                }
                disabled={busy !== null}
                options={[
                  { value: "notification_rate_limits", label: "notification_rate_limits" },
                  { value: "notification_rate_limit_hits", label: "notification_rate_limit_hits" },
                ]}
              />
            </div>
            <Button onClick={() => handleExplain(explainTable)} disabled={busy !== null}>
              {busy === explainTable ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Play className="h-4 w-4 mr-2" />
              )}
              Executar EXPLAIN agora
            </Button>
            {lastExplain && (
              <Button variant="ghost" size="sm" onClick={() => setLastExplain(null)}>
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

      {/* Executar cleanup */}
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
            <Button onClick={handleRunCleanup} disabled={busy !== null}>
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

      {/* Histórico de EXPLAIN */}
      <Card className="shadow-card">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Histórico de EXPLAIN</CardTitle>
            <CardDescription>
              Últimas capturas. Selecione 2 linhas para comparar antes/depois (ex.: validar índice).
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => explainLog.reload()}
              disabled={explainLog.loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${explainLog.loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              disabled={selected.length !== 2}
              onClick={() => setCompareOpen(true)}
            >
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
                    <TableRow
                      key={e.id}
                      className="cursor-pointer"
                      onClick={() => setSheetEntry(e)}
                    >
                      <TableCell onClick={(ev) => ev.stopPropagation()}>
                        <Checkbox
                          checked={selected.includes(e.id)}
                          onCheckedChange={() => toggleSelect(e.id)}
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
                        <Button variant="ghost" size="sm">Ver</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sheet detalhe */}
      <Sheet open={sheetEntry !== null} onOpenChange={(open) => !open && setSheetEntry(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Plano de execução</SheetTitle>
            <SheetDescription>
              {sheetEntry?.target_table} —{" "}
              {sheetEntry && new Date(sheetEntry.created_at).toLocaleString("pt-BR")}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4">
            {sheetEntry && <PlanSummary entry={sheetEntry} />}
          </div>
        </SheetContent>
      </Sheet>

      {/* Sheet comparação */}
      <Sheet open={compareOpen} onOpenChange={setCompareOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Comparação A × B</SheetTitle>
            <SheetDescription>Verde indica o melhor valor.</SheetDescription>
          </SheetHeader>
          <div className="mt-4">
            {compareA && compareB && <CompareView a={compareA} b={compareB} />}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
