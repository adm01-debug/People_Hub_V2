import { useEffect } from "react";
import type { RecentKind } from "@/hooks/useRecentSearches";
import type { PinnableItem } from "../types";
import {
  announceReorderNoOp,
  announceReorderResult,
} from "@/components/pinned/pinnedReorderAnnounce";

/**
 * Alt + ↑ / ↓ / Home / End reordena o item fixado atualmente selecionado dentro
 * do Cmd+K. Só aceita quando o item selecionado tem `data-value` prefixado por
 * "fixado " (definido em `PinnedSection`).
 *
 * Emite anúncios ARIA distintos para o caso no-op (usuário já está no topo/fim)
 * e para a reordenação bem-sucedida — cobrindo cegos que dependem de feedback
 * imediato para saber se a ação surtiu efeito.
 */
export function usePinnedReorderShortcut(params: {
  open: boolean;
  pinnedItems: PinnableItem[];
  reorder: (fromId: string, fromKind: RecentKind, toId: string, toKind: RecentKind) => void;
  announce: (message: string, politeness?: "polite" | "assertive") => void;
}) {
  const { open, pinnedItems, reorder, announce } = params;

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
}
