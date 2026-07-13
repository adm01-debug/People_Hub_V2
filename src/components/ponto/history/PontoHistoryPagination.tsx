import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalRows: number;
  onPageChange: (updater: (prev: number) => number) => void;
}

export function PontoHistoryPagination({
  currentPage,
  totalPages,
  pageSize,
  totalRows,
  onPageChange,
}: Props) {
  return (
    <div
      className="flex items-center justify-between gap-2 pt-2"
      role="navigation"
      aria-label="Paginação do histórico"
    >
      <span className="text-xs text-muted-foreground tabular-nums">
        Mostrando {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, totalRows)} de{" "}
        {totalRows}
      </span>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange((p) => Math.max(1, p - 1))}
          disabled={currentPage <= 1}
          className="h-7 px-2 text-xs"
          aria-label="Página anterior"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </Button>
        <span className="text-xs tabular-nums px-2" aria-live="polite">
          {currentPage} / {totalPages}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage >= totalPages}
          className="h-7 px-2 text-xs"
          aria-label="Próxima página"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}
