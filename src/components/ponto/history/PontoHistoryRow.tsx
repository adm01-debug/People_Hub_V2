import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ClipboardEdit, Coffee, LogIn, LogOut, Play } from "lucide-react";
import type { TimeEntry } from "@/hooks/ponto/usePonto";
import type { TimeAdjustment } from "@/hooks/ponto/useTimeAdjustments";
import {
  fmtDuration,
  fmtTime,
  readPerimeter,
  type AdjustmentFilter,
  type AdjustmentSummary,
  type DayRow,
} from "@/lib/ponto/history";

const EVENT_META: Record<
  TimeEntry["type"],
  { label: string; Icon: typeof LogIn; cls: string }
> = {
  check_in: { label: "Entrada", Icon: LogIn, cls: "text-emerald-600 dark:text-emerald-400" },
  break_start: { label: "Início do intervalo", Icon: Coffee, cls: "text-amber-600 dark:text-amber-400" },
  break_end: { label: "Fim do intervalo", Icon: Play, cls: "text-sky-600 dark:text-sky-400" },
  check_out: { label: "Saída", Icon: LogOut, cls: "text-destructive" },
};

interface Props {
  row: DayRow;
  isOpen: boolean;
  dayEntries: TimeEntry[];
  dayAdjustments: TimeAdjustment[];
  adjustmentSummary: AdjustmentSummary | undefined;
  onToggle: (dateKey: string) => void;
  onAdjFilterChange: (next: AdjustmentFilter) => void;
}

export function PontoHistoryRow({
  row,
  isOpen,
  dayEntries,
  dayAdjustments,
  adjustmentSummary,
  onToggle,
  onAdjFilterChange,
}: Props) {
  return (
    <Fragment>
      <tr className="hover:bg-muted/30 transition-colors">
        <td className="px-4 py-4 font-medium">
          <button
            type="button"
            onClick={() => onToggle(row.dateKey)}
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
            <Badge
              variant="secondary"
              className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
            >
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
          <AdjustmentChips summary={adjustmentSummary} onAdjFilterChange={onAdjFilterChange} />
        </td>
      </tr>
      {isOpen && (
        <tr id={`day-details-${row.dateKey}`} className="bg-muted/20">
          <td colSpan={8} className="px-4 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <DayTimeline entries={dayEntries} />
              <DayAdjustments adjustments={dayAdjustments} />
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}

function AdjustmentChips({
  summary,
  onAdjFilterChange,
}: {
  summary: AdjustmentSummary | undefined;
  onAdjFilterChange: (next: AdjustmentFilter) => void;
}) {
  if (!summary) return <span className="text-xs text-muted-foreground">—</span>;
  const chip = (
    status: "pending" | "approved" | "rejected",
    label: string,
    cls: string,
    count: number,
  ) => (
    <button
      key={status}
      type="button"
      onClick={() => onAdjFilterChange(status)}
      aria-label={`Filtrar por ${label.toLowerCase()}`}
      className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
    >
      <Badge variant="secondary" className={`${cls} cursor-pointer hover:opacity-80 transition`}>
        {count} {label}
        {count > 1 ? "s" : ""}
      </Badge>
    </button>
  );
  return (
    <div className="flex flex-wrap gap-1">
      {summary.pending > 0 &&
        chip(
          "pending",
          "pendente",
          "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
          summary.pending,
        )}
      {summary.approved > 0 &&
        chip(
          "approved",
          "aprovado",
          "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
          summary.approved,
        )}
      {summary.rejected > 0 &&
        chip(
          "rejected",
          "rejeitado",
          "bg-destructive/15 text-destructive border-destructive/30",
          summary.rejected,
        )}
    </div>
  );
}

function DayTimeline({ entries }: { entries: TimeEntry[] }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
        Timeline de batidas ({entries.length})
      </div>
      {entries.length === 0 ? (
        <span className="text-xs text-muted-foreground">Sem batidas registradas.</span>
      ) : (
        <ol className="space-y-2">
          {entries.map((e) => {
            const meta = EVENT_META[e.type] ?? { label: e.type, Icon: LogIn, cls: "text-muted-foreground" };
            const peri = readPerimeter(e);
            return (
              <li key={e.id} className="flex items-start gap-2 text-xs">
                <meta.Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${meta.cls}`} aria-hidden />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{meta.label}</span>
                    <span className="font-mono text-muted-foreground">{fmtTime(e.entry_at)}</span>
                    {peri.status === "inside" && (
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] px-1.5 py-0"
                      >
                        Na sede{typeof peri.distance === "number" ? ` · ${Math.round(peri.distance)}m` : ""}
                      </Badge>
                    )}
                    {peri.status === "outside" && (
                      <Badge
                        variant="secondary"
                        className="bg-destructive/15 text-destructive border-destructive/30 text-[10px] px-1.5 py-0"
                      >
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
  );
}

function DayAdjustments({ adjustments }: { adjustments: TimeAdjustment[] }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2 flex items-center gap-1">
        <ClipboardEdit className="w-3 h-3" aria-hidden />
        Ajustes vinculados ({adjustments.length})
      </div>
      {adjustments.length === 0 ? (
        <span className="text-xs text-muted-foreground">Nenhum ajuste solicitado para este dia.</span>
      ) : (
        <ul className="space-y-2">
          {adjustments.map((a) => {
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
                    {new Date(a.requested_at).toLocaleString("pt-BR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                {a.reason && <div className="text-foreground/80 break-words">{a.reason}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
