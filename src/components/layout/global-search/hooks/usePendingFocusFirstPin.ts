import { useEffect, type MutableRefObject } from "react";

/**
 * Após o dialog abrir via `hr:open-global-search` com `focusTarget: "first-pin"`,
 * este hook aguarda 2 rAFs (garantindo que cmdk terminou de calcular o layout
 * e renderizar itens) e move o foco para o primeiro botão de pin visível.
 * Também emite anúncio ARIA descrevendo a próxima ação disponível.
 */
export function usePendingFocusFirstPin(params: {
  open: boolean;
  loading: boolean;
  data: unknown;
  pendingFocusRef: MutableRefObject<"first-pin" | null>;
  announce: (message: string, politeness?: "polite" | "assertive") => void;
}) {
  const { open, loading, data, pendingFocusRef, announce } = params;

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
  }, [open, loading, data, announce, pendingFocusRef]);
}
