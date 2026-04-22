import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OneOnOne } from "@/hooks/oneonone.types";

interface Props {
  meeting: OneOnOne;
  currentUserId: string;
  onClick?: () => void;
  compact?: boolean;
}

type ChipState = "confirmed" | "pending" | "overdue" | "completed";

function resolveState(m: OneOnOne): ChipState {
  if (m.status === "completed") return "completed";
  if (m.confirmed_at) return "confirmed";
  if (new Date(m.scheduled_at).getTime() < Date.now()) return "overdue";
  return "pending";
}

const stateStyles: Record<ChipState, string> = {
  confirmed: "border-success/40 bg-success-light text-success-foreground hover:bg-success-light/80",
  pending: "border-warning/40 bg-warning-light text-warning-foreground hover:bg-warning-light/80",
  overdue: "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20",
  completed: "border-muted bg-muted/40 text-muted-foreground hover:bg-muted/60",
};

const stateIcon: Record<ChipState, React.ComponentType<{ className?: string }>> = {
  confirmed: CheckCircle2,
  pending: Clock,
  overdue: AlertCircle,
  completed: CheckCircle2,
};

const stateLabel: Record<ChipState, string> = {
  confirmed: "Confirmada",
  pending: "Aguardando",
  overdue: "Atrasada",
  completed: "Realizada",
};

export function AgendaMeetingChip({ meeting, currentUserId, onClick, compact = false }: Props) {
  const state = resolveState(meeting);
  const Icon = stateIcon[state];
  const other = meeting.manager_id === currentUserId ? meeting.report : meeting.manager;
  const time = format(new Date(meeting.scheduled_at), "HH:mm", { locale: ptBR });

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full text-left rounded-md border px-2 py-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        stateStyles[state],
      )}
      aria-label={`1:1 às ${time} com ${other?.full_name ?? "—"} — ${stateLabel[state]}`}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold">
        <Icon className="h-3 w-3 shrink-0" />
        <span>{time}</span>
      </div>
      {!compact && (
        <p className="text-xs truncate mt-0.5">{other?.full_name ?? "—"}</p>
      )}
    </button>
  );
}

export { resolveState as resolveChipState };
export type { ChipState };
