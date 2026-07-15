import type { FilterKind } from "@/components/pinned/PinnedFilters";

export const PAGE_SIZE = 5;

export const FILTER_LABEL: Record<FilterKind, string> = {
  all: "Todos",
  profile: "Pessoas",
  objective: "Objetivos",
  feedback: "Feedbacks",
  training: "Treinos",
  command: "Comandos",
};

/**
 * Constrói a lista compacta de páginas para paginação (com ellipsis).
 * Ex.: current=5, total=10 => [1, "ellipsis", 4, 5, 6, "ellipsis", 10].
 */
export function buildPageNumbers(
  current: number,
  total: number,
): (number | "ellipsis")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}
