import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import {
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useGlobalSearchIndex } from "@/hooks/useGlobalSearchIndex";
import { useRecentSearches, type RecentItem } from "@/hooks/useRecentSearches";
import { usePinnedSearches } from "@/hooks/usePinnedSearches";
import { usePinnedLimit } from "@/hooks/usePinnedLimit";
import { useAnnounce } from "@/hooks/useAnnounce";
import {
  PinnedSection,
  RecentsSection,
  QuickCommandsList,
  ResultsSection,
  UndoBanner,
  buildPinnableMap,
  type PinnableItem,
} from "./global-search";
import { usePinnedUndoStack, describeUndo } from "@/hooks/usePinnedUndoStack";
import {
  HEADER_TOOLTIPS,
  getSearchShortcutLabel,
  isMacPlatform,
} from "@/components/layout/header-tooltips";

import { useGlobalSearchOpenControls } from "./global-search/hooks/useGlobalSearchOpenControls";
import { usePendingFocusFirstPin } from "./global-search/hooks/usePendingFocusFirstPin";
import { useUndoMutationToast } from "./global-search/hooks/useUndoMutationToast";
import { useCmdKShortcuts } from "./global-search/hooks/useCmdKShortcuts";
import { usePinnedReorderShortcut } from "./global-search/hooks/usePinnedReorderShortcut";
import { usePinnedClearShortcut } from "./global-search/hooks/usePinnedClearShortcut";
import { useManagePinnedShortcut } from "./global-search/hooks/useManagePinnedShortcut";
import { ClearConfirmingBanner } from "./global-search/ClearConfirmingBanner";
import { SearchFooterHint } from "./global-search/SearchFooterHint";

const getShortcutDLabel = () => (isMacPlatform() ? "⌘D" : "Ctrl D");
const getShortcutPLabel = () => (isMacPlatform() ? "⌥P" : "Alt P");

/**
 * Trigger + `CommandDialog` da busca global (Cmd+K).
 *
 * Este arquivo é intencionalmente um orquestrador: todos os listeners de
 * teclado, toasts, foco pós-render e banners auxiliares foram extraídos para
 * `./global-search/hooks/*` e `./global-search/*.tsx`. Aqui ficam apenas o
 * estado local, wiring dos hooks e composição das seções.
 */
