import { Trash2, Move, MousePointer } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { SyncStatusBadge } from "@/components/pinned/SyncStatusBadge";
import type { usePinnedSearchesSyncStatus } from "@/hooks/usePinnedSearches";
import type { useDndFallbackDetection } from "@/hooks/useDndFallbackDetection";

interface Props {
  itemsCount: number;
  sync: ReturnType<typeof usePinnedSearchesSyncStatus>;
  fallback: ReturnType<typeof useDndFallbackDetection>;
  onClearAll: () => void;
}

/**
 * Cabeçalho da página de favoritos: título, badge de sync, alternador de modo
 * DnD e diálogo destrutivo de "limpar tudo".
 */
export function PinnedPageHeader({ itemsCount, sync, fallback, onClearAll }: Props) {
  return (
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
          Gerencie atalhos rápidos para os recursos que você mais acessa. Disponíveis também no
          Cmd+K.
        </p>
      </div>

      {itemsCount > 0 && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              fallback.fallbackActive
                ? fallback.disableFallback()
                : fallback.enableFallback("manual")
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
                  Esta ação removerá os {itemsCount} itens fixados. Você pode adicioná-los
                  novamente a qualquer momento via Cmd+K.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onClearAll}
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
  );
}
