import { Link } from "react-router-dom";
import { Star, User, Target, MessageSquare, GraduationCap, Zap, X, GripVertical, Plus, Search } from "lucide-react";
import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usePinnedSearches, usePinnedSearchesSyncStatus } from "@/hooks/usePinnedSearches";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { useAnnounce } from "@/hooks/useAnnounce";
import { buildPinnedDndAnnouncements, pinnedScreenReaderInstructions } from "@/components/pinned/dndA11y";
import { SyncStatusBadge } from "@/components/pinned/SyncStatusBadge";
import { cn } from "@/lib/utils";

const ICONS: Record<RecentKind, typeof User> = {
  profile: User,
  objective: Target,
  feedback: MessageSquare,
  training: GraduationCap,
  command: Zap,
};

const TONES: Record<RecentKind, { bg: string; text: string }> = {
  profile: { bg: "bg-primary-light", text: "text-primary" },
  objective: { bg: "bg-info-light", text: "text-info" },
  feedback: { bg: "bg-success-light", text: "text-success" },
  training: { bg: "bg-warning-light", text: "text-warning" },
  command: { bg: "bg-muted", text: "text-foreground" },
};

interface SortableShortcutCardProps {
  item: RecentItem;
  onUnpin: (id: string, kind: RecentKind) => void;
}

function SortableShortcutCard({ item, onUnpin }: SortableShortcutCardProps) {
  const sortableId = `${item.kind}:${item.id}`;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId,
  });
  const Icon = ICONS[item.kind];
  const tone = TONES[item.kind];

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn("group relative", isDragging && "ring-2 ring-primary rounded-lg")}
    >
      <Link
        to={item.path}
        aria-label={`Abrir ${item.label}`}
        className={cn(
          "flex h-full flex-col gap-2 rounded-lg border bg-card p-3",
          "hover:border-primary/40 hover:bg-muted/40 hover:shadow-md hover:-translate-y-0.5",
          "transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        )}
      >
        <div className={cn("inline-flex h-8 w-8 items-center justify-center rounded-md shrink-0", tone.bg)}>
          <Icon className={cn("h-4 w-4", tone.text)} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{item.label}</p>
          {item.sublabel && (
            <p className="truncate text-xs text-muted-foreground">{item.sublabel}</p>
          )}
        </div>
      </Link>
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseDown={(e) => e.stopPropagation()}
        aria-label={`Reordenar ${item.label}`}
        title={`Reordenar ${item.label}`}
        className={cn(
          "absolute left-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/70",
          "cursor-grab active:cursor-grabbing hover:bg-muted hover:text-foreground",
          "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          window.dispatchEvent(
            new CustomEvent("hr:open-global-search", {
              detail: { query: item.label, focusTarget: "first-pin" },
            }),
          );
        }}
        aria-label={`Buscar itens similares a ${item.label}`}
        className="absolute right-8 top-1 h-6 w-6 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
      >
        <Search className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onUnpin(item.id, item.kind);
        }}
        aria-label={`Desafixar ${item.label}`}
        className="absolute right-1 top-1 h-6 w-6 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export function PinnedShortcuts() {
  const { items, unpin, reorder } = usePinnedSearches();
  const sync = usePinnedSearchesSyncStatus();
  const announce = useAnnounce();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (items.length === 0) return null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const [fromKind, ...fromRest] = String(active.id).split(":");
    const [toKind, ...toRest] = String(over.id).split(":");
    reorder(fromRest.join(":"), fromKind as RecentKind, toRest.join(":"), toKind as RecentKind);
  };

  const sortableIds = items.map((it) => `${it.kind}:${it.id}`);

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Star className="h-5 w-5 text-warning" />
            Meus favoritos
            <SyncStatusBadge
              status={sync.status === "local_only" ? "local_only" : sync.status}
              lastSyncedAt={sync.lastSyncedAt}
              lastSyncSource={sync.lastSyncSource}
              onRetry={sync.retry}
            />
          </CardTitle>
          <CardDescription>
            Itens favoritos fixados via Cmd+K — arraste para reordenar
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("hr:open-global-search", {
                detail: { focusTarget: "first-pin" },
              }),
            )
          }
          aria-label="Abrir busca para fixar novo atalho"
          className="gap-1"
        >
          <Plus className="h-4 w-4" />
          Fixar
        </Button>
      </CardHeader>
      <CardContent>
        <DndContext
          sensors={sensors}
          onDragEnd={handleDragEnd}
          accessibility={{
            announcements: buildPinnedDndAnnouncements(items, announce),
            screenReaderInstructions: pinnedScreenReaderInstructions,
          }}
        >
          <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {items.map((item) => (
                <SortableShortcutCard
                  key={`${item.kind}-${item.id}`}
                  item={item}
                  onUnpin={unpin}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </CardContent>
    </Card>
  );
}
