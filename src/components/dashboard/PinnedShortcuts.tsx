import { Link } from "react-router-dom";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, User, Target, MessageSquare, GraduationCap, Zap, GripVertical, Plus, X, Search } from "lucide-react";
import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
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
import { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";
import { buildPinnedDndAnnouncements, pinnedScreenReaderInstructions } from "@/components/pinned/dndA11y";
import { SyncStatusBadge } from "@/components/pinned/SyncStatusBadge";
import { DndErrorBoundary } from "@/components/pinned/DndErrorBoundary";
import { DndFallbackBanner } from "@/components/pinned/DndFallbackBanner";
import { PinnedReorderControls } from "@/components/pinned/PinnedReorderControls";
import { PinnedActionsMenu } from "@/components/pinned/PinnedActionsMenu";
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
  index: number;
  total: number;
  items: RecentItem[];
  onUnpin: (id: string, kind: RecentKind) => void;
  onReorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  fallbackActive: boolean;
  onHandleActivate: (handleId: string) => void;
  onHandleRelease: (handleId: string) => void;
  /** Posição final (1-based) onde o card cairia se o usuário soltasse agora. null quando não está sendo arrastado. */
  previewPosition: number | null;
  /** True se este card é o alvo atual de drop (irá receber o card arrastado). */
  isDropTarget: boolean;
  /** True se algum drag está ativo (qualquer card). */
  isAnyDragging: boolean;
}

function SortableShortcutCard({
  item,
  index,
  total,
  items,
  onUnpin,
  onReorder,
  fallbackActive,
  onHandleActivate,
  onHandleRelease,
  previewPosition,
  isDropTarget,
  isAnyDragging,
}: SortableShortcutCardProps) {
  const sortableId = `${item.kind}:${item.id}`;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId,
    disabled: fallbackActive,
  });
  const Icon = ICONS[item.kind];
  const tone = TONES[item.kind];

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative rounded-lg transition-all",
        isDragging && "ring-2 ring-primary shadow-lg scale-[1.02]",
        isDropTarget && !isDragging && "ring-2 ring-primary/60 ring-offset-2 ring-offset-background bg-primary/5",
        isAnyDragging && !isDragging && !isDropTarget && "opacity-80",
      )}
      data-drop-target={isDropTarget || undefined}
    >
      {/* Badge mostra a posição final (1-based) onde o card cairia se soltasse agora */}
      {isDragging && previewPosition !== null && (
        <div
          className="pointer-events-none absolute -top-2 -right-2 z-20 inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground shadow-md ring-2 ring-background"
          aria-hidden="true"
        >
          {previewPosition}
        </div>
      )}
      <Link
        to={item.path}
        aria-label={`Abrir ${item.label}`}
        aria-describedby="dashboard-pinned-instructions"
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End"
        onKeyDown={(e) => {
          // Atalhos de reordenação por teclado a partir do link do card.
          // Alt+Setas evita conflito com navegação normal por Tab/setas no grid.
          if (!e.altKey) return;
          let targetIdx: number | null = null;
          if (e.key === "ArrowUp" || e.key === "ArrowLeft") targetIdx = index - 1;
          else if (e.key === "ArrowDown" || e.key === "ArrowRight") targetIdx = index + 1;
          else if (e.key === "Home") targetIdx = 0;
          else if (e.key === "End") targetIdx = total - 1;
          if (targetIdx === null) return;
          if (targetIdx < 0 || targetIdx >= total || targetIdx === index) {
            e.preventDefault();
            return;
          }
          const target = items[targetIdx];
          if (!target) return;
          e.preventDefault();
          onReorder(item.id, item.kind, target.id, target.kind);
        }}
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

      {/* Grip handle — Tab-reachable; ativa drag por teclado via dnd-kit (Espaço/Enter + Setas + Espaço para confirmar). */}
      <button
        type="button"
        {...(fallbackActive ? {} : attributes)}
        {...(fallbackActive ? {} : listeners)}
        onPointerDown={(e) => {
          if (fallbackActive) return;
          onHandleActivate(sortableId);
          // dnd-kit listeners também recebem o evento via spread
          listeners?.onPointerDown?.(e as unknown as PointerEvent);
        }}
        onPointerUp={() => onHandleRelease(sortableId)}
        onPointerCancel={() => onHandleRelease(sortableId)}
        onClick={(e) => {
          // Click puro (sem drag) não navega — apenas evita propagar para o Link.
          e.preventDefault();
          e.stopPropagation();
        }}
        onMouseDown={(e) => e.stopPropagation()}
        disabled={fallbackActive}
        aria-disabled={fallbackActive}
        aria-label={
          fallbackActive
            ? `Arrastar desabilitado — use os botões para reordenar ${item.label}`
            : `Reordenar ${item.label} (posição ${index + 1} de ${total}). Pressione Espaço ou Enter para iniciar, Setas para mover, Espaço para confirmar, Escape para cancelar.`
        }
        aria-keyshortcuts={fallbackActive ? undefined : "Space Enter ArrowUp ArrowDown Escape"}
        title={
          fallbackActive
            ? "Arrastar desabilitado — use os botões"
            : `Reordenar ${item.label} — Espaço para iniciar, Setas para mover`
        }
        className={cn(
          "absolute left-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/70",
          !fallbackActive && "cursor-grab active:cursor-grabbing hover:bg-muted hover:text-foreground",
          fallbackActive && "cursor-not-allowed opacity-40",
          // Visível ao receber foco por teclado (group-focus-within já cobre o caso do Link, mas o handle agora é Tab-reachable).
          "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity",
          fallbackActive && "group-hover:opacity-40 group-focus-within:opacity-40",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      {/* Botão "buscar similares" — Tab-acessível por compatibilidade. */}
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
        className="absolute right-16 top-1 h-6 w-6 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
      >
        <Search className="h-3.5 w-3.5" />
      </Button>

      {/* Menu de ações — sempre disponível */}
      <div className="absolute right-8 top-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
        <PinnedActionsMenu
          item={item}
          index={index}
          total={total}
          items={items}
          onReorder={onReorder}
          onUnpin={onUnpin}
        />
      </div>

      {/* Botão direto de desafixar — preserva contrato existente. */}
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

      {/* Botões de reordenação visíveis em fallback / sr-only quando DnD ativo */}
      <div className={cn("mt-1", fallbackActive ? "flex justify-center" : "")}>
        <PinnedReorderControls
          item={item}
          index={index}
          total={total}
          items={items}
          onReorder={onReorder}
          srOnly={!fallbackActive}
        />
      </div>
    </div>
  );
}

