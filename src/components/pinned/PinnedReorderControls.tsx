import { ChevronUp, ChevronDown, ChevronsUp, ChevronsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { useAnnounce } from "@/hooks/useAnnounce";
import { announceReorderResult } from "./pinnedReorderAnnounce";

interface PinnedReorderControlsProps {
  item: RecentItem;
  index: number;
  total: number;
  /** Ordered list of all items in the same context, used to resolve target IDs. */
  items: RecentItem[];
  onReorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  /** When true, controls are visually hidden but remain accessible to screen readers. */
  srOnly?: boolean;
  className?: string;
}

export function PinnedReorderControls({
  item,
  index,
  total,
  items,
  onReorder,
  srOnly = false,
  className,
}: PinnedReorderControlsProps) {
  const announce = useAnnounce();
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const positionSuffix = `(atualmente ${index + 1} de ${total})`;

  const move = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= total || targetIdx === index) return;
    const target = items[targetIdx];
    if (!target) return;
    onReorder(item.id, item.kind, target.id, target.kind);
    announceReorderResult(announce, item.label, targetIdx, total, index);
  };

  const containerClass = srOnly
    ? "sr-only"
    : cn("inline-flex items-center gap-0.5", className);

  // Botões "ao topo / ao fim" só aparecem no modo visível (fallback) para não poluir SR.
  const showExtremes = !srOnly;

  return (
    <div className={containerClass} role="group" aria-label={`Reordenar ${item.label}`}>
      {showExtremes && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          disabled={isFirst}
          onClick={() => move(0)}
          aria-label={`Mover ${item.label} para o topo ${positionSuffix}`}
        >
          <ChevronsUp className="h-3.5 w-3.5" />
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        disabled={isFirst}
        onClick={() => move(index - 1)}
        aria-label={`Mover ${item.label} para cima ${positionSuffix}`}
      >
        <ChevronUp className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        disabled={isLast}
        onClick={() => move(index + 1)}
        aria-label={`Mover ${item.label} para baixo ${positionSuffix}`}
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </Button>
      {showExtremes && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          disabled={isLast}
          onClick={() => move(total - 1)}
          aria-label={`Mover ${item.label} para a base ${positionSuffix}`}
        >
          <ChevronsDown className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}
