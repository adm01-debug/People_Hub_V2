import type { RateLimitHitsPeriod, RateLimitHitsSortBy, RateLimitHitsSortDir } from "@/hooks/useRateLimitHits";

export const PERIOD_OPTIONS: { value: RateLimitHitsPeriod; label: string }[] = [
  { value: "all", label: "Todos os períodos" },
  { value: "1h", label: "Última 1 hora" },
  { value: "today", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
];

export const VALID_PERIODS: RateLimitHitsPeriod[] = ["all", "1h", "today", "7d", "30d"];

export type SortKey = "recent" | "oldest" | "most_hits" | "least_hits";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "oldest", label: "Mais antigos" },
  { value: "most_hits", label: "Mais hits" },
  { value: "least_hits", label: "Menos hits" },
];

export function sortKeyToParams(key: SortKey): {
  sortBy: RateLimitHitsSortBy;
  sortDir: RateLimitHitsSortDir;
} {
  switch (key) {
    case "oldest":
      return { sortBy: "created_at", sortDir: "asc" };
    case "most_hits":
      return { sortBy: "hit_count", sortDir: "desc" };
    case "least_hits":
      return { sortBy: "hit_count", sortDir: "asc" };
    case "recent":
    default:
      return { sortBy: "created_at", sortDir: "desc" };
  }
}

export function isValidIsoDate(value: string): boolean {
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

export const VALID_PAGE_SIZES = [25, 50, 100] as const;
export type PageSize = (typeof VALID_PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 25;

export const PAGE_SIZE_OPTIONS = VALID_PAGE_SIZES.map((n) => ({
  value: String(n),
  label: `${n} por página`,
}));

export type RLFilters = {
  searchInput: string;
  period: RateLimitHitsPeriod;
  type: string;
  sinceOverride: string | null;
};

export const RL_DEFAULTS: RLFilters = {
  searchInput: "",
  period: "all",
  type: "all",
  sinceOverride: null,
};

export function validateRLFilters(raw: unknown): RLFilters | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const periodOk = (VALID_PERIODS as string[]).includes(r.period as string)
    ? (r.period as RateLimitHitsPeriod)
    : "all";
  return {
    searchInput: typeof r.searchInput === "string" ? r.searchInput : "",
    period: periodOk,
    type: typeof r.type === "string" ? r.type : "all",
    sinceOverride: typeof r.sinceOverride === "string" ? r.sinceOverride : null,
  };
}

export function buildPageList(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 2);
  const end = Math.min(total - 1, current + 2);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}
