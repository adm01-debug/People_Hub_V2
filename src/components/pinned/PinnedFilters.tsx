import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RecentKind } from "@/hooks/useRecentSearches";

export type FilterKind = RecentKind | "all";

interface PinnedFiltersProps {
  active: FilterKind;
  onChange: (kind: FilterKind) => void;
  counts: Record<FilterKind, number>;
}

const FILTERS: { key: FilterKind; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "profile", label: "Pessoas" },
  { key: "objective", label: "Objetivos" },
  { key: "feedback", label: "Feedbacks" },
  { key: "training", label: "Treinos" },
  { key: "command", label: "Comandos" },
];

export function PinnedFilters({ active, onChange, counts }: PinnedFiltersProps) {
  return (
    <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">
      {FILTERS.map((f) => {
        const isActive = active === f.key;
        const count = counts[f.key] ?? 0;
        return (
          <Button
            key={f.key}
            type="button"
            variant={isActive ? "default" : "outline"}
            size="sm"
            onClick={() => onChange(f.key)}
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
              {count}
            </Badge>
          </Button>
        );
      })}
    </div>
  );
}
