import { ScanSearch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Category, DateRange, SortOrder } from "../types";

interface Props {
  filteredCount: number;
  totalCount: number;
  rangeCount: number;
  unreadCountInScope: number;
  normalizedQuery: string;
  query: string;
  category: Category;
  unreadOnly: boolean;
  dateRange: DateRange;
  customFrom: string | null;
  customTo: string | null;
  sort: SortOrder;
}

export function AuditPanel({
  filteredCount,
  totalCount,
  rangeCount,
  unreadCountInScope,
  normalizedQuery,
  query,
  category,
  unreadOnly,
  dateRange,
  customFrom,
  customTo,
  sort,
}: Props) {
  const rangeLabel =
    dateRange === "all"
      ? "todo período"
      : dateRange === "custom"
        ? `${customFrom ?? "—"} → ${customTo ?? "—"}`
        : dateRange === "7d"
          ? "últimos 7 dias"
          : dateRange === "30d"
            ? "últimos 30 dias"
            : "últimos 90 dias";

  return (
    <div
      className="rounded-md border border-dashed border-border bg-muted/40 p-3 text-xs"
      role="region"
      aria-label="Modo de auditoria — critérios ativos"
      data-testid="audit-panel"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
          Critérios ativos
        </span>
        <span className="tabular-nums text-muted-foreground">
          {filteredCount} de {totalCount} {totalCount === 1 ? "item" : "itens"}
          {" · "}
          {rangeCount} no período
          {" · "}
          {unreadCountInScope} não lidas no escopo
        </span>
      </div>
      <ul className="flex flex-wrap gap-1.5" aria-label="Lista de critérios">
        <li>
          <Badge variant="outline" className="font-normal">
            <span className="text-muted-foreground mr-1">busca:</span>
            <span className="text-foreground">{normalizedQuery ? `"${query.trim()}"` : "—"}</span>
          </Badge>
        </li>
        <li>
          <Badge variant="outline" className="font-normal">
            <span className="text-muted-foreground mr-1">categoria:</span>
            <span className="text-foreground">
              {category === "all" ? "todas" : category === "oneonone" ? "1:1" : category}
            </span>
          </Badge>
        </li>
        <li>
          <Badge variant="outline" className="font-normal">
            <span className="text-muted-foreground mr-1">apenas não lidas:</span>
            <span className="text-foreground">{unreadOnly ? "sim" : "não"}</span>
          </Badge>
        </li>
        <li>
          <Badge variant="outline" className="font-normal">
            <span className="text-muted-foreground mr-1">intervalo:</span>
            <span className="text-foreground">{rangeLabel}</span>
          </Badge>
        </li>
        <li>
          <Badge variant="outline" className="font-normal">
            <span className="text-muted-foreground mr-1">ordenação:</span>
            <span className="text-foreground">
              {sort === "newest" ? "mais recentes" : "mais antigas"}
            </span>
          </Badge>
        </li>
      </ul>
    </div>
  );
}
