import { NativeSelect } from "@/components/ui/native-select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  buildPageList,
  PAGE_SIZE_OPTIONS,
  VALID_PAGE_SIZES,
  type PageSize,
} from "./constants";

interface Props {
  page: number;
  totalPages: number;
  totalCount: number;
  pageSize: PageSize;
  setPage: (n: number) => void;
  onPageSizeChange: (v: string) => void;
  showPagination: boolean;
}

export function RateLimitPagination({
  page, totalPages, totalCount, pageSize, setPage, onPageSizeChange, showPagination,
}: Props) {
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);
  const pageList = buildPageList(page, totalPages);

  return (
    <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="w-40">
          <NativeSelect
            value={String(pageSize)}
            onValueChange={onPageSizeChange}
            aria-label="Itens por página"
            options={PAGE_SIZE_OPTIONS}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Mostrando <span className="font-medium text-foreground">{rangeStart}</span>–
          <span className="font-medium text-foreground">{rangeEnd}</span> de{" "}
          <span className="font-medium text-foreground">{totalCount}</span>
        </p>
      </div>
      {showPagination && (
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(ev) => {
                  ev.preventDefault();
                  if (page > 1) setPage(page - 1);
                }}
                aria-disabled={page === 1}
                className={page === 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            {pageList.map((p, idx) =>
              p === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${idx}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={p}>
                  <PaginationLink
                    href="#"
                    isActive={p === page}
                    onClick={(ev) => {
                      ev.preventDefault();
                      setPage(p);
                    }}
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(ev) => {
                  ev.preventDefault();
                  if (page < totalPages) setPage(page + 1);
                }}
                aria-disabled={page === totalPages}
                className={page === totalPages ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}

export { VALID_PAGE_SIZES };
