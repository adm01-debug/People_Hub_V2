/**
 * Helpers centralizados para anúncios de reordenação de favoritos via LiveAnnouncer.
 *
 * Garante mensagens consistentes em PT-BR para os três caminhos de reordenação:
 *  1. Atalhos Alt+setas / Alt+Home / Alt+End (no Cmd+K, em GlobalSearch).
 *  2. Botões inline ↑/↓ (PinnedReorderControls).
 *  3. Drag-and-drop via dnd-kit (mouse ou KeyboardSensor).
 */
import type { AnnounceFn } from "@/components/a11y/live-announcer-context";

export function announceReorderResult(
  announce: AnnounceFn,
  label: string,
  newIndex: number,
  total: number,
  oldIndex?: number,
): void {
  const from =
    typeof oldIndex === "number" && oldIndex !== newIndex
      ? ` da posição ${oldIndex + 1}`
      : "";
  announce(`${label} movido${from} para posição ${newIndex + 1} de ${total}.`, "polite");
}

export function announceReorderNoOp(
  announce: AnnounceFn,
  label: string,
  edge: "first" | "last",
): void {
  const where = edge === "first" ? "primeira" : "última";
  announce(`${label} já está na ${where} posição.`, "polite");
}
