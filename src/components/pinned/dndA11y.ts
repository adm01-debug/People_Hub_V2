import type { Announcements, ScreenReaderInstructions } from "@dnd-kit/core";
import type { AnnounceFn } from "@/components/a11y/live-announcer-context";
import type { RecentItem, RecentKind } from "@/hooks/useRecentSearches";
import { announceReorderResult } from "./pinnedReorderAnnounce";

export const pinnedScreenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    "Para reordenar um item, pressione Tab até o controle de arrasto, depois Espaço ou Enter para selecioná-lo. Use as setas para cima e para baixo para movê-lo. Pressione Espaço novamente para confirmar a nova posição, ou Escape para cancelar. Como atalho, com um item fixado selecionado, use Alt+seta para cima ou para baixo, ou Alt+Home / Alt+End.",
};

function findIndex(items: RecentItem[], id: string | number | undefined): number {
  if (id == null) return -1;
  const sid = String(id);
  return items.findIndex((it) => `${it.kind}:${it.id}` === sid);
}

function labelFor(items: RecentItem[], id: string | number | undefined): string {
  const idx = findIndex(items, id);
  return idx >= 0 ? items[idx].label : "item";
}

/**
 * Build PT-BR DnD announcements wired into the global LiveAnnouncer.
 * Returns both the @dnd-kit Announcements object (for its internal aria-live)
 * and side-effects via `announce()` to our app-wide live regions.
 */
export function buildPinnedDndAnnouncements(
  items: RecentItem[],
  announce: AnnounceFn,
): Announcements {
  return {
    onDragStart({ active }) {
      const idx = findIndex(items, active.id);
      const label = idx >= 0 ? items[idx].label : "item";
      const pos = idx >= 0 ? idx + 1 : 1;
      const msg = `Pegou ${label}. Posição atual ${pos} de ${items.length}. Use as setas para mover, espaço para soltar, escape para cancelar.`;
      announce(msg, "polite");
      return msg;
    },
    onDragOver({ active, over }) {
      if (!over) return;
      const overIdx = findIndex(items, over.id);
      if (overIdx < 0) return;
      const label = labelFor(items, active.id);
      const msg = `${label} movido para posição ${overIdx + 1} de ${items.length}.`;
      announce(msg, "polite");
      return msg;
    },
    onDragEnd({ active, over }) {
      const label = labelFor(items, active.id);
      const fromIdx = findIndex(items, active.id);
      if (!over || active.id === over.id) {
        const msg = `${label} solto na posição original.`;
        announce(msg, "polite");
        return msg;
      }
      const overIdx = findIndex(items, over.id);
      const pos = overIdx >= 0 ? overIdx : 0;
      // Centraliza o formato via helper compartilhado.
      announceReorderResult(announce, label, pos, items.length, fromIdx >= 0 ? fromIdx : undefined);
      return `${label} movido para posição ${pos + 1} de ${items.length}.`;
    },
    onDragCancel({ active }) {
      const idx = findIndex(items, active.id);
      const label = idx >= 0 ? items[idx].label : "item";
      const pos = idx >= 0 ? idx + 1 : 1;
      const msg = `Reordenação cancelada. ${label} permanece na posição ${pos}.`;
      announce(msg, "assertive");
      return msg;
    },
  };
}

// Re-export type for consumers
export type { RecentKind };
