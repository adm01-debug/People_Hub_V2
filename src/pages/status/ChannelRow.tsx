import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RealtimeChannelStatus } from "@/lib/realtime";
import { KIND_META } from "./constants";
import { classifyStatus, formatAge, formatTimestamp } from "./helpers";

interface ChannelRowProps {
  channel: RealtimeChannelStatus;
}

export function ChannelRow({ channel: ch }: ChannelRowProps) {
  const kind = classifyStatus(ch);
  const meta = KIND_META[kind];
  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between transition-all hover:shadow-sm",
        meta.tone,
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <meta.Icon
          className={cn("h-5 w-5 shrink-0", kind === "reconnecting" && "animate-spin")}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="font-mono text-sm font-medium truncate">{ch.name}</p>
          <p className="text-xs opacity-80">
            Último status: <span className="font-medium">{ch.lastStatus}</span> ·{" "}
            {formatAge(ch.ageMs)}{" "}
            {ch.lastStatusAt !== null && (
              <span className="opacity-70">({formatTimestamp(ch.lastStatusAt)})</span>
            )}
          </p>
          {ch.lastError && (
            <p className="text-xs mt-1 font-mono opacity-90">⚠ {ch.lastError}</p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Badge variant="outline" className="bg-background/60">
          {meta.label}
        </Badge>
        {ch.attempts > 0 && (
          <Badge variant="outline" className="bg-background/60">
            tentativa {ch.attempts}/{ch.maxAttempts}
          </Badge>
        )}
        {ch.suppressedWarns > 0 && (
          <Badge variant="outline" className="bg-background/60">
            +{ch.suppressedWarns} avisos suprimidos
          </Badge>
        )}
      </div>
    </li>
  );
}
