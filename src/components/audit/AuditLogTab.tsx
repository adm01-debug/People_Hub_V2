import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Shield, RefreshCw, Eye, X, AlertTriangle } from "lucide-react";
import { startOfDay, endOfDay, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { useSecurityAuditLog, type SecurityAuditEntry } from "@/hooks/useSecurityAuditLog";
import { diffAuditPayload, formatAuditValue, isKnownLabel, type AuditChange } from "@/lib/auditDiff";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useViewPreferences } from "@/hooks/useViewPreferences";
import { ClearFiltersAction } from "@/components/filters/ClearFiltersAction";
import { cn } from "@/lib/utils";

const ACTION_META: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  role_granted: { label: "Papel concedido", variant: "default" },
  role_revoked: { label: "Papel revogado", variant: "destructive" },
  feedback_deleted: { label: "Feedback excluído", variant: "destructive" },
  profile_updated_by_other: { label: "Perfil editado por outro", variant: "secondary" },
};

const ACTION_OPTIONS = [
  { value: "all", label: "Todas as ações" },
  ...Object.entries(ACTION_META).map(([value, meta]) => ({ value, label: meta.label })),
];

const TARGET_TABLE_OPTIONS = [
  { value: "all", label: "Todas as tabelas" },
  { value: "user_roles", label: "user_roles — Papéis" },
  { value: "feedbacks", label: "feedbacks — Feedbacks" },
  { value: "profiles", label: "profiles — Perfis" },
];

