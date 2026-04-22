import { MoreVertical, ChevronUp, ChevronDown, ChevronsUp, ChevronsDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { useAnnounce } from "@/hooks/useAnnounce";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { announceReorderResult } from "./pinnedReorderAnnounce";
import { cn } from "@/lib/utils";

interface PinnedActionsMenuProps {
  item: RecentItem;
  index: number;
  total: number;
  items: RecentItem[];
  onReorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  onUnpin: (id: string, kind: RecentKind) => void;
  onSearchSimilar?: (label: string) => void;
  className?: string;
  triggerClassName?: string;
}

export function PinnedActionsMenu({
  item,
  index,
  total,
  items,
  onReorder,
  onUnpin,
  onSearchSimilar,
  className,
  triggerClassName,
}: PinnedActionsMenuProps) {
  const announce = useAnnounce();
  const isFirst = index === 0;
  const isLast = index === total - 1;

  const move = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= total || targetIdx === index) return;
    const target = items[targetIdx];
    if (!target) return;
    onReorder(item.id, item.kind, target.id, target.kind);
    announceReorderResult(announce, item.label, targetIdx, total, index);
  };

  const handleSearchSimilar = () => {
    if (onSearchSimilar) {
      onSearchSimilar(item.label);
      return;
    }
    window.dispatchEvent(
      new CustomEvent("hr:open-global-search", {
        detail: { query: item.label, focusTarget: "first-pin" },
      }),
    );
  };

  const itemClass =
    "w-full inline-flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          tabIndex={-1}
          aria-label={`Ações para ${item.label}`}
          className={cn("h-6 w-6", triggerClassName)}
          onClick={(e) => {
            e.stopPropagation();
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <MoreVertical className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={4}
        className={cn("w-56 p-1", className)}
        onClick={(e) => e.stopPropagation()}
      >
        <div role="group" aria-label={`Reordenar ${item.label}`} className="flex flex-col">
          <button
            type="button"
            className={itemClass}
            disabled={isFirst}
            onClick={() => move(index - 1)}
          >
            <ChevronUp className="h-4 w-4" />
            Mover para cima
          </button>
          <button
            type="button"
            className={itemClass}
            disabled={isLast}
            onClick={() => move(index + 1)}
          >
            <ChevronDown className="h-4 w-4" />
            Mover para baixo
          </button>
          <button
            type="button"
            className={itemClass}
            disabled={isFirst}
            onClick={() => move(0)}
          >
            <ChevronsUp className="h-4 w-4" />
            Mover para o topo
          </button>
          <button
            type="button"
            className={itemClass}
            disabled={isLast}
            onClick={() => move(total - 1)}
          >
            <ChevronsDown className="h-4 w-4" />
            Mover para o fim
          </button>
        </div>
        <Separator className="my-1" />
        <div className="flex flex-col">
          <button type="button" className={itemClass} onClick={handleSearchSimilar}>
            <Search className="h-4 w-4" />
            Buscar similares
          </button>
          <button
            type="button"
            className={cn(itemClass, "text-destructive hover:bg-destructive/10")}
            onClick={() => onUnpin(item.id, item.kind)}
          >
            <X className="h-4 w-4" />
            Desafixar
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
