import { type MouseEvent, useCallback, useRef, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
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
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAnnounce } from "@/hooks/useAnnounce";

export interface ActiveFilterDescription {
  label: string;
  value: string;
}

export interface ClearFiltersActionProps<T> {
  current: T;
  describe: (values: T) => ActiveFilterDescription[];
  onClear: () => void;
  onRestore: (snapshot: T) => void;
  hasActiveFilters: boolean;
  triggerLabel?: string;
  triggerVariant?: "ghost" | "outline";
  className?: string;
  /**
   * Optional list of localStorage keys this view owns. They are removed
   * after `onClear()` runs and surfaced in the toast/modal so the user
   * sees exactly what was wiped from this device.
   */
  clearedStorageKeys?: string[];
}

const UNDO_DURATION_MS = 8000;

function formatDescription(items: ActiveFilterDescription[]): string {
  if (items.length === 0) return "Nenhum filtro estava ativo.";
  const visible = items.slice(0, 5);
  const overflow = items.length - visible.length;
  const text = visible.map((i) => `${i.label}: ${i.value}`).join(" · ");
  return overflow > 0 ? `${text} (+${overflow} mais)` : text;
}

function formatStorageKeysLine(keys: string[]): string | null {
  const present =
    typeof window === "undefined"
      ? keys
      : keys.filter((k) => {
          try {
            return window.localStorage.getItem(k) !== null;
          } catch {
            return false;
          }
        });
  if (present.length === 0) return null;
  const visible = present.slice(0, 3);
  const overflow = present.length - visible.length;
  const text = visible.join(", ");
  return overflow > 0 ? `${text} (+${overflow} mais)` : text;
}

function removeStorageKeys(keys: string[]): string[] {
  if (typeof window === "undefined") return [];
  const removed: string[] = [];
  for (const key of keys) {
    try {
      if (window.localStorage.getItem(key) !== null) {
        window.localStorage.removeItem(key);
        removed.push(key);
      }
    } catch {
      // ignore quota / private mode
    }
  }
  return removed;
}

export function ClearFiltersAction<T>({
  current,
  describe,
  onClear,
  onRestore,
  hasActiveFilters,
  triggerLabel = "Limpar filtros",
  triggerVariant = "ghost",
  className,
  clearedStorageKeys,
}: ClearFiltersActionProps<T>) {
  const announce = useAnnounce();
  const [open, setOpen] = useState(false);
  const snapshotRef = useRef<T | null>(null);
  const activeItemsRef = useRef<ActiveFilterDescription[]>([]);

  const performClear = useCallback(() => {
    const items = describe(current);
    activeItemsRef.current = items;
    snapshotRef.current = current;
    onClear();

    const removedKeys = clearedStorageKeys ? removeStorageKeys(clearedStorageKeys) : [];

    const filtersLine = formatDescription(items);
    const storageLine =
      removedKeys.length > 0
        ? `Removido do navegador: ${
            removedKeys.slice(0, 3).join(", ") +
            (removedKeys.length > 3 ? ` (+${removedKeys.length - 3} mais)` : "")
          }`
        : null;

    const description = storageLine ? `${filtersLine}\n${storageLine}` : filtersLine;
    const announcement = storageLine
      ? `Filtros limpos. ${filtersLine}. ${storageLine}.`
      : `Filtros limpos. ${filtersLine}`;
    announce(announcement);

    toast.success("Filtros limpos", {
      description,
      duration: UNDO_DURATION_MS,
      action: {
        label: "Desfazer",
        onClick: () => {
          if (snapshotRef.current !== null) {
            onRestore(snapshotRef.current);
            announce("Filtros restaurados");
            toast.success("Filtros restaurados");
          }
        },
      },
    });
  }, [current, describe, onClear, onRestore, announce, clearedStorageKeys]);

  const handleTriggerClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.shiftKey) {
      // Power-user bypass: skip confirmation.
      performClear();
      return;
    }
    setOpen(true);
  };

  const handleConfirm = () => {
    setOpen(false);
    performClear();
  };

  if (!hasActiveFilters) return null;

  const previewItems = describe(current);
  const presentStorageKeys =
    clearedStorageKeys && typeof window !== "undefined"
      ? clearedStorageKeys.filter((k) => {
          try {
            return window.localStorage.getItem(k) !== null;
          } catch {
            return false;
          }
        })
      : [];

  return (
    <>
      <TooltipProvider delayDuration={400}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={triggerVariant}
              size="sm"
              onClick={handleTriggerClick}
              aria-label={triggerLabel}
              className={className}
            >
              <X className="h-4 w-4 mr-1" />
              {triggerLabel}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <span className="text-xs">Segure Shift para pular a confirmação</span>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar todos os filtros?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Esta ação removerá os filtros aplicados nesta visualização. Você poderá desfazer
                  por alguns segundos depois.
                </p>
                {previewItems.length > 0 && (
                  <div className="rounded-md border bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">
                      Filtros ativos ({previewItems.length})
                    </p>
                    <ul className="space-y-1">
                      {previewItems.slice(0, 6).map((item, idx) => (
                        <li key={idx} className="text-xs">
                          <span className="font-medium">{item.label}:</span>{" "}
                          <span className="text-muted-foreground">{item.value}</span>
                        </li>
                      ))}
                      {previewItems.length > 6 && (
                        <li className="text-xs text-muted-foreground">
                          +{previewItems.length - 6} mais
                        </li>
                      )}
                    </ul>
                  </div>
                )}
                {presentStorageKeys.length > 0 && (
                  <div className="rounded-md border bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1.5">
                      Chaves do navegador que serão removidas ({presentStorageKeys.length})
                    </p>
                    <ul className="space-y-1">
                      {presentStorageKeys.slice(0, 4).map((key) => (
                        <li key={key} className="text-xs font-mono text-muted-foreground break-all">
                          {key}
                        </li>
                      ))}
                      {presentStorageKeys.length > 4 && (
                        <li className="text-xs text-muted-foreground">
                          +{presentStorageKeys.length - 4} mais
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm}>Limpar filtros</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
