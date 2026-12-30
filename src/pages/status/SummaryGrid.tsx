import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { KIND_META } from "./constants";
import type { StatusKind } from "./types";

interface SummaryGridProps {
  summary: Record<StatusKind, number>;
}

export function SummaryGrid({ summary }: SummaryGridProps) {
  return (
    <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
      {(Object.keys(KIND_META) as StatusKind[]).map((kind) => {
        const meta = KIND_META[kind];
        return (
          <Card
            key={kind}
            className="shadow-card hover:shadow-md transition-all hover:-translate-y-0.5 border-l-4 border-l-transparent group"
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-overline font-bold uppercase tracking-wider text-muted-foreground">
                  {meta.label}
                </span>
                <div
                  className={cn(
                    "p-1.5 rounded-lg bg-muted/50 group-hover:bg-background transition-colors",
                    meta.iconClass,
                  )}
                >
                  <meta.Icon className="h-4 w-4" aria-hidden />
                </div>
              </div>
              <p className="text-3xl font-bold tracking-tight tabular-nums">{summary[kind]}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
