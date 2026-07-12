import { Fragment, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Calendar, Filter, Download, ArrowUp, ArrowDown, ArrowUpDown, ChevronLeft, ChevronRight, ChevronDown, LogIn, Coffee, Play, LogOut, ClipboardEdit } from "lucide-react";
import type { TimeEntry } from "@/hooks/ponto/usePonto";

type PageSize = 30 | 50 | 100;
const PAGE_SIZE_OPTIONS: PageSize[] = [30, 50, 100];
type DateRange = "all" | "7" | "30" | "90";
const DATE_RANGE_LABELS: Record<DateRange, string> = {
  all: "Tudo",
  "7": "7 dias",
  "30": "30 dias",
  "90": "90 dias",
};
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { ResponsiveContainer, BarChart, Bar, Cell, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";

const DAILY_GOAL_HOURS = 8;
const GOAL_TOLERANCE_HOURS = 0.25; // ±15min counts as "na meta"

/**
 * Delta badge — compara valor atual vs período anterior de mesmo tamanho.
 * `invert=true` para métricas em que "menos é melhor" (fora da sede, pendentes).
 */
function DeltaBadge({
  curr,
  prev,
  formatDiff,
  invert = false,
}: {
  curr: number;
  prev: number | undefined;
  formatDiff: (diff: number) => string;
  invert?: boolean;
}) {
  if (prev === undefined) return null;
  const diff = curr - prev;
  if (diff === 0 && prev === 0) {
    return <div className="mt-0.5 text-[10px] text-muted-foreground">vs anterior: —</div>;
  }
  const pct = prev === 0 ? null : Math.round((diff / prev) * 100);
  const goodDirection = invert ? diff < 0 : diff > 0;
  const badDirection = invert ? diff > 0 : diff < 0;
  const color =
    diff === 0
      ? "text-muted-foreground"
      : goodDirection
        ? "text-green-600 dark:text-green-400"
        : badDirection
          ? "text-destructive"
          : "text-muted-foreground";
  const arrow = diff === 0 ? "→" : diff > 0 ? "▲" : "▼";
  const pctLabel = pct === null ? "novo" : `${Math.abs(pct)}%`;
  return (
    <div
      className={`mt-0.5 text-[10px] tabular-nums ${color}`}
      title={`Período anterior: ${formatDiff(prev)}`}
    >
      {arrow} {formatDiff(diff)} ({pctLabel})
    </div>
  );
}


type SortKey = "date" | "total" | "perimeter";
type SortDir = "asc" | "desc";
const PERIMETER_ORDER: Record<PerimeterStatus, number> = { inside: 0, outside: 1, unknown: 2 };


interface Props {
  entries: TimeEntry[];
  loading: boolean;
  adjustments?: TimeAdjustment[];
}

type AdjustmentSummary = { pending: number; approved: number; rejected: number };


type PerimeterStatus = "inside" | "outside" | "unknown";
type PerimeterFilter = "all" | PerimeterStatus;
type AdjustmentFilter = "all" | "pending" | "approved" | "rejected" | "none";

interface DayRow {
  dateKey: string;
  dateLabel: string;
  check_in?: string;
  break_start?: string;
  break_end?: string;
  check_out?: string;
  totalMinutes: number;
  perimeter?: PerimeterStatus;
  distanceMeters?: number;
}

function readPerimeter(e: TimeEntry): { status?: PerimeterStatus; distance?: number } {
  const info = e.device_info as Record<string, unknown> | null | undefined;
  if (!info || typeof info !== "object") return {};
  const status = info.perimeter_status;
  const distance = info.distance_from_office_meters;
  return {
    status:
      status === "inside" || status === "outside" || status === "unknown"
        ? status
        : undefined,
    distance: typeof distance === "number" ? distance : undefined,
  };
}


function fmtTime(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function fmtDuration(minutes: number): string {
  if (minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}h`;
}

/**
 * Agrupa entries por dia local e reduz a colunas: entrada / pausa / retorno / saída.
 * Total de horas = (out - in) - (break_end - break_start), clamp em zero.
 * Retorna DIAS em ordem decrescente (mais recente primeiro).
 */
function aggregateByDay(entries: TimeEntry[]): DayRow[] {
  const byDay = new Map<string, DayRow>();
  for (const e of entries) {
    const d = new Date(e.entry_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate(),
    ).padStart(2, "0")}`;
    let row = byDay.get(key);
    if (!row) {
      row = {
        dateKey: key,
        dateLabel: d.toLocaleDateString("pt-BR"),
        totalMinutes: 0,
      };
      byDay.set(key, row);
    }
    const peri = readPerimeter(e);
    if (peri.status) {
      if (e.type === "check_in" || !row.perimeter) {
        row.perimeter = peri.status;
        row.distanceMeters = peri.distance;
      }
    }
    switch (e.type) {
      case "check_in":
        if (!row.check_in || new Date(e.entry_at) < new Date(row.check_in)) row.check_in = e.entry_at;
        break;
      case "break_start":
        if (!row.break_start || new Date(e.entry_at) < new Date(row.break_start))
          row.break_start = e.entry_at;
        break;
      case "break_end":
        if (!row.break_end || new Date(e.entry_at) > new Date(row.break_end))
          row.break_end = e.entry_at;
        break;
      case "check_out":
        if (!row.check_out || new Date(e.entry_at) > new Date(row.check_out))
          row.check_out = e.entry_at;
        break;
    }
  }
  for (const row of byDay.values()) {
    if (row.check_in && row.check_out) {
      const worked = new Date(row.check_out).getTime() - new Date(row.check_in).getTime();
      let breakMs = 0;
      if (row.break_start && row.break_end) {
        breakMs = Math.max(0, new Date(row.break_end).getTime() - new Date(row.break_start).getTime());
      }
      row.totalMinutes = Math.max(0, Math.floor((worked - breakMs) / 60000));
    }
  }
  return Array.from(byDay.values()).sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
}

const FILTER_LABELS: Record<PerimeterFilter, string> = {
  all: "Todos",
  inside: "Na sede",
  outside: "Fora",
  unknown: "Sem dado",
};

const ADJ_FILTER_LABELS: Record<AdjustmentFilter, string> = {
  all: "Todos",
  pending: "Pendentes",
  approved: "Aprovados",
  rejected: "Rejeitados",
  none: "Sem ajuste",
};

function SortHeader({
  label,
  k,
  sortKey,
  sortDir,
  onToggle,
}: {
  label: string;
  k: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onToggle: (k: SortKey) => void;
}) {
  const active = sortKey === k;
  const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs"
      aria-sort={!active ? "none" : sortDir === "asc" ? "ascending" : "descending"}
    >
      <button
        type="button"
        onClick={() => onToggle(k)}
        className="inline-flex items-center gap-1 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        aria-label={`Ordenar por ${label}`}
      >
        {label}
        <Icon className={`w-3 h-3 ${active ? "opacity-100" : "opacity-40"}`} />
      </button>
    </th>
  );
}


