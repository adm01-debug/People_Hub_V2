import { ChevronUp, ChevronDown, ChevronsUp, ChevronsDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { useAnnounce } from "@/hooks/useAnnounce";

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

  const move = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= total || targetIdx === index) return;
    const target = items[targetIdx];
    if (!target) return;
    onReorder(item.id, item.kind, target.id, target.kind);
    announce(`${item.label} movido para posição ${targetIdx + 1} de ${total}`);
  };

  const containerClass = srOnly
    ? "sr-only"
    : cn("inline-flex items-center gap-0.5", className);

  return (
    <div className={containerClass} role="group" aria-label={`Reordenar ${item.label}`}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        disabled={isFirst}
        onClick={() => move(0)}
        aria-label={`Mover ${item.label} para o topo`}
      >
        <ChevronsUp className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        disabled={isFirst}
        onClick={() => move(index - 1)}
        aria-label={`Mover ${item.label} para cima`}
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
        aria-label={`Mover ${item.label} para baixo`}
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7"
        disabled={isLast}
        onClick={() => move(total - 1)}
        aria-label={`Mover ${item.label} para a base`}
      >
        <ChevronsDown className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
