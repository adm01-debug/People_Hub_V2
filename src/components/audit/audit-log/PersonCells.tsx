import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ACTION_META } from "./constants";

export function actionBadge(action: string) {
  const meta = ACTION_META[action] ?? { label: action, variant: "outline" as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export function PersonCell({
  uuid,
  name,
  email,
  fallbackLabel,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
  fallbackLabel?: string;
}) {
  if (!uuid) {
    return <span className="text-xs text-muted-foreground">{fallbackLabel ?? "—"}</span>;
  }
  if (!name && !email) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-xs font-mono text-muted-foreground cursor-help">{uuid.slice(0, 8)}…</span>
        </TooltipTrigger>
        <TooltipContent>
          <span className="font-mono text-xs">{uuid}</span>
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex flex-col leading-tight cursor-help">
          <span className="text-sm font-medium">{name ?? "—"}</span>
          {email && <span className="text-xs text-muted-foreground">{email}</span>}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-mono text-xs">{uuid}</span>
      </TooltipContent>
    </Tooltip>
  );
}

export function PersonBlock({
  uuid,
  name,
  email,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
}) {
  if (!uuid && !name && !email) {
    return <p className="text-sm text-muted-foreground">—</p>;
  }
  return (
    <div className="space-y-0.5">
      <p className="text-sm font-medium">{name ?? "—"}</p>
      {email && <p className="text-xs text-muted-foreground break-all">{email}</p>}
      {uuid && <p className="text-overline font-mono text-muted-foreground break-all">{uuid}</p>}
    </div>
  );
}