export function PontoHistoryTable({ entries, loading, adjustments = [] }: Props) {
  const rows = useMemo(() => aggregateByDay(entries), [entries]);
  const entriesByDay = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();
    for (const e of entries) {
      const d = new Date(e.entry_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const arr = map.get(key) ?? [];
      arr.push(e);
      map.set(key, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime());
    }
    return map;
  }, [entries]);
  const adjustmentsListByDay = useMemo(() => {
    const map = new Map<string, TimeAdjustment[]>();
    for (const a of adjustments) {
      const d = new Date(a.requested_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const arr = map.get(key) ?? [];
      arr.push(a);
      map.set(key, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime());
    }
    return map;
  }, [adjustments]);
  const adjustmentsByDay = useMemo(() => {
    const map = new Map<string, AdjustmentSummary>();
    for (const a of adjustments) {
      const d = new Date(a.requested_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const entry = map.get(key) ?? { pending: 0, approved: 0, rejected: 0 };
      if (a.status === "pending") entry.pending += 1;
      else if (a.status === "approved") entry.approved += 1;
      else if (a.status === "rejected") entry.rejected += 1;
      map.set(key, entry);
    }
    return map;
  }, [adjustments]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpand = (dateKey: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(dateKey)) next.delete(dateKey);
      else next.add(dateKey);
      return next;
    });
  };

  const { values: prefs, setValues: setPrefs } = useViewPreferences<{
    filter: PerimeterFilter;
    adjustment?: AdjustmentFilter;
    sortKey?: SortKey;
    sortDir?: SortDir;
    pageSize?: PageSize;
    dateRange?: DateRange;
  }>(
    "ponto-history:filters",
    { filter: "all", adjustment: "all", sortKey: "date", sortDir: "desc", pageSize: 30, dateRange: "all" },
    (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const r = raw as Record<string, unknown>;
      const f = r.filter;
      const a = r.adjustment;
      const sk = r.sortKey;
      const sd = r.sortDir;
      const ps = r.pageSize;
      const dr = r.dateRange;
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
    },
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

  const counts = useMemo(() => {
    const c: Record<PerimeterFilter, number> = { all: rows.length, inside: 0, outside: 0, unknown: 0 };
    for (const r of rows) {
      const s: PerimeterStatus = r.perimeter ?? "unknown";
      c[s] += 1;
    }
    return c;
  }, [rows]);

  const adjCounts = useMemo(() => {
    const c: Record<AdjustmentFilter, number> = { all: rows.length, pending: 0, approved: 0, rejected: 0, none: 0 };
    for (const r of rows) {
      const adj = adjustmentsByDay.get(r.dateKey);
      if (!adj) c.none += 1;
      else {
        if (adj.pending > 0) c.pending += 1;
        if (adj.approved > 0) c.approved += 1;
        if (adj.rejected > 0) c.rejected += 1;
      }
    }
    return c;
  }, [rows, adjustmentsByDay]);

  const toKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const formatBR = (key: string) => {
    const [y, m, d] = key.split("-");
    return `${d}/${m}/${y.slice(2)}`;
  };

  const dateWindow = useMemo(() => {
    if (dateRange === "all") return null;
    const days = Number(dateRange);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currStart = new Date(today);
    currStart.setDate(currStart.getDate() - (days - 1));
    const prevEnd = new Date(currStart);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - (days - 1));
    return {
      days,
      currStartKey: toKey(currStart),
      currEndKey: toKey(today),
      prevStartKey: toKey(prevStart),
      prevEndKey: toKey(prevEnd),
    };
  }, [dateRange]);

  const dateCutoffKey = dateWindow?.currStartKey ?? null;
  const dateEndKey = dateWindow?.currEndKey ?? null;

  const filteredRows = useMemo(() => {
    const filtered = rows.filter((r) => {
      // Janela ATUAL — mesmos limites usados pelo comparativo (previousTotals),
      // garantindo que drill-down, gráfico e delta operem no mesmo intervalo.
      if (dateCutoffKey && r.dateKey < dateCutoffKey) return false;
      if (dateEndKey && r.dateKey > dateEndKey) return false;
      if (filter !== "all" && (r.perimeter ?? "unknown") !== filter) return false;
      if (adjFilter !== "all") {
        const adj = adjustmentsByDay.get(r.dateKey);
        if (adjFilter === "none") {
          if (adj) return false;
        } else {
          if (!adj || adj[adjFilter] <= 0) return false;
        }
      }
      return true;
    });
    const dir = sortDir === "asc" ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      if (sortKey === "total") return (a.totalMinutes - b.totalMinutes) * dir;
      if (sortKey === "perimeter") {
        return (PERIMETER_ORDER[a.perimeter ?? "unknown"] - PERIMETER_ORDER[b.perimeter ?? "unknown"]) * dir;
      }
      return (a.dateKey < b.dateKey ? -1 : a.dateKey > b.dateKey ? 1 : 0) * dir;
    });
    return sorted;
  }, [rows, filter, adjFilter, adjustmentsByDay, sortKey, sortDir, dateCutoffKey, dateEndKey]);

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

  const totals = useMemo(() => {
    let totalMinutes = 0;
    let daysWithWork = 0;
    let daysOutside = 0;
    let daysInside = 0;
    let daysUnknown = 0;
    let pendingAdjustments = 0;
    for (const r of filteredRows) {
      if (r.totalMinutes > 0) {
        totalMinutes += r.totalMinutes;
        daysWithWork += 1;
      }
      const p = r.perimeter ?? "unknown";
      if (p === "inside") daysInside += 1;
      else if (p === "outside") daysOutside += 1;
      else daysUnknown += 1;
      const adj = adjustmentsByDay.get(r.dateKey);
      if (adj) pendingAdjustments += adj.pending;
    }
    const avgMinutes = daysWithWork > 0 ? Math.round(totalMinutes / daysWithWork) : 0;
    return { totalMinutes, daysWithWork, daysOutside, daysInside, daysUnknown, avgMinutes, pendingAdjustments };
  }, [filteredRows, adjustmentsByDay]);

  const previousTotals = useMemo(() => {
    if (!dateWindow) return null;
    const { prevStartKey, prevEndKey } = dateWindow;
    let totalMinutes = 0;
    let daysWithWork = 0;
    let daysOutside = 0;
    let pendingAdjustments = 0;
    for (const r of rows) {
      if (r.dateKey < prevStartKey || r.dateKey > prevEndKey) continue;
      if (filter !== "all" && (r.perimeter ?? "unknown") !== filter) continue;
      if (adjFilter !== "all") {
        const adj = adjustmentsByDay.get(r.dateKey);
        if (adjFilter === "none") {
          if (adj) continue;
        } else if (!adj || adj[adjFilter] <= 0) continue;
      }
      if (r.totalMinutes > 0) {
        totalMinutes += r.totalMinutes;
        daysWithWork += 1;
      }
      if ((r.perimeter ?? "unknown") === "outside") daysOutside += 1;
      const adj = adjustmentsByDay.get(r.dateKey);
      if (adj) pendingAdjustments += adj.pending;
    }
    const avgMinutes = daysWithWork > 0 ? Math.round(totalMinutes / daysWithWork) : 0;
    return { totalMinutes, daysWithWork, daysOutside, avgMinutes, pendingAdjustments };
  }, [rows, dateWindow, filter, adjFilter, adjustmentsByDay]);

  const chartData = useMemo(() => {
    return [...filteredRows]
      .sort((a, b) => (a.dateKey < b.dateKey ? -1 : 1))
      .map((r) => ({
        dateKey: r.dateKey,
        label: r.dateLabel.slice(0, 5),
        hours: Math.round((r.totalMinutes / 60) * 100) / 100,
        perimeter: r.perimeter ?? "unknown",
      }));
  }, [filteredRows]);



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

  const exportFileBase = () => {
    const today = new Date().toISOString().slice(0, 10);
    const rangeSuffix = dateRange === "all" ? "todos" : `${dateRange}d`;
    return `ponto-historico-${rangeSuffix}-${today}`;
  };

  const buildExportRows = () =>
    filteredRows.map((r) => {
      const adj = adjustmentsByDay.get(r.dateKey);
      return {
        data: r.dateLabel,
        entrada: fmtTime(r.check_in),
        intervalo: fmtTime(r.break_start),
        retorno: fmtTime(r.break_end),
        saida: fmtTime(r.check_out),
        total: fmtDuration(r.totalMinutes),
        perimetro: r.perimeter ?? "unknown",
        distancia: typeof r.distanceMeters === "number" ? String(Math.round(r.distanceMeters)) : "",
        pendentes: adj?.pending ?? 0,
        aprovados: adj?.approved ?? 0,
        rejeitados: adj?.rejected ?? 0,
      };
    });

  const handleExportCsv = () => {
    const header = [
      "Data", "Entrada", "Intervalo", "Retorno", "Saida", "Total",
      "Perimetro", "Distancia_m",
      "Ajustes_Pendentes", "Ajustes_Aprovados", "Ajustes_Rejeitados",
    ];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [header.join(",")];
    for (const r of buildExportRows()) {
      lines.push([
        escape(r.data), escape(r.entrada), escape(r.intervalo), escape(r.retorno),
        escape(r.saida), escape(r.total), escape(r.perimetro), escape(r.distancia),
        escape(String(r.pendentes)), escape(String(r.aprovados)), escape(String(r.rejeitados)),
      ].join(","));
    }

    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exportFileBase()}.csv`;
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
    const title = "Histórico de Ponto";
    const subtitle = `Período: ${DATE_RANGE_LABELS[dateRange]} · Gerado em ${new Date().toLocaleString("pt-BR")}`;
    doc.setFontSize(14);
    doc.text(title, 40, 40);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(subtitle, 40, 58);
    doc.setTextColor(0);

    doc.setFontSize(9);
    const totalHoras = fmtDuration(totals.totalMinutes);
    const mediaHoras = fmtDuration(totals.avgMinutes);
    doc.text(
      `Totais — Horas: ${totalHoras} · Média/dia: ${mediaHoras} · Dias trabalhados: ${totals.daysWithWork} · Fora da sede: ${totals.daysOutside} · Ajustes pendentes: ${totals.pendingAdjustments}`,
      40,
      76,
    );

    autoTable(doc, {
      startY: 92,
      head: [[
        "Data", "Entrada", "Intervalo", "Retorno", "Saída", "Total",
        "Perímetro", "Dist. (m)", "Pend.", "Aprov.", "Rej.",
      ]],
      body: buildExportRows().map((r) => [
        r.data, r.entrada, r.intervalo, r.retorno, r.saida, r.total,
        r.perimetro, r.distancia, r.pendentes, r.aprovados, r.rejeitados,
      ]),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 40, right: 40 },
    });

    doc.save(`${exportFileBase()}.pdf`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filtro por perímetro">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground mr-1">
          <Filter className="w-3.5 h-3.5" /> Perímetro:
        </span>
        {(Object.keys(FILTER_LABELS) as PerimeterFilter[]).map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={filter === key ? "default" : "outline"}
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className="h-7 px-3 text-xs"
          >
            {FILTER_LABELS[key]}
            <span className="ml-1.5 opacity-70 tabular-nums">({counts[key]})</span>
          </Button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            disabled={filteredRows.length === 0}
            className="h-7 px-3 text-xs"
            aria-label="Exportar histórico filtrado como CSV"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> CSV
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleExportPdf}
            disabled={filteredRows.length === 0}
            className="h-7 px-3 text-xs"
            aria-label="Exportar histórico filtrado como PDF"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filtro por ajuste">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground mr-1">
          <Filter className="w-3.5 h-3.5" /> Ajustes:
        </span>
        {(Object.keys(ADJ_FILTER_LABELS) as AdjustmentFilter[]).map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={adjFilter === key ? "default" : "outline"}
            onClick={() => setAdjFilter(key)}
            aria-pressed={adjFilter === key}
            className="h-7 px-3 text-xs"
          >
            {ADJ_FILTER_LABELS[key]}
            <span className="ml-1.5 opacity-70 tabular-nums">({adjCounts[key]})</span>
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Período e paginação">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground mr-1">
          <Calendar className="w-3.5 h-3.5" /> Período:
        </span>
        {(Object.keys(DATE_RANGE_LABELS) as DateRange[]).map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={dateRange === key ? "default" : "outline"}
            onClick={() => setDateRange(key)}
            aria-pressed={dateRange === key}
            className="h-7 px-3 text-xs"
          >
            {DATE_RANGE_LABELS[key]}
          </Button>
        ))}
        {dateWindow && (
          <span
            className="text-[11px] text-muted-foreground tabular-nums"
            aria-label="Intervalo aplicado a listagem, gráfico e comparativo"
            title="Mesmo intervalo usado no drill-down, gráfico e delta vs período anterior"
          >
            {formatBR(dateWindow.currStartKey)} – {formatBR(dateWindow.currEndKey)}
            {" · vs "}
            {formatBR(dateWindow.prevStartKey)} – {formatBR(dateWindow.prevEndKey)}
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground ml-auto mr-1">
          Por página:
        </span>
        {PAGE_SIZE_OPTIONS.map((n) => (
          <Button
            key={n}
            type="button"
            size="sm"
            variant={pageSize === n ? "default" : "outline"}
            onClick={() => setPageSize(n)}
            aria-pressed={pageSize === n}
            className="h-7 px-3 text-xs tabular-nums"
          >
            {n}
          </Button>
        ))}
      </div>

      {filteredRows.length > 0 && (
        <div
          className="grid grid-cols-2 md:grid-cols-5 gap-2"
          role="group"
          aria-label={
            previousTotals
              ? `Totais do período filtrado, com comparação aos ${dateWindow?.days ?? 0} dias anteriores`
              : "Totais do período filtrado"
          }
        >
          <div className="rounded-lg border bg-card px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Horas totais</div>
            <div className="text-sm font-semibold tabular-nums">{fmtDuration(totals.totalMinutes)}</div>
            <DeltaBadge curr={totals.totalMinutes} prev={previousTotals?.totalMinutes} formatDiff={(d) => fmtDuration(Math.abs(d))} />
          </div>
          <div className="rounded-lg border bg-card px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Média/dia</div>
            <div className="text-sm font-semibold tabular-nums">{fmtDuration(totals.avgMinutes)}</div>
            <DeltaBadge curr={totals.avgMinutes} prev={previousTotals?.avgMinutes} formatDiff={(d) => fmtDuration(Math.abs(d))} />
          </div>
          <div className="rounded-lg border bg-card px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Dias trabalhados</div>
            <div className="text-sm font-semibold tabular-nums">{totals.daysWithWork}</div>
            <DeltaBadge curr={totals.daysWithWork} prev={previousTotals?.daysWithWork} formatDiff={(d) => `${Math.abs(d)}d`} />
          </div>
          <div className="rounded-lg border bg-card px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Dias fora da sede</div>
            <div className={`text-sm font-semibold tabular-nums ${totals.daysOutside > 0 ? "text-destructive" : ""}`}>
              {totals.daysOutside}
            </div>
            <DeltaBadge curr={totals.daysOutside} prev={previousTotals?.daysOutside} formatDiff={(d) => `${Math.abs(d)}d`} invert />
          </div>
          <div className="rounded-lg border bg-card px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Ajustes pendentes</div>
            <div className={`text-sm font-semibold tabular-nums ${totals.pendingAdjustments > 0 ? "text-amber-600 dark:text-amber-400" : ""}`}>
              {totals.pendingAdjustments}
            </div>
            <DeltaBadge curr={totals.pendingAdjustments} prev={previousTotals?.pendingAdjustments} formatDiff={(d) => `${Math.abs(d)}`} invert />
          </div>
        </div>
      )}

      {chartData.length > 1 && (
        <div className="rounded-xl border bg-card p-3" aria-label="Gráfico de horas trabalhadas por dia">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Horas por dia
            </span>
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {chartData.length} dias
            </span>
          </div>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => {
                    const delta = v - DAILY_GOAL_HOURS;
                    const sign = delta >= 0 ? "+" : "";
                    const label =
                      Math.abs(delta) <= GOAL_TOLERANCE_HOURS
                        ? "na meta"
                        : delta > 0
                          ? "acima da meta"
                          : "abaixo da meta";
                    return [`${v.toFixed(2)}h (${sign}${delta.toFixed(2)}h · ${label})`, "Horas"];
                  }}
                  labelFormatter={(l) => `Dia ${l}`}
                />
                <ReferenceLine
                  y={DAILY_GOAL_HOURS}
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="3 3"
                  strokeOpacity={0.6}
                  label={{
                    value: `Meta ${DAILY_GOAL_HOURS}h`,
                    position: "insideTopRight",
                    fill: "hsl(var(--muted-foreground))",
                    fontSize: 10,
                  }}
                />
                <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                  {chartData.map((d) => {
                    const delta = d.hours - DAILY_GOAL_HOURS;
                    const color =
                      d.hours === 0
                        ? "hsl(var(--muted))"
                        : Math.abs(delta) <= GOAL_TOLERANCE_HOURS
                          ? "hsl(var(--primary))"
                          : delta > 0
                            ? "hsl(142 71% 45%)"
                            : "hsl(var(--destructive))";
                    return <Cell key={d.dateKey} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}




      {filteredRows.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Nenhum dia neste filtro"
          description="Ajuste o filtro de perímetro para ver mais registros."
        />
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b">
              <tr>
                <SortHeader label="Data" k="date" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} />
                <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Entrada</th>
                <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Intervalo</th>
                <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Retorno</th>
                <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Saída</th>
                <SortHeader label="Total" k="total" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} />
                <SortHeader label="Perímetro" k="perimeter" sortKey={sortKey} sortDir={sortDir} onToggle={toggleSort} />
                <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Ajustes</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {pagedRows.map((row) => {
                const isOpen = expanded.has(row.dateKey);
                const dayEntries = entriesByDay.get(row.dateKey) ?? [];
                const dayAdjustments = adjustmentsListByDay.get(row.dateKey) ?? [];
                const eventMeta: Record<string, { label: string; Icon: typeof LogIn; cls: string }> = {
                  check_in: { label: "Entrada", Icon: LogIn, cls: "text-emerald-600 dark:text-emerald-400" },
                  break_start: { label: "Início do intervalo", Icon: Coffee, cls: "text-amber-600 dark:text-amber-400" },
                  break_end: { label: "Fim do intervalo", Icon: Play, cls: "text-sky-600 dark:text-sky-400" },
                  check_out: { label: "Saída", Icon: LogOut, cls: "text-destructive" },
                };
                return (
                <Fragment key={row.dateKey}>
                <tr className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-4 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleExpand(row.dateKey)}
                      aria-expanded={isOpen}
                      aria-controls={`day-details-${row.dateKey}`}
                      aria-label={`${isOpen ? "Recolher" : "Expandir"} detalhes de ${row.dateLabel}`}
                      className="inline-flex items-center gap-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring hover:text-foreground"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-0" : "-rotate-90"} text-muted-foreground`}
                      />
                      <span>{row.dateLabel}</span>
                    </button>
                  </td>
                  <td className="px-4 py-4 font-mono text-muted-foreground">{fmtTime(row.check_in)}</td>
                  <td className="px-4 py-4 font-mono text-muted-foreground">{fmtTime(row.break_start)}</td>
                  <td className="px-4 py-4 font-mono text-muted-foreground">{fmtTime(row.break_end)}</td>
                  <td className="px-4 py-4 font-mono text-muted-foreground">{fmtTime(row.check_out)}</td>
                  <td className="px-4 py-4">
                    <Badge variant="secondary" className="font-mono">
                      {fmtDuration(row.totalMinutes)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4">
                    {row.perimeter === "inside" && (
                      <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
                        Na sede{typeof row.distanceMeters === "number" ? ` · ${Math.round(row.distanceMeters)}m` : ""}
                      </Badge>
                    )}
                    {row.perimeter === "outside" && (
                      <Badge variant="secondary" className="bg-destructive/15 text-destructive border-destructive/30">
                        Fora{typeof row.distanceMeters === "number" ? ` · ${Math.round(row.distanceMeters)}m` : ""}
                      </Badge>
                    )}
                    {(!row.perimeter || row.perimeter === "unknown") && (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {(() => {
                      const adj = adjustmentsByDay.get(row.dateKey);
                      if (!adj) return <span className="text-xs text-muted-foreground">—</span>;
                      const chip = (
                        status: "pending" | "approved" | "rejected",
                        label: string,
                        cls: string,
                        count: number,
                      ) => (
                        <button
                          type="button"
                          onClick={() => setAdjFilter(status)}
                          aria-label={`Filtrar por ${label.toLowerCase()}`}
                          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                        >
                          <Badge variant="secondary" className={`${cls} cursor-pointer hover:opacity-80 transition`}>
                            {count} {label}{count > 1 ? "s" : ""}
                          </Badge>
                        </button>
                      );
                      return (
                        <div className="flex flex-wrap gap-1">
                          {adj.pending > 0 && chip("pending", "pendente", "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30", adj.pending)}
                          {adj.approved > 0 && chip("approved", "aprovado", "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30", adj.approved)}
                          {adj.rejected > 0 && chip("rejected", "rejeitado", "bg-destructive/15 text-destructive border-destructive/30", adj.rejected)}
                        </div>
                      );
                    })()}
                  </td>
                </tr>
                {isOpen && (
                  <tr id={`day-details-${row.dateKey}`} className="bg-muted/20">
                    <td colSpan={8} className="px-4 py-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                            Timeline de batidas ({dayEntries.length})
                          </div>
                          {dayEntries.length === 0 ? (
                            <span className="text-xs text-muted-foreground">Sem batidas registradas.</span>
                          ) : (
                            <ol className="space-y-2">
                              {dayEntries.map((e) => {
                                const meta = eventMeta[e.type] ?? { label: e.type, Icon: LogIn, cls: "text-muted-foreground" };
                                const peri = readPerimeter(e);
                                return (
                                  <li key={e.id} className="flex items-start gap-2 text-xs">
                                    <meta.Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${meta.cls}`} aria-hidden />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium">{meta.label}</span>
                                        <span className="font-mono text-muted-foreground">{fmtTime(e.entry_at)}</span>
                                        {peri.status === "inside" && (
                                          <Badge variant="secondary" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] px-1.5 py-0">
                                            Na sede{typeof peri.distance === "number" ? ` · ${Math.round(peri.distance)}m` : ""}
                                          </Badge>
                                        )}
                                        {peri.status === "outside" && (
                                          <Badge variant="secondary" className="bg-destructive/15 text-destructive border-destructive/30 text-[10px] px-1.5 py-0">
                                            Fora{typeof peri.distance === "number" ? ` · ${Math.round(peri.distance)}m` : ""}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </div>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2 flex items-center gap-1">
                            <ClipboardEdit className="w-3 h-3" aria-hidden />
                            Ajustes vinculados ({dayAdjustments.length})
                          </div>
                          {dayAdjustments.length === 0 ? (
                            <span className="text-xs text-muted-foreground">Nenhum ajuste solicitado para este dia.</span>
                          ) : (
                            <ul className="space-y-2">
                              {dayAdjustments.map((a) => {
                                const statusCls =
                                  a.status === "pending"
                                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                    : a.status === "approved"
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                      : "bg-destructive/15 text-destructive border-destructive/30";
                                const statusLabel =
                                  a.status === "pending" ? "Pendente" : a.status === "approved" ? "Aprovado" : "Rejeitado";
                                return (
                                  <li key={a.id} className="text-xs rounded-md border bg-card px-2 py-2">
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                      <Badge variant="secondary" className={`${statusCls} text-[10px] px-1.5 py-0`}>
                                        {statusLabel}
                                      </Badge>
                                      <span className="text-muted-foreground font-mono">
                                        {new Date(a.requested_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                                      </span>
                                    </div>
                                    {a.reason && (
                                      <div className="text-foreground/80 break-words">{a.reason}</div>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filteredRows.length > pageSize && (
        <div
          className="flex items-center justify-between gap-2 pt-2"
          role="navigation"
          aria-label="Paginação do histórico"
        >
          <span className="text-xs text-muted-foreground tabular-nums">
            Mostrando {(currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, filteredRows.length)} de {filteredRows.length}
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="h-7 px-2 text-xs"
              aria-label="Página anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <span className="text-xs tabular-nums px-2" aria-live="polite">
              {currentPage} / {totalPages}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="h-7 px-2 text-xs"
              aria-label="Próxima página"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
