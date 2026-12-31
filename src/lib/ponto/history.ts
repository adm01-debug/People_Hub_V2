/**
 * Ponto history — camada pura (sem React) reutilizável e testável.
 *
 * Responsabilidades:
 * - Tipos e constantes de domínio (filtros, ordenação, período)
 * - Agregação por dia (aggregateByDay) e leitura de perímetro
 * - Formatação (fmtTime, fmtDuration, toDateKey, formatBR)
 * - Cálculo de totais, janelas comparativas e dataset do gráfico
 * - Construção de linhas para exportação (CSV / PDF)
 *
 * Nada aqui toca DOM ou hooks — o componente React apenas orquestra.
 */
import type { TimeEntry } from "@/hooks/ponto/usePonto";
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";
import { toLocalDateString } from "@/lib/dates";

// ---------------------------------------------------------------------------
// Constantes de domínio
// ---------------------------------------------------------------------------

export const DAILY_GOAL_HOURS = 8;
/** ±15 min conta como "na meta" (tolerância visual do gráfico). */
export const GOAL_TOLERANCE_HOURS = 0.25;

export const PAGE_SIZE_OPTIONS = [30, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];

export type DateRange = "all" | "7" | "30" | "90";
export const DATE_RANGE_LABELS: Record<DateRange, string> = {
  all: "Tudo",
  "7": "7 dias",
  "30": "30 dias",
  "90": "90 dias",
};

export type PerimeterStatus = "inside" | "outside" | "unknown";
export type PerimeterFilter = "all" | PerimeterStatus;
export type AdjustmentFilter = "all" | "pending" | "approved" | "rejected" | "none";
export type SortKey = "date" | "total" | "perimeter";
export type SortDir = "asc" | "desc";

export const PERIMETER_ORDER: Record<PerimeterStatus, number> = {
  inside: 0,
  outside: 1,
  unknown: 2,
};

export const FILTER_LABELS: Record<PerimeterFilter, string> = {
  all: "Todos",
  inside: "Na sede",
  outside: "Fora",
  unknown: "Sem dado",
};

export const ADJ_FILTER_LABELS: Record<AdjustmentFilter, string> = {
  all: "Todos",
  pending: "Pendentes",
  approved: "Aprovados",
  rejected: "Rejeitados",
  none: "Sem ajuste",
};

// ---------------------------------------------------------------------------
// Tipos derivados
// ---------------------------------------------------------------------------

export interface DayRow {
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

export type AdjustmentSummary = { pending: number; approved: number; rejected: number };

export interface DateWindow {
  days: number;
  currStartKey: string;
  currEndKey: string;
  prevStartKey: string;
  prevEndKey: string;
}

export interface Totals {
  totalMinutes: number;
  daysWithWork: number;
  daysOutside: number;
  daysInside: number;
  daysUnknown: number;
  avgMinutes: number;
  pendingAdjustments: number;
}

export interface PreviousTotals {
  totalMinutes: number;
  daysWithWork: number;
  daysOutside: number;
  avgMinutes: number;
  pendingAdjustments: number;
}

export interface ChartDatum {
  dateKey: string;
  label: string;
  hours: number;
  perimeter: PerimeterStatus;
}

// ---------------------------------------------------------------------------
// Formatação
// ---------------------------------------------------------------------------

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function formatBR(key: string): string {
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y.slice(2)}`;
}

export function fmtTime(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function fmtDuration(minutes: number): string {
  if (minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}h`;
}

// ---------------------------------------------------------------------------
// Perímetro
// ---------------------------------------------------------------------------

export function readPerimeter(e: TimeEntry): { status?: PerimeterStatus; distance?: number } {
  const info = e.device_info as Record<string, unknown> | null | undefined;
  if (!info || typeof info !== "object") return {};
  const status = info.perimeter_status;
  const distance = info.distance_from_office_meters;
  return {
    status:
      status === "inside" || status === "outside" || status === "unknown" ? status : undefined,
    distance: typeof distance === "number" ? distance : undefined,
  };
}

// ---------------------------------------------------------------------------
// Agregação
// ---------------------------------------------------------------------------

/**
 * Agrupa entries por dia local e reduz a colunas: entrada / pausa / retorno / saída.
 * Total de horas = (out - in) - (break_end - break_start), clamp em zero.
 * Retorna DIAS em ordem decrescente (mais recente primeiro).
 */
