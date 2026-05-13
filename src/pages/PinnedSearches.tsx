import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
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
import { Star, Trash2, Search, X, Move, MousePointer } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import {
  usePinnedSearches,
  usePinnedSearchesSyncStatus,
  useRemovalHistory,
} from "@/hooks/usePinnedSearches";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";
import type { RecentKind } from "@/hooks/useRecentSearches";
import type { RecentKind } from "@/hooks/useRecentSearches";
import { PinnedListItem } from "@/components/pinned/PinnedListItem";
import { PinnedFilters, type FilterKind } from "@/components/pinned/PinnedFilters";
import { SyncStatusBadge } from "@/components/pinned/SyncStatusBadge";
import { RemovalHistoryPanel } from "@/components/pinned/RemovalHistoryPanel";
import { DndErrorBoundary } from "@/components/pinned/DndErrorBoundary";
import { DndFallbackBanner } from "@/components/pinned/DndFallbackBanner";
import { PinnedLimitCard } from "@/components/pinned/PinnedLimitCard";
import { buildPinnedDndAnnouncements, pinnedScreenReaderInstructions } from "@/components/pinned/dndA11y";
import { normalize } from "@/components/pinned/normalize";
import { usePinnedLimit } from "@/hooks/usePinnedLimit";

const PAGE_SIZE = 5;
const FILTER_LABEL: Record<FilterKind, string> = {
  all: "Todos",
  profile: "Pessoas",
  objective: "Objetivos",
  feedback: "Feedbacks",
  training: "Treinos",
  command: "Comandos",
};

function buildPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function PinnedSearchesContent({ hideLayout = false }: { hideLayout?: boolean }) {
  const { items, unpin, reorder, clear } = usePinnedSearches();
  const { limit: pinnedLimit } = usePinnedLimit();
  const sync = usePinnedSearchesSyncStatus();
  const { restore, restoreOne } = useRemovalHistory();
  
  const announce = useAnnounce();
  const fallback = useDndFallbackDetection();

  const [filter, setFilter] = useState<FilterKind>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Toast guard: suppress on initial mount (e.g. F5) and throttle to 1/s.
  const hasMountedRef = useRef(false);
  const lastToastAtRef = useRef(0);
  const lastTickRef = useRef(sync.tick);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      lastTickRef.current = sync.tick;
      return;
    }
    if (sync.tick === lastTickRef.current) return;
    lastTickRef.current = sync.tick;

    // Local mutations and bare "syncing" transitions don't deserve a toast.
    if (sync.lastSyncSource === "local") return;
    if (sync.status === "syncing") return;

    const now = Date.now();
    if (now - lastToastAtRef.current < 1000) return;
    lastToastAtRef.current = now;

    if (sync.status === "error") {
      toast.error("Erro ao salvar favoritos", {
        description: "Não foi possível persistir localmente.",
        action: { label: "Tentar novamente", onClick: () => sync.retry() },
      });
      announce("Erro ao sincronizar favoritos", "assertive");
      return;
    }

    if (sync.status === "synced") {
      const messages: Record<string, string> = {
        "storage-event": "Favoritos atualizados em outra aba",
        visibility: "Favoritos atualizados",
        poll: "Favoritos sincronizados",
      };
      const msg = messages[sync.lastSyncSource ?? ""] ?? "Favoritos atualizados";
      toast(msg);
      announce(msg);
    }
  }, [sync, announce]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const counts = useMemo(() => {
    const c: Record<FilterKind, number> = {
      all: items.length,
      profile: 0,
      objective: 0,
      feedback: 0,
      training: 0,
      command: 0,
    };
    for (const it of items) c[it.kind] = (c[it.kind] ?? 0) + 1;
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return items.filter((it) => {
      if (filter !== "all" && it.kind !== filter) return false;
      if (!q) return true;
      const hay = normalize(`${it.label} ${it.sublabel ?? ""}`);
      return hay.includes(q);
    });
  }, [items, filter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  // Reset para página 1 quando filtro/busca muda.
  useEffect(() => {
    setPage(1);
  }, [filter, query]);

  // Clamp se a lista encolheu (ex.: remoção da última página).
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  // Atalho `/` para focar a busca.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );
  const paginatedIds = useMemo(
    () => paginated.map((it) => `${it.kind}:${it.id}`),
    [paginated],
  );
  const rangeStart = filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, filtered.length);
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

  const handleRemove = (id: string, kind: RecentKind, label: string) => {
    const batchId = unpin(id, kind);
    announce(`Favorito ${label} removido`);
    if (batchId) {
      toast("Favorito removido", {
        description: label,
        duration: 5000,
        action: {
          label: "Desfazer",
          onClick: () => {
            const ok = restoreOne(id, kind);
            if (ok) {
              announce(`Favorito ${label} restaurado`);
              toast.success("Favorito restaurado");
            }
          },
        },
      });
    }
  };

  const handleClearAll = () => {
    const result = clear();
    if (!result) return;
    const { batchId, count } = result;
    announce(`${count} favoritos removidos`);
    toast(`${count} ${count === 1 ? "favorito removido" : "favoritos removidos"}`, {
      duration: 8000,
      action: {
        label: "Desfazer tudo",
        onClick: () => {
          const restored = restore(batchId);
          if (restored > 0) {
            announce(`${restored} favoritos restaurados`);
            toast.success(
              `${restored} ${restored === 1 ? "favorito restaurado" : "favoritos restaurados"}`,
            );
          }
        },
      },
    });
  };

  const openCmdK = () => {
    // Dispara Cmd+K via evento de teclado sintético
    const event = new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      ctrlKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);
  };

  const atLimit = items.length >= pinnedLimit;

  const content = (
    <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">Buscas Fixadas</h1>
              <SyncStatusBadge
                status={sync.status}
                lastSyncedAt={sync.lastSyncedAt}
                lastSyncSource={sync.lastSyncSource}
                onRetry={sync.retry}
              />
            </div>
            <p className="text-muted-foreground">
              Gerencie atalhos rápidos para os recursos que você mais acessa. Disponíveis também
              no Cmd+K.
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  fallback.fallbackActive ? fallback.disableFallback() : fallback.enableFallback("manual")
                }
                aria-pressed={fallback.fallbackActive}
                className="gap-2"
                title={fallback.fallbackActive ? "Voltar para arrastar" : "Usar botões para reordenar"}
              >
                {fallback.fallbackActive ? (
                  <Move className="h-4 w-4" />
                ) : (
                  <MousePointer className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {fallback.fallbackActive ? "Modo arrastar" : "Modo botões"}
                </span>
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Limpar tudo
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remover todos os favoritos?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta ação removerá os {items.length} itens fixados. Você pode adicioná-los
                      novamente a qualquer momento via Cmd+K.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleClearAll}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Remover tudo
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        <PinnedLimitCard currentCount={items.length} />

        {/* Toolbar + lista */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-primary" />
                  Seus Favoritos
                </CardTitle>
                <CardDescription>
                  Arraste pelo grip para reordenar. Clique em &ldquo;Remover&rdquo; duas vezes
                  para confirmar.
                </CardDescription>
              </div>
              <div
                className={cn(
                  "text-sm font-medium",
                  atLimit ? "text-warning" : "text-muted-foreground",
                )}
                aria-live="polite"
              >
                {items.length} de {pinnedLimit} favoritos
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {items.length > 0 && (
              <>
                <PinnedFilters active={filter} onChange={setFilter} counts={counts} />

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={searchInputRef}
                    type="search"
                    placeholder="Buscar em favoritos… (pressione /)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                    aria-label="Buscar nos favoritos"
                  />
                </div>

                {(filtered.length !== items.length || totalPages > 1) && (
                  <p
                    className="text-xs text-muted-foreground"
                    aria-live="polite"
                  >
                    Mostrando {rangeStart}
                    {rangeEnd > rangeStart ? `–${rangeEnd}` : ""} de {filtered.length}{" "}
                    {filtered.length === 1 ? "favorito" : "favoritos"}
                    {filtered.length !== items.length && ` (${items.length} no total)`}
                  </p>
                )}
              </>
            )}

            {/* Lista */}
            {items.length === 0 ? (
              <EmptyState
                icon={Star}
                illustration="sparkles"
                title="Nenhum favorito ainda"
                description="Abra a busca global (Cmd+K), encontre algum recurso e clique no ícone de estrela para fixá-lo aqui."
                cta="Abrir Cmd+K"
                onAction={openCmdK}
              />
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Nenhum favorito do tipo &ldquo;{FILTER_LABEL[filter]}&rdquo;
                  {query && ` correspondente a "${query}"`}.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                  className="gap-2"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar filtro
                </Button>
              </div>
            ) : (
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
                            onRemove={handleRemove}
                            highlightQuery={query}
                            fallbackActive
                            index={idx}
                            total={paginated.length}
                            items={paginated}
                            onReorder={(fromId, fromKind, toId, toKind) => {
                              reorder(fromId, fromKind, toId, toKind);
                              // Allow user to retry DnD on next render once they explicitly dismiss.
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
                              onRemove={handleRemove}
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

                {totalPages > 1 && (
                  <Pagination className="pt-2">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          aria-label="Página anterior"
                          aria-disabled={page === 1}
                          className={cn(
                            page === 1 && "pointer-events-none opacity-50",
                          )}
                          onClick={(e) => {
                            e.preventDefault();
                            if (page > 1) setPage(page - 1);
                          }}
                        />
                      </PaginationItem>

                      {buildPageNumbers(page, totalPages).map((p, idx) =>
                        p === "ellipsis" ? (
                          <PaginationItem key={`e-${idx}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={p}>
                            <PaginationLink
                              href="#"
                              isActive={p === page}
                              aria-label={`Ir para página ${p}`}
                              onClick={(e) => {
                                e.preventDefault();
                                setPage(p);
                              }}
                            >
                              {p}
                            </PaginationLink>
                          </PaginationItem>
                        ),
                      )}

                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          aria-label="Próxima página"
                          aria-disabled={page === totalPages}
                          className={cn(
                            page === totalPages && "pointer-events-none opacity-50",
                          )}
                          onClick={(e) => {
                            e.preventDefault();
                            if (page < totalPages) setPage(page + 1);
                          }}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <RemovalHistoryPanel onRestoreAnnounce={(msg) => announce(msg)} />
      </div>
  );

  if (hideLayout) return content;
  return <AppLayout>{content}</AppLayout>;
}

export default function PinnedSearches() {
  return <PinnedSearchesContent />;
}
