export const ACTION_META: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  role_granted: { label: "Papel concedido", variant: "default" },
  role_revoked: { label: "Papel revogado", variant: "destructive" },
  feedback_deleted: { label: "Feedback excluído", variant: "destructive" },
  profile_updated_by_other: { label: "Perfil editado por outro", variant: "secondary" },
  objective_created: { label: "Objetivo criado", variant: "default" },
  objective_updated: { label: "Objetivo atualizado", variant: "secondary" },
  objective_deleted: { label: "Objetivo excluído", variant: "destructive" },
};

export const ACTION_OPTIONS = [
  { value: "all", label: "Todas as ações" },
  ...Object.entries(ACTION_META).map(([value, meta]) => ({ value, label: meta.label })),
];

export const TARGET_TABLE_OPTIONS = [
  { value: "all", label: "Todas as tabelas" },
  { value: "user_roles", label: "user_roles — Papéis" },
  { value: "feedbacks", label: "feedbacks — Feedbacks" },
  { value: "profiles", label: "profiles — Perfis" },
  { value: "objectives", label: "objectives — Objetivos/OKRs" },
];

export const STORAGE_KEY = "audit-log:filters:v1";

export type PersistedFilters = {
  actionFilter: string;
  actorEmail: string;
  targetUserId: string;
  targetTable: string;
  targetIdSearch: string;
  dateFrom: string | null;
  dateTo: string | null;
};

export const DEFAULT_FILTERS: PersistedFilters = {
  actionFilter: "all",
  actorEmail: "",
  targetUserId: "",
  targetTable: "all",
  targetIdSearch: "",
  dateFrom: null,
  dateTo: null,
};

const isStr = (v: unknown): v is string => typeof v === "string";
const isStrOrNull = (v: unknown): v is string | null => v === null || typeof v === "string";

export function sanitizeFilters(raw: unknown): PersistedFilters {
  if (!raw || typeof raw !== "object") return DEFAULT_FILTERS;
  const r = raw as Partial<PersistedFilters>;
  return {
    actionFilter: isStr(r.actionFilter) ? r.actionFilter : DEFAULT_FILTERS.actionFilter,
    actorEmail: isStr(r.actorEmail) ? r.actorEmail : DEFAULT_FILTERS.actorEmail,
    targetUserId: isStr(r.targetUserId) ? r.targetUserId : DEFAULT_FILTERS.targetUserId,
    targetTable: isStr(r.targetTable) ? r.targetTable : DEFAULT_FILTERS.targetTable,
    targetIdSearch: isStr(r.targetIdSearch) ? r.targetIdSearch : DEFAULT_FILTERS.targetIdSearch,
    dateFrom: isStrOrNull(r.dateFrom) ? r.dateFrom : DEFAULT_FILTERS.dateFrom,
    dateTo: isStrOrNull(r.dateTo) ? r.dateTo : DEFAULT_FILTERS.dateTo,
  };
}

export function loadPersistedFilters(): PersistedFilters {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FILTERS;
    return sanitizeFilters(JSON.parse(raw));
  } catch {
    return DEFAULT_FILTERS;
  }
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
