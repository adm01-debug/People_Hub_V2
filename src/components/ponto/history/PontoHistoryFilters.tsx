import { Button } from "@/components/ui/button";
import { Calendar, Download, Filter } from "lucide-react";
import {
  ADJ_FILTER_LABELS,
  DATE_RANGE_LABELS,
  FILTER_LABELS,
  PAGE_SIZE_OPTIONS,
  formatBR,
  type AdjustmentFilter,
  type DateRange,
  type DateWindow,
  type PageSize,
  type PerimeterFilter,
} from "@/lib/ponto/history";

interface Props {
  filter: PerimeterFilter;
  adjFilter: AdjustmentFilter;
  dateRange: DateRange;
  pageSize: PageSize;
  dateWindow: DateWindow | null;
  counts: Record<PerimeterFilter, number>;
  adjCounts: Record<AdjustmentFilter, number>;
  hasFilteredRows: boolean;
  onFilterChange: (next: PerimeterFilter) => void;
  onAdjFilterChange: (next: AdjustmentFilter) => void;
  onDateRangeChange: (next: DateRange) => void;
  onPageSizeChange: (next: PageSize) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function PontoHistoryFilters({
  filter,
  adjFilter,
  dateRange,
  pageSize,
  dateWindow,
  counts,
  adjCounts,
  hasFilteredRows,
  onFilterChange,
  onAdjFilterChange,
  onDateRangeChange,
  onPageSizeChange,
  onExportCsv,
  onExportPdf,
}: Props) {
  return (
    <>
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
            onClick={() => onFilterChange(key)}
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
            onClick={onExportCsv}
            disabled={!hasFilteredRows}
            className="h-7 px-3 text-xs"
            aria-label="Exportar histórico filtrado como CSV"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> CSV
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onExportPdf}
            disabled={!hasFilteredRows}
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
            onClick={() => onAdjFilterChange(key)}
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
            onClick={() => onDateRangeChange(key)}
            aria-pressed={dateRange === key}
            className="h-7 px-3 text-xs"
          >
            {DATE_RANGE_LABELS[key]}
          </Button>
        ))}
        {dateWindow && (
          <span
            className="text-overline text-muted-foreground tabular-nums"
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
            onClick={() => onPageSizeChange(n)}
            aria-pressed={pageSize === n}
            className="h-7 px-3 text-xs tabular-nums"
          >
            {n}
          </Button>
        ))}
      </div>
    </>
  );
}
