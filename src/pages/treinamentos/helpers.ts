import { parseLocalDate } from "@/lib/dates";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import type { CatalogFilter } from "./types";

export function filterByDue(
  list: TrainingWithEnrollment[],
  filter: CatalogFilter,
): TrainingWithEnrollment[] {
  if (filter === "all") return list;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const in7 = new Date(today);
  in7.setDate(in7.getDate() + 7);
  return list.filter((t) => {
    const isCompleted = t.enrollment?.status === "completed";
    const dd = parseLocalDate(t.due_date);
    if (filter === "no_due") return !dd;
    if (!dd || isCompleted) return false;
    if (filter === "overdue") return dd.getTime() < today.getTime();
    if (filter === "soon")
      return dd.getTime() >= today.getTime() && dd.getTime() <= in7.getTime();
    return true;
  });
}

export const CATALOG_EMPTY_MSG: Record<CatalogFilter, string> = {
  all: "Nenhum curso disponível ainda.",
  overdue: "Nenhum curso vencido. 🎉",
  soon: "Nenhum curso com prazo nos próximos 7 dias.",
  no_due: "Todos os cursos têm prazo definido.",
};

export const CATALOG_FILTERS: { key: CatalogFilter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "overdue", label: "Vencidos" },
  { key: "soon", label: "Próximos do prazo" },
  { key: "no_due", label: "Sem prazo" },
];
