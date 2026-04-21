import { useMemo } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CommandGroup } from "@/components/ui/command";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { SortablePinnedRow } from "./SortablePinnedRow";
import type { PinnableItem } from "./types";
import { useAnnounce } from "@/hooks/useAnnounce";
import {
  buildPinnedDndAnnouncements,
  pinnedScreenReaderInstructions,
} from "@/components/pinned/dndA11y";

interface PinnedSectionProps {
  items: RecentItem[];
  onSelect: (item: PinnableItem) => void;
  onTogglePin: (item: PinnableItem) => void;
  onReorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
}

export function PinnedSection({ items, onSelect, onTogglePin, onReorder }: PinnedSectionProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const announce = useAnnounce();

  const pinnedIds = useMemo(() => items.map((it) => `${it.kind}:${it.id}`), [items]);
  const announcements = useMemo(
    () => buildPinnedDndAnnouncements(items, announce),
    [items, announce],
  );

  if (items.length === 0) return null;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const [fromKind, ...fromRest] = String(active.id).split(":");
    const [toKind, ...toRest] = String(over.id).split(":");
    onReorder(fromRest.join(":"), fromKind as RecentKind, toRest.join(":"), toKind as RecentKind);
  };

  return (
    <CommandGroup heading="Fixados">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        accessibility={{
          announcements,
          screenReaderInstructions: pinnedScreenReaderInstructions,
        }}
      >
        <SortableContext items={pinnedIds} strategy={verticalListSortingStrategy}>
          {items.map((it) => (
            <SortablePinnedRow
              key={`pinned-${it.kind}-${it.id}`}
              it={it}
              onSelect={onSelect}
              onTogglePin={onTogglePin}
            />
          ))}
        </SortableContext>
      </DndContext>
    </CommandGroup>
  );
}
