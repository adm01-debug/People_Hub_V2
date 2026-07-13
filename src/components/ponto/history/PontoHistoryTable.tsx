import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { TimeEntry } from "@/hooks/ponto/usePonto";
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";
import { PontoHistoryRow } from "./PontoHistoryRow";
import type {
  AdjustmentFilter,
  AdjustmentSummary,
  DayRow,
  SortDir,
  SortKey,
} from "@/lib/ponto/history";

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

interface Props {
  rows: DayRow[];
  expanded: Set<string>;
  sortKey: SortKey;
  sortDir: SortDir;
  entriesByDay: Map<string, TimeEntry[]>;
  adjustmentsByDay: Map<string, AdjustmentSummary>;
  adjustmentsListByDay: Map<string, TimeAdjustment[]>;
  onToggleExpand: (dateKey: string) => void;
  onToggleSort: (k: SortKey) => void;
  onAdjFilterChange: (next: AdjustmentFilter) => void;
}

export function PontoHistoryTableView({
  rows,
  expanded,
  sortKey,
  sortDir,
  entriesByDay,
  adjustmentsByDay,
  adjustmentsListByDay,
  onToggleExpand,
  onToggleSort,
  onAdjFilterChange,
}: Props) {
  return (
    <div className="rounded-xl border overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 border-b">
          <tr>
            <SortHeader label="Data" k="date" sortKey={sortKey} sortDir={sortDir} onToggle={onToggleSort} />
            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Entrada</th>
            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Intervalo</th>
            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Retorno</th>
            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Saída</th>
            <SortHeader label="Total" k="total" sortKey={sortKey} sortDir={sortDir} onToggle={onToggleSort} />
            <SortHeader
              label="Perímetro"
              k="perimeter"
              sortKey={sortKey}
              sortDir={sortDir}
              onToggle={onToggleSort}
            />
            <th className="px-4 py-3 text-left font-bold uppercase tracking-wider text-xs">Ajustes</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <PontoHistoryRow
              key={row.dateKey}
              row={row}
              isOpen={expanded.has(row.dateKey)}
              dayEntries={entriesByDay.get(row.dateKey) ?? []}
              dayAdjustments={adjustmentsListByDay.get(row.dateKey) ?? []}
              adjustmentSummary={adjustmentsByDay.get(row.dateKey)}
              onToggle={onToggleExpand}
              onAdjFilterChange={onAdjFilterChange}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