function actionBadge(action: string) {
  const meta = ACTION_META[action] ?? { label: action, variant: "outline" as const };
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

function PersonCell({
  uuid,
  name,
  email,
  fallbackLabel,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
  fallbackLabel?: string;
}) {
  if (!uuid) {
    return <span className="text-xs text-muted-foreground">{fallbackLabel ?? "—"}</span>;
  }
  if (!name && !email) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="text-xs font-mono text-muted-foreground cursor-help">{uuid.slice(0, 8)}…</span>
        </TooltipTrigger>
        <TooltipContent>
          <span className="font-mono text-xs">{uuid}</span>
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex flex-col leading-tight cursor-help">
          <span className="text-sm font-medium">{name ?? "—"}</span>
          {email && <span className="text-xs text-muted-foreground">{email}</span>}
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <span className="font-mono text-xs">{uuid}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function PersonBlock({
  uuid,
  name,
  email,
}: {
  uuid: string | null;
  name: string | null;
  email: string | null;
}) {
  if (!uuid && !name && !email) {
    return <p className="text-sm text-muted-foreground">—</p>;
  }
  return (
    <div className="space-y-0.5">
      <p className="text-sm font-medium">{name ?? "—"}</p>
      {email && <p className="text-xs text-muted-foreground break-all">{email}</p>}
      {uuid && <p className="text-[11px] font-mono text-muted-foreground break-all">{uuid}</p>}
    </div>
  );
}

function ChangeRow({ change }: { change: AuditChange }) {
  const labelEl = isKnownLabel(change.key) ? (
    <span className="font-medium">{change.label}</span>
  ) : (
    <span className="font-mono text-xs">{change.label}</span>
  );

  if (change.kind === "added") {
    return (
      <li className="flex items-start gap-2">
        <Badge variant="default" className="shrink-0">
          +
        </Badge>
        <div className="min-w-0 flex-1">
          {labelEl}: <code className="text-xs break-all">{formatAuditValue(change.newValue)}</code>
        </div>
      </li>
    );
  }
  if (change.kind === "removed") {
    return (
      <li className="flex items-start gap-2">
        <Badge variant="destructive" className="shrink-0">
          −
        </Badge>
        <div className="min-w-0 flex-1">
          {labelEl}: <code className="text-xs break-all">{formatAuditValue(change.oldValue)}</code>
        </div>
      </li>
    );
  }
  return (
    <li className="flex items-start gap-2">
      <Badge variant="secondary" className="shrink-0">
        ~
      </Badge>
      <div className="min-w-0 flex-1">
        {labelEl}:{" "}
        <code className="text-xs break-all">{formatAuditValue(change.oldValue)}</code>{" "}
        <span className="text-muted-foreground">→</span>{" "}
        <code className="text-xs break-all">{formatAuditValue(change.newValue)}</code>
      </div>
    </li>
  );
}

function ChangeSummary({ oldData, newData }: { oldData: unknown; newData: unknown }) {
  const changes = useMemo(() => diffAuditPayload(oldData, newData), [oldData, newData]);

  if (changes.length === 0) {
    return (
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">Resumo das mudanças</p>
        <p className="text-xs text-muted-foreground">
          Sem alterações de campos detectadas — veja os payloads abaixo.
        </p>
      </div>
    );
  }

  const visible = changes.slice(0, 8);
  const overflow = changes.slice(8);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-xs font-medium text-muted-foreground">Resumo das mudanças</p>
        <p className="text-xs text-muted-foreground">
          {changes.length} {changes.length === 1 ? "campo alterado" : "campos alterados"}
        </p>
      </div>
      <ul className="space-y-1.5">
        {visible.map((c) => (
          <ChangeRow key={c.key} change={c} />
        ))}
      </ul>
      {overflow.length > 0 && (
        <details className="mt-2">
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
            Ver mais ({overflow.length})
          </summary>
          <ul className="space-y-1.5 mt-2">
            {overflow.map((c) => (
              <ChangeRow key={c.key} change={c} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function buildPageList(current: number, total: number): (number | "ellipsis")[] {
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

const STORAGE_KEY = "audit-log:filters:v1";

type PersistedFilters = {
  actionFilter: string;
  actorEmail: string;
  targetUserId: string;
  targetTable: string;
  targetIdSearch: string;
  dateFrom: string | null; // ISO date string
  dateTo: string | null;
};

const DEFAULT_FILTERS: PersistedFilters = {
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

function loadPersistedFilters(): PersistedFilters {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FILTERS;
    const parsed = JSON.parse(raw) as Partial<PersistedFilters>;
    return {
      actionFilter: isStr(parsed.actionFilter) ? parsed.actionFilter : DEFAULT_FILTERS.actionFilter,
      actorEmail: isStr(parsed.actorEmail) ? parsed.actorEmail : DEFAULT_FILTERS.actorEmail,
      targetUserId: isStr(parsed.targetUserId) ? parsed.targetUserId : DEFAULT_FILTERS.targetUserId,
      targetTable: isStr(parsed.targetTable) ? parsed.targetTable : DEFAULT_FILTERS.targetTable,
      targetIdSearch: isStr(parsed.targetIdSearch) ? parsed.targetIdSearch : DEFAULT_FILTERS.targetIdSearch,
      dateFrom: isStrOrNull(parsed.dateFrom) ? parsed.dateFrom : DEFAULT_FILTERS.dateFrom,
      dateTo: isStrOrNull(parsed.dateTo) ? parsed.dateTo : DEFAULT_FILTERS.dateTo,
    };
  } catch {
    return DEFAULT_FILTERS;
  }
}

function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function AuditLogTab() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Read URL params (deep link from burst alerts)
  const urlActor = searchParams.get("actor");
  const urlFrom = searchParams.get("from");
  const urlTo = searchParams.get("to");
  const urlHighlight = searchParams.get("highlight");

  const highlightIds = useMemo(() => {
    if (!urlHighlight) return new Set<string>();
    return new Set(
      urlHighlight
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    );
  }, [urlHighlight]);

  const fromBurst = !!(urlActor || urlFrom || urlTo || urlHighlight);

  const persisted = useMemo(() => (fromBurst ? DEFAULT_FILTERS : loadPersistedFilters()), [fromBurst]);

  const validateAuditFilters = useMemo(
    () => (raw: unknown): PersistedFilters | null => {
      if (!raw || typeof raw !== "object") return null;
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
    },
    [],
  );

  const { values: cloudFilters, setValues: setCloudFilters } = useViewPreferences<PersistedFilters>(
    "audit-log:filters",
    DEFAULT_FILTERS,
    validateAuditFilters,
  );

  const [actionFilter, setActionFilter] = useState<string>(persisted.actionFilter);
  const [actorEmail, setActorEmail] = useState(urlActor ?? persisted.actorEmail);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    urlFrom ? new Date(urlFrom) : persisted.dateFrom ? new Date(persisted.dateFrom) : undefined,
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(
    urlTo ? new Date(urlTo) : persisted.dateTo ? new Date(persisted.dateTo) : undefined,
  );
  const [targetUserId, setTargetUserId] = useState(persisted.targetUserId);
  const [targetTable, setTargetTable] = useState<string>(persisted.targetTable);
  const [targetIdSearch, setTargetIdSearch] = useState(persisted.targetIdSearch);

  // Pull cross-device changes back (skip during burst deep-link).
  useEffect(() => {
    if (fromBurst) return;
    setActionFilter(cloudFilters.actionFilter);
    setActorEmail(cloudFilters.actorEmail);
    setTargetUserId(cloudFilters.targetUserId);
    setTargetTable(cloudFilters.targetTable);
    setTargetIdSearch(cloudFilters.targetIdSearch);
    setDateFrom(cloudFilters.dateFrom ? new Date(cloudFilters.dateFrom) : undefined);
    setDateTo(cloudFilters.dateTo ? new Date(cloudFilters.dateTo) : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudFilters]);

  // Push local → cloud.
  useEffect(() => {
    if (fromBurst) return;
    setCloudFilters({
      actionFilter,
      actorEmail,
      targetUserId,
      targetTable,
      targetIdSearch,
      dateFrom: dateFrom ? dateFrom.toISOString() : null,
      dateTo: dateTo ? dateTo.toISOString() : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionFilter, actorEmail, targetUserId, targetTable, targetIdSearch, dateFrom, dateTo]);

  const currentAuditFilters: PersistedFilters = {
    actionFilter,
    actorEmail,
    targetUserId,
    targetTable,
    targetIdSearch,
    dateFrom: dateFrom ? dateFrom.toISOString() : null,
    dateTo: dateTo ? dateTo.toISOString() : null,
  };

  const restoreAudit = (snap: PersistedFilters) => {
    setActionFilter(snap.actionFilter);
    setActorEmail(snap.actorEmail);
    setTargetUserId(snap.targetUserId);
    setTargetTable(snap.targetTable);
    setTargetIdSearch(snap.targetIdSearch);
    setDateFrom(snap.dateFrom ? new Date(snap.dateFrom) : undefined);
    setDateTo(snap.dateTo ? new Date(snap.dateTo) : undefined);
  };

  const describeAudit = (v: PersistedFilters) => {
    const items: { label: string; value: string }[] = [];
    if (v.actionFilter !== "all") {
      items.push({ label: "Ação", value: ACTION_META[v.actionFilter]?.label ?? v.actionFilter });
    }
    if (v.actorEmail) items.push({ label: "Email do ator", value: v.actorEmail });
    if (v.targetUserId) items.push({ label: "Usuário alvo", value: v.targetUserId });
    if (v.targetTable !== "all") items.push({ label: "Tabela alvo", value: v.targetTable });
    if (v.targetIdSearch) items.push({ label: "ID do alvo", value: v.targetIdSearch });
    if (v.dateFrom) items.push({ label: "Data inicial", value: new Date(v.dateFrom).toLocaleDateString("pt-BR") });
    if (v.dateTo) items.push({ label: "Data final", value: new Date(v.dateTo).toLocaleDateString("pt-BR") });
    return items;
  };


  // Debounce text inputs to avoid one RPC per keystroke
  const debouncedActor = useDebounced(actorEmail, 300);
  const debouncedTargetUser = useDebounced(targetUserId, 300);
  const debouncedTargetId = useDebounced(targetIdSearch, 300);

  // Hydrate initial page from URL once on mount.
  const initialPage = useMemo(() => {
    const raw = searchParams.get("auditPage");
    const n = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(n) && n >= 1 ? n : 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // For burst deep links, use raw ISO strings (don't snap to start/endOfDay)
  const dateFromIso = fromBurst && urlFrom
    ? urlFrom
    : dateFrom ? startOfDay(dateFrom).toISOString() : null;
  const dateToIso = fromBurst && urlTo
    ? urlTo
    : dateTo ? endOfDay(dateTo).toISOString() : null;

  const hookOptions = useMemo(
    () => ({
      pageSize: 25,
      action: actionFilter === "all" ? null : actionFilter,
      actorSearch: debouncedActor.trim() || null,
      targetTable: targetTable === "all" ? null : targetTable,
      targetIdSearch: debouncedTargetId.trim() || null,
      targetUserSearch: debouncedTargetUser.trim() || null,
      dateFrom: dateFromIso,
      dateTo: dateToIso,
      initialPage,
    }),
    [actionFilter, debouncedActor, targetTable, debouncedTargetId, debouncedTargetUser, dateFromIso, dateToIso, initialPage],
  );

  const { entries, loading, error, isAdmin, reload, page, pageSize, totalCount, totalPages, setPage } =
    useSecurityAuditLog(hookOptions);
  const [selected, setSelected] = useState<SecurityAuditEntry | null>(null);
  const announce = useAnnounce();

  const handleReload = () => {
    reload();
    announce("Auditoria recarregada");
  };

  // Sync page → URL (replace, no history bloat).
  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (page > 1) next.set("auditPage", String(page));
        else next.delete("auditPage");
        return next;
      },
      { replace: true },
    );
  }, [page, setSearchParams]);

  const activeFilterCount =
    (actionFilter !== "all" ? 1 : 0) +
    (actorEmail !== "" ? 1 : 0) +
    (targetUserId !== "" ? 1 : 0) +
    (targetTable !== "all" ? 1 : 0) +
    (targetIdSearch !== "" ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

  // Persist filters to localStorage (skip while a burst deep-link is active).
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (fromBurst) return;
    try {
      const payload: PersistedFilters = {
        actionFilter,
        actorEmail,
        targetUserId,
        targetTable,
        targetIdSearch,
        dateFrom: dateFrom ? dateFrom.toISOString() : null,
        dateTo: dateTo ? dateTo.toISOString() : null,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota / private mode errors
    }
  }, [fromBurst, actionFilter, actorEmail, targetUserId, targetTable, targetIdSearch, dateFrom, dateTo]);

  const clearFilters = () => {
    setActionFilter("all");
    setActorEmail("");
    setDateFrom(undefined);
    setDateTo(undefined);
    setTargetUserId("");
    setTargetTable("all");
    setTargetIdSearch("");
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    // Also clear burst-related URL params
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("actor");
        next.delete("from");
        next.delete("to");
        next.delete("highlight");
        return next;
      },
      { replace: true },
    );
  };

  // Scroll to first highlighted row on mount
  const firstHighlightRef = useRef<HTMLTableRowElement | null>(null);
  const didScrollRef = useRef(false);
  useEffect(() => {
    if (didScrollRef.current) return;
    if (highlightIds.size === 0) return;
    if (!firstHighlightRef.current) return;
    firstHighlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    didScrollRef.current = true;
  }, [highlightIds, entries]);

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Auditoria de segurança
          </CardTitle>
          <CardDescription>Apenas administradores podem visualizar este registro.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const showPagination = totalCount > pageSize;
  const rangeStart = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalCount);
  const pageList = buildPageList(page, totalPages);

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Auditoria de segurança
          </CardTitle>
          <CardDescription>
            Ações administrativas sensíveis. Registro append-only e à prova de adulteração.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleReload}
          disabled={loading}
          aria-label="Recarregar auditoria"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Recarregar
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filtros */}
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="audit-action">Ação</Label>
              <NativeSelect
                id="audit-action"
                aria-label="Filtrar por ação"
                options={ACTION_OPTIONS}
                value={actionFilter}
                onValueChange={setActionFilter}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-actor">Ator (nome ou email)</Label>
              <Input
                id="audit-actor"
                placeholder="Buscar por ator…"
                value={actorEmail}
                onChange={(e) => setActorEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-target-table">Tabela-alvo</Label>
              <NativeSelect
                id="audit-target-table"
                aria-label="Filtrar por tabela-alvo"
                options={TARGET_TABLE_OPTIONS}
                value={targetTable}
                onValueChange={setTargetTable}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-target-id">ID do registro (UUID parcial)</Label>
              <Input
                id="audit-target-id"
                placeholder="Ex.: a1b2c3d4"
                value={targetIdSearch}
                onChange={(e) => setTargetIdSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="audit-target">Usuário-alvo (nome, email ou UUID parcial)</Label>
              <Input
                id="audit-target"
                placeholder="Buscar por usuário-alvo…"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-date-from">De</Label>
              <DatePicker
                id="audit-date-from"
                aria-label="Data inicial"
                value={dateFrom}
                onChange={setDateFrom}
                placeholder="Data inicial"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="audit-date-to">Até</Label>
              <DatePicker
                id="audit-date-to"
                aria-label="Data final"
                value={dateTo}
                onChange={setDateTo}
                placeholder="Data final"
              />
            </div>
          </div>
          {hasActiveFilters && (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary">
                  {activeFilterCount} {activeFilterCount === 1 ? "filtro ativo" : "filtros ativos"}
                </Badge>
                <p className="text-xs text-muted-foreground">
                  Buscando em todo o histórico — {totalCount.toLocaleString("pt-BR")}{" "}
                  {totalCount === 1 ? "evento corresponde" : "eventos correspondem"}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                Limpar todos
              </Button>
            </div>
          )}
          {fromBurst && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 flex-wrap rounded-md border border-warning/40 bg-warning/10 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <p className="text-sm">
                  Filtrando por alerta de burst —{" "}
                  <span className="font-medium">
                    {highlightIds.size} {highlightIds.size === 1 ? "evento destacado" : "eventos destacados"}
                  </span>
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                Limpar filtros
              </Button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">Erro ao carregar: {error}</p>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={Shield}
            title={hasActiveFilters ? "Nenhum resultado para os filtros aplicados" : "Nenhum evento registrado"}
            description={
              hasActiveFilters
                ? "Ajuste ou limpe os filtros para ver mais registros."
                : "Ações administrativas sensíveis aparecerão aqui automaticamente."
            }
            cta={hasActiveFilters ? "Limpar filtros" : undefined}
            onAction={hasActiveFilters ? clearFilters : undefined}
          />
        ) : (
          <TooltipProvider delayDuration={200}>
            <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-60 cursor-wait pointer-events-none" : ""}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead className="min-w-[200px]">Ator</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Tabela</TableHead>
                    <TableHead className="min-w-[200px]">Usuário-alvo</TableHead>
                    <TableHead>Alvo (ID)</TableHead>
                    <TableHead className="w-[100px] text-right">Detalhes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((e, idx) => {
                    const isHighlighted = highlightIds.has(e.id);
                    const isFirstHighlighted =
                      isHighlighted &&
                      entries.findIndex((x) => highlightIds.has(x.id)) === idx;
                    return (
                      <TableRow
                        key={e.id}
                        ref={isFirstHighlighted ? firstHighlightRef : undefined}
                        data-highlighted={isHighlighted ? "true" : undefined}
                        role="button"
                        tabIndex={0}
                        aria-label={`Ver detalhes do evento ${e.action} em ${new Date(e.created_at).toLocaleString("pt-BR")}`}
                        onClick={() => setSelected(e)}
                        onKeyDown={(ev) => {
                          if (ev.key === "Enter" || ev.key === " ") {
                            ev.preventDefault();
                            setSelected(e);
                          }
                        }}
                        className={cn(
                          "cursor-pointer transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                          isHighlighted && "bg-warning/10 border-l-2 border-l-warning",
                        )}
                      >
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(e.created_at), { addSuffix: true, locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        <PersonCell
                          uuid={e.actor_id}
                          name={e.actor_name}
                          email={e.actor_email}
                          fallbackLabel="— (sistema)"
                        />
                      </TableCell>
                      <TableCell>{actionBadge(e.action)}</TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {e.target_table ?? "—"}
                      </TableCell>
                      <TableCell>
                        <PersonCell
                          uuid={e.target_user_id}
                          name={e.target_user_name}
                          email={e.target_user_email}
                        />
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {e.target_id ? (
                          <span title={e.target_id}>{e.target_id.slice(0, 8)}…</span>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Eye className="inline-block h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {showPagination && (
              <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Mostrando <span className="font-medium text-foreground">{rangeStart}</span>–
                  <span className="font-medium text-foreground">{rangeEnd}</span> de{" "}
                  <span className="font-medium text-foreground">{totalCount}</span>
                </p>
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
              </div>
            )}
          </TooltipProvider>
        )}
      </CardContent>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do evento</DialogTitle>
            <DialogDescription>
              {selected
                ? `${ACTION_META[selected.action]?.label ?? selected.action} • ${new Date(selected.created_at).toLocaleString("pt-BR")}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Ator</p>
                  <PersonBlock
                    uuid={selected.actor_id}
                    name={selected.actor_name}
                    email={selected.actor_email}
                  />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Usuário-alvo</p>
                  <PersonBlock
                    uuid={selected.target_user_id}
                    name={selected.target_user_name}
                    email={selected.target_user_email}
                  />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Tabela</p>
                  <p className="font-mono">{selected.target_table ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ID do registro</p>
                  <p className="font-mono break-all">{selected.target_id ?? "—"}</p>
                </div>
              </div>

              <ChangeSummary oldData={selected.old_data} newData={selected.new_data} />

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Antes</p>
                  <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                    {selected.old_data ? JSON.stringify(selected.old_data, null, 2) : "—"}
                  </pre>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Depois</p>
                  <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                    {selected.new_data ? JSON.stringify(selected.new_data, null, 2) : "—"}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
