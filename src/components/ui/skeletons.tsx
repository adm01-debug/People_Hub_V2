import { forwardRef } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Standard card skeleton — matches header + body rhythm of CardHeader/CardContent.
 */
export const CardSkeleton = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...rest }, ref) => (
    <Card ref={ref} className={cn("overflow-hidden", className)} {...rest}>
      <CardHeader className="space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-6 w-2/3" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </CardContent>
    </Card>
  ),
);
CardSkeleton.displayName = "CardSkeleton";

interface ListSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  count?: number;
  columns?: 1 | 2 | 3 | 4;
}

/**
 * Renders N CardSkeletons in a responsive grid.
 */
export const ListSkeleton = forwardRef<HTMLDivElement, ListSkeletonProps>(
  ({ count = 4, columns = 4, className, ...rest }, ref) => {
    const gridCols: Record<number, string> = {
      1: "grid-cols-1",
      2: "grid-cols-1 sm:grid-cols-2",
      3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
      4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
    };
    return (
      <div
        ref={ref}
        role="status"
        aria-label="Carregando conteúdo"
        aria-live="polite"
        className={cn("grid gap-4", gridCols[columns], className)}
        {...rest}
      >
        {Array.from({ length: count }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  },
);
ListSkeleton.displayName = "ListSkeleton";

/**
 * Compact KPI tile skeleton — used at the top of dashboards.
 */
export const KPISkeleton = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...rest }, ref) => (
    <Card ref={ref} className={cn("", className)} {...rest}>
      <CardContent className="p-4 space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-3 w-20" />
      </CardContent>
    </Card>
  ),
);
KPISkeleton.displayName = "KPISkeleton";
