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
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { PinnedListItem } from "@/components/pinned/PinnedListItem";
import { DndErrorBoundary } from "@/components/pinned/DndErrorBoundary";
import { DndFallbackBanner } from "@/components/pinned/DndFallbackBanner";
import {
  buildPinnedDndAnnouncements,
  pinnedScreenReaderInstructions,
} from "@/components/pinned/dndA11y";
import type { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";
import { useMemo } from "react";

interface Props {
  paginated: RecentItem[];
  query: string;
  fallback: ReturnType<typeof useDndFallbackDetection>;
  announce: (message: string, politeness?: "polite" | "assertive") => void;
  reorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  onRemove: (id: string, kind: RecentKind, label: string) => void;
}

/**
 * Lista sortable de favoritos com DnD + fallback acessível.
 *
 * A `DndErrorBoundary` intercepta falhas do @dnd-kit (ex.: sensors bloqueados
 * por extensões de browser) e ativa automaticamente o modo botão via callback.
 */
export function PinnedSortableList({
  paginated,
  query,
  fallback,
  announce,
  reorder,
  onRemove,
}: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const paginatedIds = useMemo(
    () => paginated.map((it) => `${it.kind}:${it.id}`),
    [paginated],
  );
  const announcements = useMemo(
    () => buildPinnedDndAnnouncements(paginated, announce),
    [paginated, announce],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      fallback.recordDragOutcome("no-drop");
      return;
    }
    if (active.id === over.id) {
      fallback.recordDragOutcome("success");
      return;
    }
    const [fromKind, ...fromRest] = String(active.id).split(":");
    const [toKind, ...toRest] = String(over.id).split(":");
    reorder(fromRest.join(":"), fromKind as RecentKind, toRest.join(":"), toKind as RecentKind);
    announce("Favoritos reordenados");
    fallback.recordDragOutcome("success");
  };

  const handleDragCancel = () => {
    fallback.recordDragOutcome("cancelled");
  };

  return (
    <>
      {fallback.fallbackActive && (
        <DndFallbackBanner source={fallback.source} onDisable={fallback.disableFallback} />
      )}
      <DndErrorBoundary
        onError={() => fallback.enableFallback("error")}
        fallback={(reset) => (
          <ul className="space-y-2" aria-label="Lista de buscas fixadas (modo botões)">
            {paginated.map((item, idx) => (
              <li key={`${item.kind}:${item.id}`}>
                <PinnedListItem
                  item={item}
                  onRemove={onRemove}
                  highlightQuery={query}
                  fallbackActive
                  index={idx}
                  total={paginated.length}
                  items={paginated}
                  onReorder={(fromId, fromKind, toId, toKind) => {
                    reorder(fromId, fromKind, toId, toKind);
                    void reset;
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
          accessibility={{
            announcements,
            screenReaderInstructions: pinnedScreenReaderInstructions,
          }}
        >
          <SortableContext items={paginatedIds} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2" aria-label="Lista de buscas fixadas">
              {paginated.map((item, idx) => (
                <li key={`${item.kind}:${item.id}`}>
                  <PinnedListItem
                    item={item}
                    onRemove={onRemove}
                    highlightQuery={query}
                    fallbackActive={fallback.fallbackActive}
                    index={idx}
                    total={paginated.length}
                    items={paginated}
                    onReorder={reorder}
                    onHandleActivate={fallback.recordHandleActivation}
                    onHandleRelease={fallback.clearHandleActivation}
                  />
                </li>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </DndErrorBoundary>
    </>
  );
}