export function aggregateByDay(entries: TimeEntry[]): DayRow[] {
  const byDay = new Map<string, DayRow>();
  for (const e of entries) {
    const d = new Date(e.entry_at);
    const key = toDateKey(d);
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

export function groupEntriesByDay(entries: TimeEntry[]): Map<string, TimeEntry[]> {
  const map = new Map<string, TimeEntry[]>();
  for (const e of entries) {
    const key = toDateKey(new Date(e.entry_at));
    const arr = map.get(key) ?? [];
    arr.push(e);
    map.set(key, arr);
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => new Date(a.entry_at).getTime() - new Date(b.entry_at).getTime());
  }
  return map;
}

export function groupAdjustmentsByDay(
  adjustments: TimeAdjustment[],
): Map<string, TimeAdjustment[]> {
  const map = new Map<string, TimeAdjustment[]>();
  for (const a of adjustments) {
    const key = toDateKey(new Date(a.requested_at));
    const arr = map.get(key) ?? [];
    arr.push(a);
    map.set(key, arr);
  }
  for (const arr of map.values()) {
    arr.sort((a, b) => new Date(b.requested_at).getTime() - new Date(a.requested_at).getTime());
  }
  return map;
}

export function summarizeAdjustmentsByDay(
  adjustments: TimeAdjustment[],
): Map<string, AdjustmentSummary> {
  const map = new Map<string, AdjustmentSummary>();
  for (const a of adjustments) {
    const key = toDateKey(new Date(a.requested_at));
    const entry = map.get(key) ?? { pending: 0, approved: 0, rejected: 0 };
    if (a.status === "pending") entry.pending += 1;
    else if (a.status === "approved") entry.approved += 1;
    else if (a.status === "rejected") entry.rejected += 1;
    map.set(key, entry);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Contagens para filtros
// ---------------------------------------------------------------------------

export function countByPerimeter(rows: DayRow[]): Record<PerimeterFilter, number> {
  const c: Record<PerimeterFilter, number> = { all: rows.length, inside: 0, outside: 0, unknown: 0 };
  for (const r of rows) {
    const s: PerimeterStatus = r.perimeter ?? "unknown";
    c[s] += 1;
  }
  return c;
}

export function countByAdjustment(
  rows: DayRow[],
  adjustmentsByDay: Map<string, AdjustmentSummary>,
): Record<AdjustmentFilter, number> {
  const c: Record<AdjustmentFilter, number> = {
    all: rows.length,
    pending: 0,
    approved: 0,
    rejected: 0,
    none: 0,
  };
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
}

// ---------------------------------------------------------------------------
// Janela temporal e filtro/ordenação
// ---------------------------------------------------------------------------

export function computeDateWindow(dateRange: DateRange): DateWindow | null {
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
    currStartKey: toDateKey(currStart),
    currEndKey: toDateKey(today),
    prevStartKey: toDateKey(prevStart),
    prevEndKey: toDateKey(prevEnd),
  };
}

export interface FilterParams {
  rows: DayRow[];
  filter: PerimeterFilter;
  adjFilter: AdjustmentFilter;
  adjustmentsByDay: Map<string, AdjustmentSummary>;
  sortKey: SortKey;
  sortDir: SortDir;
  dateCutoffKey: string | null;
  dateEndKey: string | null;
}

export function filterAndSortRows(p: FilterParams): DayRow[] {
  const filtered = p.rows.filter((r) => {
    if (p.dateCutoffKey && r.dateKey < p.dateCutoffKey) return false;
    if (p.dateEndKey && r.dateKey > p.dateEndKey) return false;
    if (p.filter !== "all" && (r.perimeter ?? "unknown") !== p.filter) return false;
    if (p.adjFilter !== "all") {
      const adj = p.adjustmentsByDay.get(r.dateKey);
      if (p.adjFilter === "none") {
        if (adj) return false;
      } else {
        if (!adj || adj[p.adjFilter] <= 0) return false;
      }
    }
    return true;
  });
  const dir = p.sortDir === "asc" ? 1 : -1;
  return [...filtered].sort((a, b) => {
    if (p.sortKey === "total") return (a.totalMinutes - b.totalMinutes) * dir;
    if (p.sortKey === "perimeter") {
      return (
        (PERIMETER_ORDER[a.perimeter ?? "unknown"] - PERIMETER_ORDER[b.perimeter ?? "unknown"]) *
        dir
      );
    }
    return (a.dateKey < b.dateKey ? -1 : a.dateKey > b.dateKey ? 1 : 0) * dir;
  });
}

// ---------------------------------------------------------------------------
// Totais e comparativo
// ---------------------------------------------------------------------------

export function computeTotals(
  rows: DayRow[],
  adjustmentsByDay: Map<string, AdjustmentSummary>,
): Totals {
  let totalMinutes = 0;
  let daysWithWork = 0;
  let daysOutside = 0;
  let daysInside = 0;
  let daysUnknown = 0;
  let pendingAdjustments = 0;
  for (const r of rows) {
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
}

export function computePreviousTotals(
  rows: DayRow[],
  dateWindow: DateWindow | null,
  filter: PerimeterFilter,
  adjFilter: AdjustmentFilter,
  adjustmentsByDay: Map<string, AdjustmentSummary>,
): PreviousTotals | null {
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
}

// ---------------------------------------------------------------------------
// Gráfico
// ---------------------------------------------------------------------------

export function buildChartData(rows: DayRow[]): ChartDatum[] {
  return [...rows]
    .sort((a, b) => (a.dateKey < b.dateKey ? -1 : 1))
    .map((r) => ({
      dateKey: r.dateKey,
      label: r.dateLabel.slice(0, 5),
      hours: Math.round((r.totalMinutes / 60) * 100) / 100,
      perimeter: r.perimeter ?? "unknown",
    }));
}

// ---------------------------------------------------------------------------
// Exportação (CSV / PDF)
// ---------------------------------------------------------------------------

export interface ExportRow {
  data: string;
  entrada: string;
  intervalo: string;
  retorno: string;
  saida: string;
  total: string;
  perimetro: string;
  distancia: string;
  pendentes: number;
  aprovados: number;
  rejeitados: number;
}

export function buildExportRows(
  rows: DayRow[],
  adjustmentsByDay: Map<string, AdjustmentSummary>,
): ExportRow[] {
  return rows.map((r) => {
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
}

export function exportFileBase(dateRange: DateRange): string {
  const today = toLocalDateString(new Date());
  const rangeSuffix = dateRange === "all" ? "todos" : `${dateRange}d`;
  return `ponto-historico-${rangeSuffix}-${today}`;
}