export function PinnedShortcuts() {
  const { items, unpin, reorder } = usePinnedSearches();
  const sync = usePinnedSearchesSyncStatus();
  const announce = useAnnounce();
  const fallback = useDndFallbackDetection();

  // Estado de feedback visual durante o drag-and-drop:
  //   activeId  → card sendo arrastado
  //   overId    → card atualmente sob o cursor (alvo de drop)
  // Limpos em onDragEnd/onDragCancel para evitar estado preso após erro.
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (items.length === 0) return null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
    setOverId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    setOverId(event.over ? String(event.over.id) : null);
  };

  const resetDragState = () => {
    setActiveId(null);
    setOverId(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    resetDragState();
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
    fallback.recordDragOutcome("success");
  };

  const sortableIds = items.map((it) => `${it.kind}:${it.id}`);

  // Posição final (1-based) onde o card arrastado cairia se soltasse agora.
  // Calculada a partir do índice atual de `overId` em sortableIds — bate com a
  // semântica do reorder() (splice na posição do alvo).
  const previewPosition =
    activeId && overId
      ? sortableIds.indexOf(overId) + 1
      : null;

  const renderGrid = () => (
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 min-h-[100px]">
      <AnimatePresence mode="popLayout">
        {items.map((item, idx) => {
          const sortableId = `${item.kind}:${item.id}`;
          const isThisDragging = activeId === sortableId;
          const isThisDropTarget =
            activeId !== null && overId === sortableId && activeId !== overId;
          return (
            <motion.div
              layout
              key={`${item.kind}-${item.id}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ 
                type: "spring", 
                stiffness: 500, 
                damping: 30,
                opacity: { duration: 0.2 }
              }}
            >
              <SortableShortcutCard
                item={item}
                index={idx}
                total={items.length}
                items={items}
                onUnpin={unpin}
                onReorder={reorder}
                fallbackActive={fallback.fallbackActive}
                onHandleActivate={fallback.recordHandleActivation}
                onHandleRelease={fallback.clearHandleActivation}
                previewPosition={isThisDragging ? previewPosition : null}
                isDropTarget={isThisDropTarget}
                isAnyDragging={activeId !== null}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );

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
            Itens favoritos fixados via Cmd+K — arraste ou use os botões para reordenar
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
      <CardContent className="space-y-3">
        {fallback.fallbackActive && (
          <DndFallbackBanner
            source={fallback.source}
            onDisable={
              fallback.mode === "forced-on" ? fallback.resetToAuto : fallback.disableFallback
            }
          />
        )}
        <span id="dashboard-pinned-instructions" className="sr-only">
          Para reordenar pelo teclado: com o card focado, use Alt+Seta para cima ou para baixo
          para mover uma posição, Alt+Home para o topo e Alt+End para o final. Alternativamente,
          pressione Tab até o ícone de arrasto e use Espaço ou Enter para iniciar, Setas para mover
          e Espaço novamente para confirmar. O menu de ações também oferece os mesmos comandos.
          O modo de reordenação é compartilhado com a busca rápida (Cmd+K).
        </span>
        <DndErrorBoundary
          onError={() => fallback.enableFallback("error")}
          fallback={() => renderGrid()}
        >
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={() => {
              resetDragState();
              fallback.recordDragOutcome("cancelled");
            }}
            accessibility={{
              announcements: buildPinnedDndAnnouncements(items, announce),
              screenReaderInstructions: pinnedScreenReaderInstructions,
            }}
          >
            <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
              {renderGrid()}
            </SortableContext>
          </DndContext>
        </DndErrorBoundary>
        {/* Indicador textual da posição final durante o drag — visível abaixo da grade */}
        {activeId && previewPosition !== null && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-medium text-primary"
          >
            <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
              {previewPosition}
            </span>
            <span>Solte para mover para a posição {previewPosition} de {items.length}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
