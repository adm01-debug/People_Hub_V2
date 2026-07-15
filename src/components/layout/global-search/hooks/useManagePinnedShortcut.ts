import { useEffect } from "react";

/**
 * Cmd/Ctrl+Shift+P → chama `onManage`, mas SOMENTE quando o usuário atingiu o
 * limite de fixados. Fora do limite, o atalho fica dormente para não capturar
 * combinação usada por outros contextos do browser.
 */
export function useManagePinnedShortcut(params: {
  open: boolean;
  atLimit: boolean;
  onManage: () => void;
}) {
  const { open, atLimit, onManage } = params;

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
      onManage();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, atLimit, onManage]);
}
