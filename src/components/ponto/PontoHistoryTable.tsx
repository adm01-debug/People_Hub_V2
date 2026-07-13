import { useEffect, useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Calendar } from "lucide-react";
import type { TimeEntry } from "@/hooks/ponto/usePonto";
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import {
  DATE_RANGE_LABELS,
  aggregateByDay,
  buildChartData,
  buildExportRows,
  computeDateWindow,
  computePreviousTotals,
  computeTotals,
  countByAdjustment,
  countByPerimeter,
  exportFileBase,
  filterAndSortRows,
  fmtDuration,
  groupAdjustmentsByDay,
  groupEntriesByDay,
  summarizeAdjustmentsByDay,
  type AdjustmentFilter,
  type DateRange,
  type PageSize,
  type PerimeterFilter,
  type SortDir,
  type SortKey,
} from "@/lib/ponto/history";
import { PontoHistoryFilters } from "./history/PontoHistoryFilters";
import { PontoHistoryTotals } from "./history/PontoHistoryTotals";
import { PontoHistoryChart } from "./history/PontoHistoryChart";
import { PontoHistoryTableView } from "./history/PontoHistoryTable";
import { PontoHistoryPagination } from "./history/PontoHistoryPagination";

interface Props {
  entries: TimeEntry[];
  loading: boolean;
  adjustments?: TimeAdjustment[];
}

interface StoredPrefs {
  filter: PerimeterFilter;
  adjustment?: AdjustmentFilter;
  sortKey?: SortKey;
  sortDir?: SortDir;
  pageSize?: PageSize;
  dateRange?: DateRange;
}

const DEFAULT_PREFS: StoredPrefs = {
  filter: "all",
  adjustment: "all",
  sortKey: "date",
  sortDir: "desc",
  pageSize: 30,
  dateRange: "all",
};

function validatePrefs(raw: unknown): StoredPrefs | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const { filter: f, adjustment: a, sortKey: sk, sortDir: sd, pageSize: ps, dateRange: dr } = r;
  const validF = f === "all" || f === "inside" || f === "outside" || f === "unknown";
  const validA =
    a === undefined || a === "all" || a === "pending" || a === "approved" || a === "rejected" || a === "none";
  const validSk = sk === undefined || sk === "date" || sk === "total" || sk === "perimeter";
  const validSd = sd === undefined || sd === "asc" || sd === "desc";
  const validPs = ps === undefined || ps === 30 || ps === 50 || ps === 100;
  const validDr = dr === undefined || dr === "all" || dr === "7" || dr === "30" || dr === "90";
  if (!validF || !validA || !validSk || !validSd || !validPs || !validDr) return null;
  return {
    filter: f as PerimeterFilter,
    adjustment: (a ?? "all") as AdjustmentFilter,
    sortKey: (sk ?? "date") as SortKey,
    sortDir: (sd ?? "desc") as SortDir,
    pageSize: (ps ?? 30) as PageSize,
    dateRange: (dr ?? "all") as DateRange,
  };
}

/**
 * PontoHistoryTable — orquestrador do histórico de ponto.
 *
 * Camada pura em `@/lib/ponto/history`; sub-componentes em `./history/*`.
 * Aqui apenas: derivação de estado com useMemo, persistência de filtros e
 * geração dos arquivos CSV/PDF (lazy imports para não pesar o bundle inicial).
 */
