import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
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
  normalizeValue,
  type PinnableItem,
} from "./global-search";
import { usePinnedUndoStack, describeUndo, describeMutation } from "@/hooks/usePinnedUndoStack";
import {
  announceReorderResult,
  announceReorderNoOp,
} from "@/components/pinned/pinnedReorderAnnounce";
import { toast } from "sonner";

function getShortcutLabel() {
  if (typeof navigator === "undefined") return "Ctrl K";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌘K" : "Ctrl K";
}

function getShortcutDLabel() {
  if (typeof navigator === "undefined") return "Ctrl D";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌘D" : "Ctrl D";
}

function getShortcutPLabel() {
  if (typeof navigator === "undefined") return "Alt P";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  return isMac ? "⌥P" : "Alt P";
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { data, loading } = useGlobalSearchIndex(open);
  const { items: recentItems, add: addRecent, clear: clearRecent } = useRecentSearches();
  const { items: pinnedItems, pin, unpin, isPinned, reorder, clear: clearPinned } = usePinnedSearches();
  const announce = useAnnounce();
  const { lastEntry, canUndo, undo, clear: clearUndo } = usePinnedUndoStack();
  const shortcut = useMemo(getShortcutLabel, []);
  const shortcutD = useMemo(getShortcutDLabel, []);
  const shortcutP = useMemo(getShortcutPLabel, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Intent capturado quando o evento `hr:open-global-search` é despachado com `focusTarget: "first-pin"`.
  // Após o dialog abrir e os resultados renderizarem, o foco vai para o botão de pin do primeiro item.
  // Contrato do evento:
  //   detail?: { query?: string; focusTarget?: "input" | "first-pin" }
  const pendingFocusRef = useRef<"first-pin" | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ query?: string; focusTarget?: "input" | "first-pin" }>).detail;
      if (detail?.query) setQuery(detail.query);
      if (detail?.focusTarget === "first-pin") {
        pendingFocusRef.current = "first-pin";
      }
      setOpen(true);
    };
    window.addEventListener("hr:open-global-search", onOpen);
    return () => window.removeEventListener("hr:open-global-search", onOpen);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      pendingFocusRef.current = null;
    }
  }, [open]);

  // Foco pós-render no primeiro botão de pin quando aberto via "buscar similar".
  useEffect(() => {
    if (!open) return;
    if (loading) return;
    if (pendingFocusRef.current !== "first-pin") return;
    let cancelled = false;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      if (cancelled) return;
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        const btn = document.querySelector<HTMLButtonElement>(
          '[cmdk-list] [data-pin-toggle="true"]',
        );
        if (btn) {
          btn.focus();
          const label = btn.closest<HTMLElement>("[cmdk-item]")?.textContent?.trim() ?? "";
          announce(
            label
              ? `Resultado encontrado. Pressione Enter para fixar ${label}.`
              : "Resultado encontrado. Pressione Enter para fixar.",
          );
          pendingFocusRef.current = null;
        } else {
          // Sem resultados → mantém foco no input. Limpa intent para não roubar foco depois.
          pendingFocusRef.current = null;
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [open, loading, data, announce]);

  // Toast efêmero ao detectar nova mutação capturada pelo undo stack.
  // Usa o timestamp da entry como chave para evitar disparar no mesmo toast em re-renders do tick.
  // Para mutações `clear` (limpar tudo), dispara o toast mesmo com o dialog fechado e usa
  // duração estendida (10s) para dar mais tempo de desfazer.
  const lastToastTsRef = useRef<number | null>(null);
  useEffect(() => {
    if (!lastEntry) return;
    if (lastToastTsRef.current === lastEntry.timestamp) return;
    const isClear = lastEntry.kind === "clear";
    // Mutações que não são clear só toastam com o dialog aberto.
    if (!isClear && !open) {
      lastToastTsRef.current = lastEntry.timestamp;
      return;
    }
    // Só toasta se a mutação ocorreu nos últimos 2s (evita disparo ao montar).
    if (Date.now() - lastEntry.timestamp > 2000) {
      lastToastTsRef.current = lastEntry.timestamp;
      return;
    }
    lastToastTsRef.current = lastEntry.timestamp;
    toast(describeMutation(lastEntry), {
      duration: isClear ? 10000 : 6000,
      action: {
        label: "Desfazer",
        onClick: () => {
          const undone = undo();
          if (undone) {
            const total =
              undone.kind === "remove"
                ? undone.snapshot.length
                : undone.snapshot.length;
            announce(describeUndo(undone, total));
          }
        },
      },
    });
  }, [lastEntry, open, undo, announce]);

  // Cmd/Ctrl+Z dentro do Cmd+K: desfaz se input vazio; caso contrário, deixa o browser tratar.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.shiftKey || e.altKey) return;
      if (e.key.toLowerCase() !== "z") return;
      // Se o usuário está digitando no input, deixa o undo nativo.
      if (query.trim().length > 0) return;
      if (!canUndo) return;
      e.preventDefault();
      e.stopPropagation();
      const undone = undo();
      if (undone) {
        const total = undone.snapshot.length;
        announce(describeUndo(undone, total));
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, query, canUndo, undo, announce]);


  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const recordAndGo = (item: PinnableItem) => {
    addRecent(item);
    go(item.path);
  };

  const { limit: pinnedLimit } = usePinnedLimit();
  const atLimit = pinnedItems.length >= pinnedLimit;

  const goManagePinned = () => {
    setOpen(false);
    announce("Abrindo gerenciamento de fixados");
    navigate("/configuracoes/favoritos");
  };

  const togglePinItem = (item: PinnableItem) => {
    if (isPinned(item.id, item.kind)) {
      unpin(item.id, item.kind);
    } else {
      if (pinnedItems.length >= pinnedLimit) {
        const message = `Limite de ${pinnedLimit} fixados atingido. Desafixe um item para liberar espaço.`;
        announce(message, "assertive");
        toast.warning(message, {
          duration: 5000,
          action: {
            label: "Gerenciar",
            onClick: goManagePinned,
          },
        });
        return;
      }
      pin(item);
    }
  };

  const pinnableMap = useMemo(
    () => buildPinnableMap(pinnedItems, data),
    [pinnedItems, data],
  );

  // Cmd/Ctrl+D toggles pin on the currently selected cmdk item
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const isCmdD = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d";
      const isAltP = e.altKey && e.key.toLowerCase() === "p";
      if (!isCmdD && !isAltP) return;
      const selected = document.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]');
      if (!selected) return;
      const value = selected.getAttribute("data-value");
      if (!value) return;
      const item = pinnableMap.get(normalizeValue(value));
      if (!item) return;
      e.preventDefault();
      togglePinItem(item);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pinnableMap]);

  // Alt+↑/↓/Home/End reorders the currently selected pinned item within the cmdk dialog.
  useEffect(() => {
    if (!open) return;
    if (pinnedItems.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const key = e.key;
      const isUp = key === "ArrowUp";
      const isDown = key === "ArrowDown";
      const isHome = key === "Home";
      const isEnd = key === "End";
      if (!isUp && !isDown && !isHome && !isEnd) return;
      const selected = document.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]');
      if (!selected) return;
      const value = selected.getAttribute("data-value") ?? "";
      // Pinned items use value="fixado <label> <sublabel>" (lowercased by cmdk).
      if (!value.startsWith("fixado ")) return;
      const all = Array.from(
        document.querySelectorAll<HTMLElement>('[cmdk-item][data-value^="fixado "]'),
      );
      const fromIdx = all.indexOf(selected);
      if (fromIdx < 0 || fromIdx >= pinnedItems.length) return;
      const total = pinnedItems.length;
      let toIdx = fromIdx;
      if (isUp) toIdx = fromIdx - 1;
      else if (isDown) toIdx = fromIdx + 1;
      else if (isHome) toIdx = 0;
      else if (isEnd) toIdx = total - 1;
      toIdx = Math.max(0, Math.min(total - 1, toIdx));
      e.preventDefault();
      e.stopPropagation();
      const from = pinnedItems[fromIdx];
      if (toIdx === fromIdx) {
        // No-op explícito: usuário pressionou Alt+↑ no topo ou Alt+↓ no fim.
        if (isUp || isHome) announceReorderNoOp(announce, from.label, "first");
        else if (isDown || isEnd) announceReorderNoOp(announce, from.label, "last");
        return;
      }
      const to = pinnedItems[toIdx];
      reorder(from.id, from.kind, to.id, to.kind);
      announceReorderResult(announce, from.label, toIdx, total, fromIdx);
      requestAnimationFrame(() => {
        const next = document.querySelectorAll<HTMLElement>(
          '[cmdk-item][data-value^="fixado "]',
        )[toIdx];
        next?.scrollIntoView({ block: "nearest" });
      });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, pinnedItems, reorder, announce]);

  // Shift+Delete / Shift+Backspace → limpar todos os fixados quando o foco está
  // dentro da seção "Fixados" (item selecionado tem data-value que começa com "fixado ").
  // Padrão de confirmação: 1ª pressão pede confirmação (3s); 2ª pressão confirma.
  const clearConfirmRef = useRef<{ timeout: number | null }>({ timeout: null });
  const [pinnedClearConfirming, setPinnedClearConfirming] = useState(false);
  useEffect(() => {
    if (!open) return;
    if (pinnedItems.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const isDelete = e.key === "Delete" || e.key === "Backspace";
      if (!isDelete) return;
      // Defesa: se o foco está no botão "Limpar" da seção fixados, deixa ele
      // tratar localmente (Enter/Espaço/clique) sem ativar o atalho global.
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-pinned-clear-button="true"]')) return;
      // Só age se o item selecionado pertencer à seção "Fixados".
      const selected = document.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]');
      const value = selected?.getAttribute("data-value") ?? "";
      if (!value.startsWith("fixado ")) return;
      e.preventDefault();
      e.stopPropagation();
      if (!pinnedClearConfirming) {
        setPinnedClearConfirming(true);
        announce(
          `Pressione Shift+${e.key === "Backspace" ? "Backspace" : "Delete"} novamente para confirmar a remoção de ${pinnedItems.length} fixados.`,
          "assertive",
        );
        if (clearConfirmRef.current.timeout) {
          window.clearTimeout(clearConfirmRef.current.timeout);
        }
        clearConfirmRef.current.timeout = window.setTimeout(() => {
          setPinnedClearConfirming(false);
          clearConfirmRef.current.timeout = null;
        }, 3000);
        return;
      }
      const n = pinnedItems.length;
      clearPinned();
      announce(`${n} favoritos removidos`);
      setPinnedClearConfirming(false);
      if (clearConfirmRef.current.timeout) {
        window.clearTimeout(clearConfirmRef.current.timeout);
        clearConfirmRef.current.timeout = null;
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, pinnedItems, pinnedClearConfirming, clearPinned, announce]);

  // Reset do estado de confirmação ao fechar o dialog.
  useEffect(() => {
    if (open) return;
    setPinnedClearConfirming(false);
    if (clearConfirmRef.current.timeout) {
      window.clearTimeout(clearConfirmRef.current.timeout);
      clearConfirmRef.current.timeout = null;
    }
  }, [open]);

  // Cmd/Ctrl+Shift+P → manage pinned (only when limit reached, inside Cmd+K).
  useEffect(() => {
    if (!open) return;
    if (!atLimit) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (!e.shiftKey) return;
      if (e.altKey) return;
      if (e.key.toLowerCase() !== "p") return;
      e.preventDefault();
      e.stopPropagation();
      goManagePinned();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, atLimit]);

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
            aria-label={`Abrir busca global (atalho: ${shortcut})`}
            aria-keyshortcuts={shortcut.replace("⌘", "Meta+").replace(" ", "+")}
            aria-haspopup="dialog"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline truncate text-sm">Buscar...</span>
            <kbd
              aria-hidden="true"
              className="ml-auto hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground"
            >
              {shortcut}
            </kbd>
          </Button>
        </TooltipTrigger>
        {/* aria-hidden: tooltip é decorativo; SR já lê o aria-label do botão. */}
        <TooltipContent side="bottom" aria-hidden="true">
          <p className="font-medium">Buscar globalmente</p>
          <p className="text-xs text-muted-foreground">
            Colaboradores, objetivos, feedbacks · Atalho: {shortcut}
          </p>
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
        {!isCommandMode && pinnedClearConfirming && (() => {
          const total = pinnedItems.length;
          const previewCount = Math.min(3, total);
          const previewLabels = pinnedItems.slice(0, previewCount).map((it) => it.label);
          const remaining = total - previewCount;
          const previewText =
            remaining > 0
              ? `${previewLabels.join(", ")} e mais ${remaining}`
              : previewLabels.join(", ");
          const noun = total === 1 ? "fixado" : "fixados";
          return (
            <div
              role="status"
              aria-live="assertive"
              className="flex flex-col gap-1 border-b border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive sm:flex-row sm:items-center sm:justify-between sm:gap-2"
            >
              <div className="flex flex-col gap-0.5 min-w-0">
                <span>
                  Pressione <kbd className="rounded border border-destructive/40 bg-background/40 px-1 font-mono text-[10px]">Shift+Del</kbd> novamente para limpar <strong className="font-semibold">{total} {noun}</strong>
                </span>
                {previewLabels.length > 0 && (
                  <span className="truncate text-[10px] opacity-80" title={previewText}>
                    Serão removidos: {previewText}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPinnedClearConfirming(false)}
                className="shrink-0 self-end rounded px-2 py-0.5 text-[10px] font-medium hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive sm:self-auto"
              >
                Cancelar
              </button>
            </div>
          );
        })()}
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
        <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span>
            {isCommandMode ? (
              "↑↓ navegar · ↵ executar · esc fechar"
            ) : (
              <>
                {`Dica: digite '>' para comandos · ↑↓ navegar · ↵ abrir · ${shortcutD}/${shortcutP} fixar${
                  showPinned && pinnedItems.length >= 2 ? " · Alt+↑↓ reordenar fixados" : ""
                }${showPinned ? " · Shift+Del limpar fixados" : ""}`}
                {atLimit && (
                  <span className="ml-1 text-amber-600 dark:text-amber-400">
                    {` · ${shortcut.includes("⌘") ? "⌘" : "Ctrl"}+Shift+P gerenciar fixados`}
                  </span>
                )}
              </>
            )}
          </span>
          <span className="hidden sm:inline">Atalho: {shortcut}</span>
        </div>
      </CommandDialog>
    </>
  );
}
// Re-export for backward compatibility if any test referenced via path
export type { RecentItem };
