import { parseLocalDate } from "@/lib/dates";

export type Category = "all" | "feedback" | "oneonone" | "evaluation" | "other";
export type DateRange = "7d" | "30d" | "90d" | "custom" | "all";
export type SortOrder = "newest" | "oldest";

export const STORAGE_KEY = "notificacoes:filters:v1";
export const VALID_CATEGORIES: Category[] = ["all", "feedback", "oneonone", "evaluation", "other"];
export const VALID_RANGES: DateRange[] = ["7d", "30d", "90d", "custom", "all"];
export const VALID_SORTS: SortOrder[] = ["newest", "oldest"];
export const MAX_QUERY_LENGTH = 200;

export type PersistedFilters = {
  category: Category;
  unreadOnly: boolean;
  dateRange: DateRange;
  customFrom: string | null;
  customTo: string | null;
  query: string;
  sort: SortOrder;
  audit: boolean;
};

export const DEFAULT_FILTERS: PersistedFilters = {
  category: "all",
  unreadOnly: false,
  dateRange: "all",
  customFrom: null,
  customTo: null,
  query: "",
  sort: "newest",
  audit: false,
};

export const sanitizeQuery = (v: unknown): string =>
  typeof v === "string" ? v.slice(0, MAX_QUERY_LENGTH) : "";

export const isValidDateString = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && parseLocalDate(v) !== null;
