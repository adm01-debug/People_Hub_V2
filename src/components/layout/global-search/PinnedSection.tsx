import { useEffect, useMemo, useState } from "react";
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
import { Trash2 } from "lucide-react";
import { CommandGroup } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { usePinnedLimit } from "@/hooks/usePinnedLimit";
import { usePinnedSearchesSyncStatus } from "@/hooks/usePinnedSearches";
import { SortablePinnedRow } from "./SortablePinnedRow";
import type { PinnableItem } from "./types";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";
import { DndErrorBoundary } from "@/components/pinned/DndErrorBoundary";
import { SyncStatusBadge } from "@/components/pinned/SyncStatusBadge";
import {
  buildPinnedDndAnnouncements,
  pinnedScreenReaderInstructions,
} from "@/components/pinned/dndA11y";

interface PinnedSectionProps {
  items: RecentItem[];
  onSelect: (item: PinnableItem) => void;
  onTogglePin: (item: PinnableItem) => void;
  onReorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  onClearAll: () => void;
}

export function PinnedSection({ items, onSelect, onTogglePin, onReorder, onClearAll }: PinnedSectionProps) {
  const { limit: pinnedLimit } = usePinnedLimit();
  const sync = usePinnedSearchesSyncStatus();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const announce = useAnnounce();
  const fallback = useDndFallbackDetection();
  const [confirming, setConfirming] = useState(false);

  // Auto-reset após 3s sem confirmação.
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 3000);
    return () => clearTimeout(t);
  }, [confirming]);

  // Reset se a seção fica vazia (ex.: outro fluxo limpou) ou ao desmontar.
  useEffect(() => {
    if (items.length === 0 && confirming) setConfirming(false);
  }, [items.length, confirming]);
  useEffect(() => () => setConfirming(false), []);

  const pinnedIds = useMemo(() => items.map((it) => `${it.kind}:${it.id}`), [items]);
  const announcements = useMemo(
    () => buildPinnedDndAnnouncements(items, announce),
    [items, announce],
  );

  if (items.length === 0) return null;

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
    onReorder(fromRest.join(":"), fromKind as RecentKind, toRest.join(":"), toKind as RecentKind);
    fallback.recordDragOutcome("success");
  };

  const triggerClear = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    const n = items.length;
    onClearAll();
    announce(`${n} favoritos removidos`);
    setConfirming(false);
  };

  // Isola a interação do botão da máquina de estado do cmdk para que clique/teclas
  // dentro deste botão NÃO movam a seleção, NÃO ativem itens cmdk e NÃO disparem
  // o atalho global Shift+Del de limpeza (que escuta em capture).
  const handleClearMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const handleClearPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
  };
  const handleClearClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    triggerClear();
  };
  const handleClearKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    // Enter/Space ativam o botão sem propagar para o cmdk.
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      triggerClear();
      return;
    }
    // Escape cancela apenas a confirmação local sem fechar o dialog.
    if (e.key === "Escape" && confirming) {
      e.preventDefault();
      e.stopPropagation();
      setConfirming(false);
      return;
    }
  };

  const atLimit = items.length >= pinnedLimit;
  const fallbackHint = fallback.fallbackActive ? " · Use Alt+↑↓ ou os botões" : "";

  const renderRows = () =>
    items.map((it, idx) => (
      <SortablePinnedRow
        key={`pinned-${it.kind}-${it.id}`}
        it={it}
        onSelect={onSelect}
        onTogglePin={onTogglePin}
        fallbackActive={fallback.fallbackActive}
        index={idx}
        total={items.length}
        items={items}
        onReorder={onReorder}
        onHandleActivate={fallback.recordHandleActivation}
        onHandleRelease={fallback.clearHandleActivation}
      />
    ));

  return (
    <CommandGroup
      heading={
        <span className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <span>Fixados</span>
            {items.length >= 2 && (
              <span className="text-overline font-normal opacity-60">
                · Alt+↑↓ reordenar{fallbackHint}
              </span>
            )}
          </span>
          <span className="flex items-center gap-2">
            <Badge
              variant={atLimit ? "destructive" : "secondary"}
              className="h-4 px-1.5 text-overline font-normal"
              aria-label={`${items.length} de ${pinnedLimit} itens fixados${atLimit ? ", limite atingido" : ""}`}
            >
              {items.length} / {pinnedLimit}
            </Badge>
            <SyncStatusBadge
              status={sync.status === "local_only" ? "local_only" : sync.status}
              lastSyncedAt={sync.lastSyncedAt}
              lastSyncSource={sync.lastSyncSource}
              onRetry={sync.retry}
            />
            <button
              type="button"
              data-pinned-clear-button="true"
              onMouseDown={handleClearMouseDown}
              onPointerDown={handleClearPointerDown}
              onClick={handleClearClick}
              onKeyDown={handleClearKeyDown}
              onKeyDownCapture={(e) => {
                // Bloqueia o atalho global Shift+Del enquanto o foco está aqui:
                // o handler global escuta em capture, então paramos antes.
                if (e.shiftKey && (e.key === "Delete" || e.key === "Backspace")) {
                  e.stopPropagation();
                }
              }}
              aria-label={
                confirming
                  ? `Confirmar remoção de ${items.length} fixados`
                  : "Limpar todos os fixados"
              }
              aria-pressed={confirming}
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-overline font-normal transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                confirming && "text-destructive hover:bg-destructive/10",
              )}
            >
              <Trash2 className="h-3 w-3" />
              {confirming ? "Confirmar?" : "Limpar"}
            </button>
          </span>
        </span>
      }
    >
      <span id="pinned-row-instructions" className="sr-only">
        Pressione Alt mais seta para cima ou para baixo para reordenar este item fixado. Alt mais Home move para o topo, Alt mais End move para o fim. Use Cmd+D ou Alt+P para desafixar.
      </span>
      <DndErrorBoundary
        onError={() => fallback.enableFallback("error")}
        fallback={() => <>{renderRows()}</>}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          onDragCancel={() => fallback.recordDragOutcome("cancelled")}
          accessibility={{
            announcements,
            screenReaderInstructions: pinnedScreenReaderInstructions,
          }}
        >
          <SortableContext items={pinnedIds} strategy={verticalListSortingStrategy}>
            {renderRows()}
          </SortableContext>
        </DndContext>
      </DndErrorBoundary>
    </CommandGroup>
  );
}