export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { data, loading, error: searchError } = useGlobalSearchIndex(open);
  const { items: recentItems, add: addRecent, clear: clearRecent } = useRecentSearches();
  const {
    items: pinnedItems,
    pin,
    unpin,
    isPinned,
    reorder,
    clear: clearPinned,
  } = usePinnedSearches();
  const announce = useAnnounce();
  const { lastEntry, canUndo, undo } = usePinnedUndoStack();
  const { limit: pinnedLimit } = usePinnedLimit();
  const atLimit = pinnedItems.length >= pinnedLimit;

  const shortcut = useMemo(getSearchShortcutLabel, []);
  const shortcutD = useMemo(getShortcutDLabel, []);
  const shortcutP = useMemo(getShortcutPLabel, []);
  const searchCopy = useMemo(() => HEADER_TOOLTIPS.search(shortcut), [shortcut]);

  // ── Handlers de navegação / mutação ──────────────────────────────────────
  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };
  const recordAndGo = (item: PinnableItem) => {
    addRecent(item);
    go(item.path);
  };
  const goManagePinned = () => {
    setOpen(false);
    announce("Abrindo gerenciamento de fixados");
    navigate("/configuracoes/favoritos");
  };
  const togglePinItem = (item: PinnableItem) => {
    if (isPinned(item.id, item.kind)) {
      unpin(item.id, item.kind);
      return;
    }
    if (pinnedItems.length >= pinnedLimit) {
      const message = `Limite de ${pinnedLimit} fixados atingido. Desafixe um item para liberar espaço.`;
      announce(message, "assertive");
      toast.warning(message, {
        duration: 5000,
        action: { label: "Gerenciar", onClick: goManagePinned },
      });
      return;
    }
    pin(item);
  };

  const pinnableMap = useMemo(
    () => buildPinnableMap(pinnedItems, recentItems, data),
    [pinnedItems, recentItems, data],
  );

  // ── Hooks de teclado / foco / toast ──────────────────────────────────────
  const pendingFocusRef = useGlobalSearchOpenControls(setOpen, setQuery);

  useEffect(() => {
    if (!open) {
      setQuery("");
      pendingFocusRef.current = null;
    }
  }, [open, pendingFocusRef]);

  usePendingFocusFirstPin({ open, loading, data, pendingFocusRef, announce });
  useUndoMutationToast({ lastEntry, open, undo, announce });
  useCmdKShortcuts({ open, query, canUndo, undo, announce, pinnableMap, togglePinItem });
  usePinnedReorderShortcut({ open, pinnedItems, reorder, announce });
  const { confirming: pinnedClearConfirming, dismissConfirm } = usePinnedClearShortcut({
    open,
    pinnedItems,
    clearPinned,
    announce,
  });
  useManagePinnedShortcut({ open, atLimit, onManage: goManagePinned });

  // ── Derivações de UI ─────────────────────────────────────────────────────
  const trimmed = query.trimStart();
  const isCommandMode = trimmed.startsWith(">");
  const isEmptyQuery = query.trim() === "";
  const filteredRecents = recentItems.filter((it) => !isPinned(it.id, it.kind));
  const showPinned = !isCommandMode && isEmptyQuery && pinnedItems.length > 0;
  const showRecents = !isCommandMode && isEmptyQuery && filteredRecents.length > 0;

  return (
    <>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
            className="h-9 w-9 sm:w-64 md:w-80 justify-start gap-2 px-2 sm:px-3 text-muted-foreground"
            aria-label={searchCopy.ariaLabel}
            aria-keyshortcuts={searchCopy.keyShortcut}
            aria-haspopup="dialog"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline truncate text-sm">Buscar...</span>
            <kbd
              aria-hidden="true"
              className="ml-auto hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-overline font-medium text-muted-foreground"
            >
              {shortcut}
            </kbd>
          </Button>
        </TooltipTrigger>
        {/* aria-hidden: tooltip é decorativo; SR já lê o aria-label do botão. */}
        <TooltipContent side="bottom" aria-hidden="true">
          <p className="font-medium">{searchCopy.title}</p>
          <p className="text-xs text-muted-foreground">{searchCopy.description}</p>
        </TooltipContent>
      </Tooltip>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={
            isCommandMode
              ? "Digite o comando..."
              : "Buscar colaboradores, objetivos, feedbacks, treinamentos..."
          }
        />
        {!isCommandMode && pinnedClearConfirming && (
          <ClearConfirmingBanner pinnedItems={pinnedItems} onCancel={dismissConfirm} />
        )}
        {!isCommandMode && canUndo && lastEntry && (
          <UndoBanner
            entry={lastEntry}
            onUndo={() => {
              const undone = undo();
              if (undone) {
                announce(describeUndo(undone, undone.snapshot.length));
              }
            }}
          />
        )}
        <CommandList>
          <CommandEmpty>
            {isCommandMode
              ? "Nenhum comando encontrado."
              : searchError
                ? "Não foi possível carregar a busca."
                : loading
                  ? "Carregando..."
                  : isEmptyQuery
                  ? "Comece a digitar ou use '>' para comandos."
                  : "Nenhum resultado encontrado."}
          </CommandEmpty>

          {isCommandMode ? (
            <QuickCommandsList onSelect={recordAndGo} />
          ) : (
            <>
              {showPinned && (
                <PinnedSection
                  items={pinnedItems}
                  onSelect={recordAndGo}
                  onTogglePin={togglePinItem}
                  onReorder={reorder}
                  onClearAll={clearPinned}
                />
              )}
              {showRecents && (
                <>
                  {showPinned && <CommandSeparator />}
                  <RecentsSection
                    items={filteredRecents}
                    onSelect={go}
                    onTogglePin={togglePinItem}
                    isPinned={isPinned}
                    onClear={clearRecent}
                  />
                </>
              )}
              <ResultsSection
                data={data}
                onSelect={recordAndGo}
                onTogglePin={togglePinItem}
                isPinned={isPinned}
                hasPrecedingSection={showPinned || showRecents}
                atLimit={atLimit}
                onManagePinned={goManagePinned}
                onViewPinned={() => {
                  setQuery("");
                  announce("Mostrando itens fixados");
                }}
              />
            </>
          )}
        </CommandList>
        <SearchFooterHint
          isCommandMode={isCommandMode}
          shortcut={shortcut}
          shortcutD={shortcutD}
          shortcutP={shortcutP}
          showPinnedReorderHint={showPinned && pinnedItems.length >= 2}
          showPinnedClearHint={showPinned}
          atLimit={atLimit}
        />
      </CommandDialog>
    </>
  );
}
// Re-export for backward compatibility if any test referenced via path
export type { RecentItem };
