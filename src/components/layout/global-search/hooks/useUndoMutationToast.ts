import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { describeMutation, describeUndo, type usePinnedUndoStack } from "@/hooks/usePinnedUndoStack";

type UndoStack = ReturnType<typeof usePinnedUndoStack>;

/**
 * Toast efêmero acionado quando o undo stack captura uma nova mutação.
 *
 * Regras:
 * - Deduplicação por timestamp (evita toast duplo em re-renders com o mesmo tick);
 * - Mutações do tipo `clear` toastam mesmo com o dialog fechado (destrutivas) e
 *   ganham duração estendida (10s) para dar tempo suficiente de desfazer;
 * - Demais mutações só toastam com o dialog aberto;
 * - Descarta mutações "antigas" (>2s) — protege contra toast espúrio na montagem.
 */
export function useUndoMutationToast(params: {
  lastEntry: UndoStack["lastEntry"];
  open: boolean;
  undo: UndoStack["undo"];
  announce: (message: string, politeness?: "polite" | "assertive") => void;
}) {
  const { lastEntry, open, undo, announce } = params;
  const lastToastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!lastEntry) return;
    if (lastToastTsRef.current === lastEntry.timestamp) return;
    const isClear = lastEntry.kind === "clear";
    if (!isClear && !open) {
      lastToastTsRef.current = lastEntry.timestamp;
      return;
    }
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
            const total = undone.snapshot.length;
            announce(describeUndo(undone, total));
          }
        },
      },
    });
  }, [lastEntry, open, undo, announce]);
}
