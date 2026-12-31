import { useEffect, useState } from "react";
import { useRealtimeStatus, type AggregatedStatus } from "@/hooks/useRealtimeStatus";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  getAllRealtimeChannelStatuses,
  realtimeStatusEmitter,
  type RealtimeChannelStatus,
  type RealtimeStatus,
} from "@/lib/realtime";

const config: Record<
  Exclude<AggregatedStatus, "idle">,
  { color: string; label: string; pulse: boolean }
> = {
  connected: { color: "bg-success", label: "Conectado", pulse: false },
  reconnecting: { color: "bg-warning", label: "Reconectando…", pulse: true },
  disconnected: { color: "bg-destructive", label: "Desconectado", pulse: false },
};

const STATUS_LABEL: Record<RealtimeStatus | "PENDING", string> = {
  SUBSCRIBED: "conectado",
  CHANNEL_ERROR: "erro de canal",
  TIMED_OUT: "timeout",
  CLOSED: "fechado",
  PENDING: "aguardando",
};

function formatChannel(c: RealtimeChannelStatus): string {
  const reason = STATUS_LABEL[c.lastStatus] ?? c.lastStatus;
  const attempts =
    c.attempts > 0 ? ` · tentativa ${c.attempts}/${c.maxAttempts}` : "";
  const err = c.lastError ? ` · ${c.lastError}` : "";
  return `${c.name}: ${reason}${attempts}${err}`;
}

import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

function IndicatorSurface({
  asLink,
  linkClassName,
  children,
  ...rest
}: {
  asLink: boolean;
  linkClassName: string;
  children: React.ReactNode;
} & React.AriaAttributes & { role?: string }) {
  if (asLink) {
    return (
      <Link to="/status" className={linkClassName} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 shrink-0" {...rest}>
      {children}
    </span>
  );
}

export function RealtimeStatusDot() {
  const status = useRealtimeStatus();
  const { hasRole } = useAuth();
  const canSeeDetails = hasRole("admin");
  const [channels, setChannels] = useState<RealtimeChannelStatus[]>(() =>
    getAllRealtimeChannelStatuses(),
  );

  useEffect(() => {
    const refresh = () => setChannels(getAllRealtimeChannelStatuses());
    const unsub = realtimeStatusEmitter.on(refresh);
    const interval = setInterval(refresh, 2000);
    return () => {
      unsub();
      clearInterval(interval);
    };
  }, []);

  if (status === "idle") return null;

  const { color, label, pulse } = config[status];

  // Ordena: erro/timeout primeiro, depois reconectando, depois normal
  const sorted = [...channels].sort((a, b) => {
    const score = (s: RealtimeChannelStatus) =>
      s.lastStatus === "CHANNEL_ERROR" || s.lastStatus === "TIMED_OUT"
        ? 0
        : s.attempts > 0
          ? 1
          : s.lastStatus === "CLOSED"
            ? 2
            : 3;
    return score(a) - score(b);
  });

  // Maior contagem de tentativas entre os canais (para badge no header)
  const maxAttempts = channels.reduce(
    (acc, c) => (c.attempts > acc ? c.attempts : acc),
    0,
  );
  const maxAttemptsCap = channels.reduce(
    (acc, c) => (c.maxAttempts > acc ? c.maxAttempts : acc),
    10,
  );
  const showAttempts = status === "reconnecting" && maxAttempts > 0;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <IndicatorSurface
          asLink={canSeeDetails}
          linkClassName="inline-flex items-center gap-1.5 shrink-0 hover:opacity-80 transition-opacity"
          aria-label={
            showAttempts
              ? `Conexão realtime: ${label} (tentativa ${maxAttempts}/${maxAttemptsCap}).${canSeeDetails ? " Clique para ver detalhes." : ""}`
              : `Conexão realtime: ${label}.${canSeeDetails ? " Clique para ver detalhes." : ""}`
          }
          role="status"
        >
          <span
            aria-hidden="true"
            className={cn(
              "inline-block h-2 w-2 rounded-full",
              color,
              pulse && "animate-pulse",
            )}
          />
          {showAttempts && (
            <span
              aria-hidden="true"
              className="text-overline font-mono font-medium tabular-nums text-warning leading-none"
            >
              {maxAttempts}/{maxAttemptsCap}
            </span>
          )}
        </IndicatorSurface>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-sm">
        <p className="font-medium">{label}</p>
        {sorted.length > 0 ? (
          <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
            {sorted.slice(0, 6).map((c) => (
              <li key={c.name} className="truncate">
                {formatChannel(c)}
              </li>
            ))}
            {sorted.length > 6 && (
              <li className="text-xs italic">
                +{sorted.length - 6} canal(is) adicional(is)…
              </li>
            )}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Nenhum canal ativo</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
