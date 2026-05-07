import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Star } from "lucide-react";
import { CommandItem } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { recentIconFor } from "./icons";
import { commandValues } from "./buildPinnableMap";
import { PinToggleButton } from "./PinToggleButton";
import { PinnedReorderControls } from "@/components/pinned/PinnedReorderControls";
import type { PinnableItem } from "./types";

interface SortablePinnedRowProps {
  it: RecentItem;
  onSelect: (item: PinnableItem) => void;
  onTogglePin: (item: PinnableItem) => void;
  /** When true, drag handle is dimmed/disabled and reorder buttons surface inline. */
  fallbackActive?: boolean;
  index?: number;
  total?: number;
  items?: RecentItem[];
  onReorder?: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  onHandleActivate?: (handleId: string) => void;
  onHandleRelease?: (handleId: string) => void;
}

export function SortablePinnedRow({
  it,
  onSelect,
  onTogglePin,
  fallbackActive = false,
  index,
  total,
  items,
  onReorder,
  onHandleActivate,
  onHandleRelease,
}: SortablePinnedRowProps) {
  const sortableId = `${it.kind}:${it.id}`;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId,
  });
  const Icon = recentIconFor(it.kind);
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  const item: PinnableItem = {
    id: it.id,
    kind: it.kind,
    label: it.label,
    sublabel: it.sublabel,
    path: it.path,
  };
  const showInlineControls = fallbackActive && onReorder && items && typeof index === "number" && typeof total === "number";
  const hasSrControls = !fallbackActive && onReorder && items && typeof index === "number" && typeof total === "number";

  return (
    <div ref={setNodeRef} style={style}>
      <CommandItem
        value={commandValues.pinned(it.label, it.sublabel)}
        onSelect={() => onSelect(item)}
        aria-describedby="pinned-row-instructions"
      >
        <button
          type="button"
          {...attributes}
          {...listeners}
          onPointerDown={() => onHandleActivate?.(sortableId)}
          onPointerUp={() => onHandleRelease?.(sortableId)}
          onPointerCancel={() => onHandleRelease?.(sortableId)}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          aria-disabled={fallbackActive || undefined}
          disabled={fallbackActive}
          className={cn(
            "inline-flex h-6 w-4 cursor-grab items-center justify-center text-muted-foreground/50 hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring active:cursor-grabbing",
            fallbackActive && "opacity-40 cursor-not-allowed hover:text-muted-foreground/50",
          )}
          aria-label={fallbackActive ? `Arrastar desativado, use os botões de seta para reordenar ${it.label}` : `Reordenar ${it.label}`}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <Icon className="text-muted-foreground" />
        <div className="flex flex-col min-w-0">
          <span className="truncate text-sm">{it.label}</span>
          {it.sublabel && (
            <span className="truncate text-xs text-muted-foreground">{it.sublabel}</span>
          )}
        </div>
        <Star className="ml-auto h-3 w-3 text-primary" />
        {showInlineControls && (
          <PinnedReorderControls
            item={it}
            index={index!}
            total={total!}
            items={items!}
            onReorder={onReorder!}
          />
        )}
        {hasSrControls && (
          <PinnedReorderControls
            item={it}
            index={index!}
            total={total!}
            items={items!}
            onReorder={onReorder!}
            srOnly
          />
        )}
        <PinToggleButton item={item} pinned onToggle={onTogglePin} />
      </CommandItem>
    </div>
  );
}
