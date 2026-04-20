import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Star } from "lucide-react";
import { CommandItem } from "@/components/ui/command";
import type { RecentItem } from "@/hooks/useRecentSearches";
import { recentIconFor } from "./icons";
import { PinToggleButton } from "./PinToggleButton";
import type { PinnableItem } from "./types";

interface SortablePinnedRowProps {
  it: RecentItem;
  onSelect: (item: PinnableItem) => void;
  onTogglePin: (item: PinnableItem) => void;
}

export function SortablePinnedRow({ it, onSelect, onTogglePin }: SortablePinnedRowProps) {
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
  return (
    <div ref={setNodeRef} style={style}>
      <CommandItem
        value={`fixado ${it.label} ${it.sublabel ?? ""}`}
        onSelect={() => onSelect(item)}
      >
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="inline-flex h-6 w-4 cursor-grab items-center justify-center text-muted-foreground/50 hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-ring active:cursor-grabbing"
          aria-label={`Reordenar ${it.label}`}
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
        <PinToggleButton item={item} pinned onToggle={onTogglePin} />
      </CommandItem>
    </div>
  );
}
