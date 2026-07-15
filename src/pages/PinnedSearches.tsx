import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Star, Search, X } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

import {
  usePinnedSearches,
  usePinnedSearchesSyncStatus,
  useRemovalHistory,
} from "@/hooks/usePinnedSearches";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";
import type { RecentKind } from "@/hooks/useRecentSearches";
import { PinnedFilters, type FilterKind } from "@/components/pinned/PinnedFilters";
import { RemovalHistoryPanel } from "@/components/pinned/RemovalHistoryPanel";
import { PinnedLimitCard } from "@/components/pinned/PinnedLimitCard";
import { normalize } from "@/components/pinned/normalize";
import { usePinnedLimit } from "@/hooks/usePinnedLimit";

import { FILTER_LABEL, PAGE_SIZE } from "./pinned-searches/constants";
import { useSyncToasts } from "./pinned-searches/useSyncToasts";
import { useSearchShortcut } from "./pinned-searches/useSearchShortcut";
import { PinnedPageHeader } from "./pinned-searches/PinnedPageHeader";
import { PinnedPagination } from "./pinned-searches/PinnedPagination";
import { PinnedSortableList } from "./pinned-searches/PinnedSortableList";

/**
 * Página "Buscas Fixadas" — orquestra filtros, busca, paginação e DnD sobre a
 * store de favoritos (`usePinnedSearches`). Toda a mecânica pesada foi
 * extraída para `./pinned-searches/*`, mantendo este arquivo focado em
 * composição e handlers de UX (toasts de undo, atalho `/`, sync toasts).
 */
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

  useSyncToasts(sync, announce);
  useSearchShortcut(searchInputRef);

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

  // Reset para página 1 quando filtro/busca mudam.
  useEffect(() => {
    setPage(1);
  }, [filter, query]);

  // Clamp defensivo se a lista encolheu (ex.: remoção na última página).
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );
  const rangeStart = filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, filtered.length);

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
    // Emula Cmd+K via evento sintético — GlobalSearch escuta o listener global.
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
      <PinnedPageHeader
        itemsCount={items.length}
        sync={sync}
        fallback={fallback}
        onClearAll={handleClearAll}
      />

      <PinnedLimitCard currentCount={items.length} />

      <Card className="shadow-card">
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5 text-primary" />
                Seus Favoritos
              </CardTitle>
              <CardDescription>
                Arraste pelo grip para reordenar. Clique em &ldquo;Remover&rdquo; duas vezes para
                confirmar.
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
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  Mostrando {rangeStart}
                  {rangeEnd > rangeStart ? `–${rangeEnd}` : ""} de {filtered.length}{" "}
                  {filtered.length === 1 ? "favorito" : "favoritos"}
                  {filtered.length !== items.length && ` (${items.length} no total)`}
                </p>
              )}
            </>
          )}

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
              <PinnedSortableList
                paginated={paginated}
                query={query}
                fallback={fallback}
                announce={announce}
                reorder={reorder}
                onRemove={handleRemove}
              />
              <PinnedPagination page={page} totalPages={totalPages} onPageChange={setPage} />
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
