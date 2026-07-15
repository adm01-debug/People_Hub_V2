import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { ClearFiltersAction } from "@/components/filters/ClearFiltersAction";
import type { RateLimitHitsPeriod } from "@/hooks/useRateLimitHits";
import {
  PERIOD_OPTIONS,
  SORT_OPTIONS,
  type RLFilters,
  type SortKey,
} from "./constants";

interface Props {
  searchInput: string;
  onSearchChange: (v: string) => void;
  period: RateLimitHitsPeriod;
  onPeriodChange: (v: RateLimitHitsPeriod) => void;
  type: string;
  onTypeChange: (v: string) => void;
  typeOptions: { value: string; label: string }[];
  sort: SortKey;
  onSortChange: (v: SortKey) => void;
  hasFilters: boolean;
  rlFilters: RLFilters;
  describeRL: (v: RLFilters) => { label: string; value: string }[];
  onClearFilters: () => void;
  onRestore: (snapshot: RLFilters) => void;
}

export function RateLimitFiltersBar(props: Props) {
  const {
    searchInput, onSearchChange, period, onPeriodChange, type, onTypeChange,
    typeOptions, sort, onSortChange, hasFilters, rlFilters, describeRL,
    onClearFilters, onRestore,
  } = props;

  return (
    <div
      role="search"
      aria-label="Filtros de hits de rate limit"
      className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center"
    >
      <div className="relative flex-1 min-w-[200px]">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por nome ou email…"
          aria-label="Buscar por nome ou email"
          className="pl-9"
        />
      </div>
      <div className="sm:w-48">
        <NativeSelect
          value={period}
          onValueChange={(v) => onPeriodChange(v as RateLimitHitsPeriod)}
          aria-label="Filtrar por período"
          options={PERIOD_OPTIONS}
        />
      </div>
      <div className="sm:w-56">
        <NativeSelect
          value={type}
          onValueChange={onTypeChange}
          aria-label="Filtrar por tipo de notificação"
          options={typeOptions}
        />
      </div>
      <div className="sm:w-44">
        <NativeSelect
          value={sort}
          onValueChange={(v) => onSortChange(v as SortKey)}
          aria-label="Ordenar por"
          options={SORT_OPTIONS}
        />
      </div>
      {hasFilters && (
        <ClearFiltersAction
          current={rlFilters}
          describe={describeRL}
          onClear={onClearFilters}
          onRestore={onRestore}
          hasActiveFilters={hasFilters}
          className="shrink-0"
          clearedStorageKeys={["view-prefs:rate-limit-hits:filters"]}
        />
      )}
    </div>
  );
}
