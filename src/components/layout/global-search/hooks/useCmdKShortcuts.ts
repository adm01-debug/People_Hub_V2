import { useEffect } from "react";
import { describeUndo, type usePinnedUndoStack } from "@/hooks/usePinnedUndoStack";
import { normalizeValue } from "../buildPinnableMap";
import type { PinnableItem } from "../types";

type UndoStack = ReturnType<typeof usePinnedUndoStack>;

/**
 * Registra os atalhos de teclado ativos DENTRO do Cmd+K:
 *
 * - `Cmd/Ctrl+Z`   → desfaz a última mutação de fixados (só se o input estiver vazio);
 * - `Cmd/Ctrl+D` e `Alt+P` → alterna fixar/desafixar o item selecionado (data-value);
 *
 * Todos são listeners globais (captura) escopados por `open`, e removidos ao fechar.
 */
export function useCmdKShortcuts(params: {
  open: boolean;
  query: string;
  canUndo: boolean;
  undo: UndoStack["undo"];
  announce: (message: string, politeness?: "polite" | "assertive") => void;
  pinnableMap: Map<string, PinnableItem>;
  togglePinItem: (item: PinnableItem) => void;
}) {
  const { open, query, canUndo, undo, announce, pinnableMap, togglePinItem } = params;

  // Cmd/Ctrl+Z → undo (input vazio).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.shiftKey || e.altKey) return;
      if (e.key.toLowerCase() !== "z") return;
      if (query.trim().length > 0) return;
      if (!canUndo) return;
      e.preventDefault();
      e.stopPropagation();
      const undone = undo();
      if (undone) {
        announce(describeUndo(undone, undone.snapshot.length));
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, query, canUndo, undo, announce]);

  // Cmd/Ctrl+D e Alt+P → toggle pin no item selecionado.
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
  }, [open, pinnableMap, togglePinItem]);
}
