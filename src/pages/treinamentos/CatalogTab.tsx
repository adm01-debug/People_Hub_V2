import { useMemo } from "react";
import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/ui/skeletons";
import { parseLocalDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import { CATALOG_EMPTY_MSG, CATALOG_FILTERS, filterByDue } from "./helpers";
import type { CatalogFilter } from "./types";
import { TrainingsList, type TrainingsListActions } from "./TrainingsList";

interface Props extends TrainingsListActions {
  loading: boolean;
  trainings: TrainingWithEnrollment[];
  filter: CatalogFilter;
  setFilter: (f: CatalogFilter) => void;
}

export function CatalogTab({ loading, trainings, filter, setFilter, ...actions }: Props) {
  const counts = useMemo(
    () => ({
      all: trainings.length,
      overdue: filterByDue(trainings, "overdue").length,
      soon: filterByDue(trainings, "soon").length,
      no_due: filterByDue(trainings, "no_due").length,
    }),
    [trainings],
  );

  const filtered = useMemo(() => {
    const list = filterByDue(trainings, filter);
    if (filter === "all" || filter === "no_due") return list;
    return [...list].sort((a, b) => {
      const da = parseLocalDate(a.due_date)?.getTime() ?? Number.POSITIVE_INFINITY;
      const db = parseLocalDate(b.due_date)?.getTime() ?? Number.POSITIVE_INFINITY;
      return da - db;
    });
  }, [trainings, filter]);

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Filtrar catálogo por prazo" className="flex flex-wrap gap-2">
        {CATALOG_FILTERS.map((f) => {
          const isActive = filter === f.key;
          return (
            <Button
              key={f.key}
              type="button"
              variant={isActive ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f.key)}
              className={cn("h-8 gap-1.5", isActive && "shadow-glow")}
              aria-pressed={isActive}
            >
              {f.label}
              <Badge
                variant="secondary"
                className={cn(
                  "h-5 px-1.5 text-overline",
                  isActive && "bg-primary-foreground/20 text-primary-foreground",
                )}
              >
                {counts[f.key]}
              </Badge>
            </Button>
          );
        })}
      </div>
      {loading ? (
        <ListSkeleton count={6} columns={3} />
      ) : (
        <TrainingsList
          list={filtered}
          emptyMsg={CATALOG_EMPTY_MSG[filter]}
          emptyIcon={BookOpen}
          {...actions}
        />
      )}
    </div>
  );
}
