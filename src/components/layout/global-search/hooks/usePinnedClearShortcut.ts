import { useEffect, useRef, useState } from "react";
import type { PinnableItem } from "../types";

/**
 * Shift+Delete/Backspace → limpa todos os fixados quando o item selecionado
 * pertence à seção "Fixados". Padrão de dupla-confirmação (undo-friendly):
 * - 1ª pressão: entra em modo "confirming" por 3s + anúncio ARIA assertivo;
 * - 2ª pressão dentro dos 3s: confirma e limpa.
 *
 * O foco no botão local "Limpar" (data-pinned-clear-button) é respeitado — não
 * roubamos a tecla quando o usuário está prestes a acionar o botão nativo.
 *
 * Também reseta o estado `confirming` quando o dialog fecha, evitando que a
 * confirmação vaze entre aberturas.
 */
export function usePinnedClearShortcut(params: {
  open: boolean;
  pinnedItems: PinnableItem[];
  clearPinned: () => void;
  announce: (message: string, politeness?: "polite" | "assertive") => void;
}) {
  const { open, pinnedItems, clearPinned, announce } = params;
  const clearConfirmRef = useRef<{ timeout: number | null }>({ timeout: null });
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (pinnedItems.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const isDelete = e.key === "Delete" || e.key === "Backspace";
      if (!isDelete) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-pinned-clear-button="true"]')) return;
      const selected = document.querySelector<HTMLElement>('[cmdk-item][data-selected="true"]');
      const value = selected?.getAttribute("data-value") ?? "";
      if (!value.startsWith("fixado ")) return;
      e.preventDefault();
      e.stopPropagation();
      if (!confirming) {
        setConfirming(true);
        announce(
          `Pressione Shift+${e.key === "Backspace" ? "Backspace" : "Delete"} novamente para confirmar a remoção de ${pinnedItems.length} fixados.`,
          "assertive",
        );
        if (clearConfirmRef.current.timeout) {
          window.clearTimeout(clearConfirmRef.current.timeout);
        }
        clearConfirmRef.current.timeout = window.setTimeout(() => {
          setConfirming(false);
          clearConfirmRef.current.timeout = null;
        }, 3000);
        return;
      }
      const n = pinnedItems.length;
      clearPinned();
      announce(`${n} favoritos removidos`);
      setConfirming(false);
      if (clearConfirmRef.current.timeout) {
        window.clearTimeout(clearConfirmRef.current.timeout);
        clearConfirmRef.current.timeout = null;
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, pinnedItems, confirming, clearPinned, announce]);

  useEffect(() => {
    if (open) return;
    setConfirming(false);
    if (clearConfirmRef.current.timeout) {
      window.clearTimeout(clearConfirmRef.current.timeout);
      clearConfirmRef.current.timeout = null;
    }
  }, [open]);

  return { confirming, dismissConfirm: () => setConfirming(false) };
}
