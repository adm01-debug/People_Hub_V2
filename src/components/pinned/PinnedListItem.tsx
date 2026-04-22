import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, ExternalLink, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { recentIconFor } from "@/components/layout/global-search/icons";
import { highlightMatch } from "./highlightMatch";
import { PinnedReorderControls } from "./PinnedReorderControls";

const KIND_LABEL: Record<RecentKind, string> = {
  profile: "Pessoa",
  objective: "Objetivo",
  feedback: "Feedback",
  training: "Treino",
  command: "Comando",
};

const KIND_TONE: Record<RecentKind, string> = {
  profile: "bg-info/10 text-info border-info/20",
  objective: "bg-primary/10 text-primary border-primary/20",
  feedback: "bg-warning/10 text-warning border-warning/20",
  training: "bg-success/10 text-success border-success/20",
  command: "bg-muted text-muted-foreground border-border",
};

interface PinnedListItemProps {
  item: RecentItem;
  onRemove: (id: string, kind: RecentKind, label: string) => void;
  highlightQuery?: string;
  /** When true, renders inline reorder buttons and dims the drag handle. */
  fallbackActive?: boolean;
  /** Position of this item in the visible list (0-indexed). */
  index?: number;
  /** Total visible items in the same list. */
  total?: number;
  /** All items in the list — used by reorder controls to resolve neighbors. */
  items?: RecentItem[];
  /** Reorder callback wired to the same pipeline as DnD. */
  onReorder?: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  /** Notified when the user activates the drag handle (used by sensor-timeout watchdog). */
  onHandleActivate?: (handleId: string) => void;
  onHandleRelease?: (handleId: string) => void;
}

export function PinnedListItem({
  item,
  onRemove,
  highlightQuery,
  fallbackActive = false,
  index,
  total,
  items,
  onReorder,
  onHandleActivate,
  onHandleRelease,
}: PinnedListItemProps) {
  const navigate = useNavigate();
  const sortableId = `${item.kind}:${item.id}`;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId,
  });
  const Icon = recentIconFor(item.kind);
  const [confirming, setConfirming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleRemoveClick = () => {
    if (confirming) {
      if (timer.current) clearTimeout(timer.current);
      setConfirming(false);
      onRemove(item.id, item.kind, item.label);
      return;
    }
    setConfirming(true);
    timer.current = setTimeout(() => setConfirming(false), 3000);
  };

  const showInlineControls = fallbackActive && onReorder && items && typeof index === "number" && typeof total === "number";
  const hasSrControls = !fallbackActive && onReorder && items && typeof index === "number" && typeof total === "number";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex items-center gap-3 rounded-lg border bg-card p-3 shadow-sm transition-shadow hover:shadow-md",
        isDragging && "ring-2 ring-primary",
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onPointerDown={() => onHandleActivate?.(sortableId)}
        onPointerUp={() => onHandleRelease?.(sortableId)}
        onPointerCancel={() => onHandleRelease?.(sortableId)}
        aria-disabled={fallbackActive || undefined}
        disabled={fallbackActive}
        className={cn(
          "inline-flex h-8 w-6 cursor-grab items-center justify-center rounded text-muted-foreground/60 hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
          fallbackActive && "opacity-40 cursor-not-allowed hover:bg-transparent",
        )}
        aria-label={fallbackActive ? `Arrastar desativado, use os botões de seta para reordenar ${item.label}` : `Reordenar ${item.label}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div
        className={cn(
          "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md border",
          KIND_TONE[item.kind],
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-foreground">
            {highlightMatch(item.label, highlightQuery)}
          </p>
          <Badge variant="outline" className={cn("h-5 px-1.5 text-[10px]", KIND_TONE[item.kind])}>
            {KIND_LABEL[item.kind]}
          </Badge>
        </div>
        {item.sublabel && (
          <p className="truncate text-xs text-muted-foreground">
            {highlightMatch(item.sublabel, highlightQuery)}
          </p>
        )}
      </div>

      <div className="flex flex-shrink-0 items-center gap-1">
        {showInlineControls && (
          <PinnedReorderControls
            item={item}
            index={index!}
            total={total!}
            items={items!}
            onReorder={onReorder!}
          />
        )}
        {hasSrControls && (
          <PinnedReorderControls
            item={item}
            index={index!}
            total={total!}
            items={items!}
            onReorder={onReorder!}
            srOnly
          />
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => navigate(item.path)}
          aria-label={`Abrir ${item.label}`}
          className="gap-1.5"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Abrir</span>
        </Button>
        <Button
          type="button"
          variant={confirming ? "destructive" : "ghost"}
          size="sm"
          onClick={handleRemoveClick}
          aria-label={confirming ? `Confirmar remoção de ${item.label}` : `Remover ${item.label}`}
          className="gap-1.5"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{confirming ? "Confirmar?" : "Remover"}</span>
        </Button>
      </div>
    </div>
  );
}