export function PontoHistoryTable({ entries, loading, adjustments = [] }: Props) {
  const rows = useMemo(() => aggregateByDay(entries), [entries]);
  const entriesByDay = useMemo(() => groupEntriesByDay(entries), [entries]);
  const adjustmentsListByDay = useMemo(() => groupAdjustmentsByDay(adjustments), [adjustments]);
  const adjustmentsByDay = useMemo(() => summarizeAdjustmentsByDay(adjustments), [adjustments]);

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpand = (dateKey: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(dateKey)) next.delete(dateKey);
      else next.add(dateKey);
      return next;
    });
  };

  const { values: prefs, setValues: setPrefs } = useViewPreferences<StoredPrefs>(
    "ponto-history:filters",
    DEFAULT_PREFS,
    validatePrefs,
  );
  const filter = prefs.filter;
  const adjFilter: AdjustmentFilter = prefs.adjustment ?? "all";
  const sortKey: SortKey = prefs.sortKey ?? "date";
  const sortDir: SortDir = prefs.sortDir ?? "desc";
  const pageSize: PageSize = prefs.pageSize ?? 30;
  const dateRange: DateRange = prefs.dateRange ?? "all";

  const setFilter = (next: PerimeterFilter) => setPrefs({ ...prefs, filter: next });
  const setAdjFilter = (next: AdjustmentFilter) => setPrefs({ ...prefs, adjustment: next });
  const setPageSize = (next: PageSize) => setPrefs({ ...prefs, pageSize: next });
  const setDateRange = (next: DateRange) => setPrefs({ ...prefs, dateRange: next });
  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setPrefs({ ...prefs, sortKey: key, sortDir: sortDir === "asc" ? "desc" : "asc" });
    } else {
      setPrefs({ ...prefs, sortKey: key, sortDir: key === "date" ? "desc" : "asc" });
    }
  };

  const counts = useMemo(() => countByPerimeter(rows), [rows]);
  const adjCounts = useMemo(() => countByAdjustment(rows, adjustmentsByDay), [rows, adjustmentsByDay]);

  const dateWindow = useMemo(() => computeDateWindow(dateRange), [dateRange]);
  const dateCutoffKey = dateWindow?.currStartKey ?? null;
  const dateEndKey = dateWindow?.currEndKey ?? null;

  const filteredRows = useMemo(
    () =>
      filterAndSortRows({
        rows,
        filter,
        adjFilter,
        adjustmentsByDay,
        sortKey,
        sortDir,
        dateCutoffKey,
        dateEndKey,
      }),
    [rows, filter, adjFilter, adjustmentsByDay, sortKey, sortDir, dateCutoffKey, dateEndKey],
  );

  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [filter, adjFilter, sortKey, sortDir, pageSize, dateRange]);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredRows, currentPage, pageSize],
  );

  const totals = useMemo(() => computeTotals(filteredRows, adjustmentsByDay), [filteredRows, adjustmentsByDay]);
  const previousTotals = useMemo(
    () => computePreviousTotals(rows, dateWindow, filter, adjFilter, adjustmentsByDay),
    [rows, dateWindow, filter, adjFilter, adjustmentsByDay],
  );
  const chartData = useMemo(() => buildChartData(filteredRows), [filteredRows]);

  const handleExportCsv = () => {
    const header = [
      "Data", "Entrada", "Intervalo", "Retorno", "Saida", "Total",
      "Perimetro", "Distancia_m",
      "Ajustes_Pendentes", "Ajustes_Aprovados", "Ajustes_Rejeitados",
    ];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [header.join(",")];
    for (const r of buildExportRows(filteredRows, adjustmentsByDay)) {
      lines.push(
        [
          escape(r.data), escape(r.entrada), escape(r.intervalo), escape(r.retorno),
          escape(r.saida), escape(r.total), escape(r.perimetro), escape(r.distancia),
          escape(String(r.pendentes)), escape(String(r.aprovados)), escape(String(r.rejeitados)),
        ].join(","),
      );
    }
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportFileBase(dateRange)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = async () => {
    const [{ default: jsPDF }, autoTableMod] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const autoTable = (autoTableMod as { default: (doc: unknown, opts: unknown) => void }).default;
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(14);
    doc.text("Histórico de Ponto", 40, 40);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(
      `Período: ${DATE_RANGE_LABELS[dateRange]} · Gerado em ${new Date().toLocaleString("pt-BR")}`,
      40,
      58,
    );
    doc.setTextColor(0);
    doc.setFontSize(9);
    doc.text(
      `Totais — Horas: ${fmtDuration(totals.totalMinutes)} · Média/dia: ${fmtDuration(totals.avgMinutes)} · Dias trabalhados: ${totals.daysWithWork} · Fora da sede: ${totals.daysOutside} · Ajustes pendentes: ${totals.pendingAdjustments}`,
      40,
      76,
    );
    autoTable(doc, {
      startY: 92,
      head: [[
        "Data", "Entrada", "Intervalo", "Retorno", "Saída", "Total",
        "Perímetro", "Dist. (m)", "Pend.", "Aprov.", "Rej.",
      ]],
      body: buildExportRows(filteredRows, adjustmentsByDay).map((r) => [
        r.data, r.entrada, r.intervalo, r.retorno, r.saida, r.total,
        r.perimetro, r.distancia, r.pendentes, r.aprovados, r.rejeitados,
      ]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 40, right: 40 },
    });
    doc.save(`${exportFileBase(dateRange)}.pdf`);
  };

  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-live="polite">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title="Nenhum registro ainda"
        description="Assim que você bater o ponto, o histórico dos últimos dias aparecerá aqui."
      />
    );
  }

  return (
    <div className="space-y-4">
      <PontoHistoryFilters
        filter={filter}
        adjFilter={adjFilter}
        dateRange={dateRange}
        pageSize={pageSize}
        dateWindow={dateWindow}
        counts={counts}
        adjCounts={adjCounts}
        hasFilteredRows={filteredRows.length > 0}
        onFilterChange={setFilter}
        onAdjFilterChange={setAdjFilter}
        onDateRangeChange={setDateRange}
        onPageSizeChange={setPageSize}
        onExportCsv={handleExportCsv}
        onExportPdf={handleExportPdf}
      />

      {filteredRows.length > 0 && (
        <PontoHistoryTotals totals={totals} previousTotals={previousTotals} dateWindow={dateWindow} />
      )}

      {chartData.length > 1 && <PontoHistoryChart data={chartData} />}

      {filteredRows.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Nenhum dia neste filtro"
          description="Ajuste o filtro de perímetro para ver mais registros."
        />
      ) : (
        <PontoHistoryTableView
          rows={pagedRows}
          expanded={expanded}
          sortKey={sortKey}
          sortDir={sortDir}
          entriesByDay={entriesByDay}
          adjustmentsByDay={adjustmentsByDay}
          adjustmentsListByDay={adjustmentsListByDay}
          onToggleExpand={toggleExpand}
          onToggleSort={toggleSort}
          onAdjFilterChange={setAdjFilter}
        />
      )}

      {filteredRows.length > pageSize && (
        <PontoHistoryPagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalRows={filteredRows.length}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
