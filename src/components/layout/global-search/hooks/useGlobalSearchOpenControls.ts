import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";

/**
 * Escuta Cmd/Ctrl+K global (toggle) e o evento customizado
 * `hr:open-global-search` — permite que outras partes da UI (ex.: Dashboard)
 * abram o Command com pré-preenchimento de query ou intent de foco especial.
 *
 * Contrato do evento:
 *   detail?: { query?: string; focusTarget?: "input" | "first-pin" }
 */
export function useGlobalSearchOpenControls(
  setOpen: Dispatch<SetStateAction<boolean>>,
  setQuery: Dispatch<SetStateAction<string>>,
) {
  const pendingFocusRef = useRef<"first-pin" | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (
        e as CustomEvent<{ query?: string; focusTarget?: "input" | "first-pin" }>
      ).detail;
      if (detail?.query) setQuery(detail.query);
      if (detail?.focusTarget === "first-pin") {
        pendingFocusRef.current = "first-pin";
      }
      setOpen(true);
    };
    window.addEventListener("hr:open-global-search", onOpen);
    return () => window.removeEventListener("hr:open-global-search", onOpen);
  }, [setOpen, setQuery]);

  return pendingFocusRef;
}
