import { useEffect, useState } from "react";
import { Cloud, CloudOff, Check, AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type SyncStatus = "synced" | "syncing" | "local_only" | "error";
export type SyncSource =
  | "local"
  | "storage-event"
  | "visibility"
  | "poll"
  | "server"
  | "realtime"
  | null
  | undefined;

interface SyncStatusBadgeProps {
  status: SyncStatus;
  lastSyncedAt?: number | null;
  lastSyncSource?: SyncSource;
  onRetry?: () => void;
}

const SOURCE_LABELS: Record<Exclude<SyncSource, null | undefined>, string> = {
  local: "alteração local",
  "storage-event": "outra aba",
  visibility: "retorno ao foco",
  poll: "verificação periódica",
  server: "servidor",
  realtime: "tempo real",
};

const RECENT_THRESHOLD_MS = 5000;

function timeAgo(ts: number) {
  const diff = Math.max(0, Date.now() - ts);
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  return `${h}h`;
}

export function SyncStatusBadge({ status, lastSyncedAt, lastSyncSource, onRetry }: SyncStatusBadgeProps) {
  // Tick every 30s so the "há Xs" tooltip and the "Atualizado agora" label stay fresh
  // without requiring the parent to re-render. Cleanup on unmount.
  const [, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const isRecent = lastSyncedAt !== null && lastSyncedAt !== undefined
    && Date.now() - lastSyncedAt < RECENT_THRESHOLD_MS;

  const sourceSuffix = lastSyncSource && SOURCE_LABELS[lastSyncSource]
    ? ` · via ${SOURCE_LABELS[lastSyncSource]}`
    : "";

  const config = {
    synced: {
      Icon: Check,
      label: isRecent ? "Atualizado agora" : "Sincronizado",
      classes: "bg-success/10 text-success border-success/20",
      tooltip: lastSyncedAt
        ? `Sincronizado · última sync: há ${timeAgo(lastSyncedAt)}${sourceSuffix}`
        : `Sincronizado${sourceSuffix}`,
      pulse: false,
    },
    syncing: {
      Icon: Cloud,
      label: "Sincronizando…",
      classes: "bg-info/10 text-info border-info/20",
      tooltip: "Sincronizando…",
      pulse: true,
    },
    local_only: {
      Icon: CloudOff,
      label: "Local apenas",
      classes: "bg-warning/10 text-warning border-warning/20",
      tooltip: "Sincronização backend não disponível · favoritos salvos só neste dispositivo",
      pulse: false,
    },
    error: {
      Icon: AlertTriangle,
      label: "Erro",
      classes: "bg-destructive/10 text-destructive border-destructive/20",
      tooltip: "Erro ao sincronizar · clique para tentar novamente",
      pulse: false,
    },
  }[status];

  const { Icon, label, classes, tooltip, pulse } = config;
  const interactive = status === "error" && !!onRetry;

  const Wrapper = interactive ? "button" : "span";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Wrapper
          {...(interactive ? { type: "button" as const, onClick: onRetry } : {})}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
            classes,
            interactive && "cursor-pointer hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          aria-label={tooltip}
        >
          <Icon className={cn("h-3.5 w-3.5", pulse && "animate-pulse")} aria-hidden="true" />
          <span>{label}</span>
        </Wrapper>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
