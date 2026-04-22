import { Undo2 } from "lucide-react";
import type { PinnedUndoEntry } from "@/hooks/usePinnedUndoStack";

interface UndoBannerProps {
  entry: PinnedUndoEntry;
  onUndo: () => void;
}

function secondsAgo(timestamp: number): number {
  return Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
}

/**
 * Banner inline no Cmd+K mostrando a última ação desfazível.
 * Atualiza o contador "há Ns" via re-render disparado pelo hook.
 */
export function UndoBanner({ entry, onUndo }: UndoBannerProps) {
  const ago = secondsAgo(entry.timestamp);
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-1.5 text-xs"
    >
      <span className="truncate text-muted-foreground">
        Última: <span className="font-medium text-foreground">{entry.label}</span>{" "}
        <span aria-hidden="true">·</span> há {ago}s
      </span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`Desfazer ${entry.label}`}
      >
        <Undo2 className="h-3 w-3" aria-hidden="true" />
        Desfazer
      </button>
    </div>
  );
}
