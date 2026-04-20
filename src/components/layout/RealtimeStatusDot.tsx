import { useRealtimeStatus, type AggregatedStatus } from "@/hooks/useRealtimeStatus";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const config: Record<Exclude<AggregatedStatus, "idle">, { color: string; label: string; pulse: boolean }> = {
  connected: { color: "bg-emerald-500", label: "Conectado", pulse: false },
  reconnecting: { color: "bg-amber-500", label: "Reconectando…", pulse: true },
  disconnected: { color: "bg-red-500", label: "Desconectado", pulse: false },
};

export function RealtimeStatusDot() {
  const status = useRealtimeStatus();
  if (status === "idle") return null;

  const { color, label, pulse } = config[status];

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="status"
          aria-label={`Conexão realtime: ${label}`}
          className={cn("inline-block h-2 w-2 rounded-full shrink-0", color, pulse && "animate-pulse")}
        />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
