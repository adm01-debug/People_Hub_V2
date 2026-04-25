import { type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Bell, MessageSquare, Calendar, ClipboardCheck, GraduationCap, Target, CheckCheck, Search, Mail, MailOpen, Info, ScanSearch, History } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useNotifications, type AppNotification } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useAnnounce } from "@/hooks/useAnnounce";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { parseLocalDate, toLocalDateString, formatLocalDateBR } from "@/lib/dates";

type Category = "all" | "feedback" | "oneonone" | "evaluation" | "other";
type DateRange = "7d" | "30d" | "90d" | "custom" | "all";
type SortOrder = "newest" | "oldest";

const STORAGE_KEY = "notificacoes:filters:v1";
const VALID_CATEGORIES: Category[] = ["all", "feedback", "oneonone", "evaluation", "other"];
const VALID_RANGES: DateRange[] = ["7d", "30d", "90d", "custom", "all"];
const VALID_SORTS: SortOrder[] = ["newest", "oldest"];

type PersistedFilters = {
  category: Category;
  unreadOnly: boolean;
  dateRange: DateRange;
  customFrom: string | null;
  customTo: string | null;
  query: string;
  sort: SortOrder;
  audit: boolean;
};

const DEFAULT_FILTERS: PersistedFilters = {
  category: "all",
  unreadOnly: false,
  dateRange: "all",
  customFrom: null,
  customTo: null,
  query: "",
  sort: "newest",
  audit: false,
};

const MAX_QUERY_LENGTH = 200;
const sanitizeQuery = (v: unknown): string =>
  typeof v === "string" ? v.slice(0, MAX_QUERY_LENGTH) : "";

const isValidDateString = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && parseLocalDate(v) !== null;

/**
 * Sanitiza o par (dateRange, customFrom, customTo) carregado do localStorage.
 * Casos cobertos:
 *  - JSON parseável mas com tipos errados em from/to → cai para `null` via
 *    `isValidDateString` no chamador.
 *  - dateRange === "custom" porém ambas as datas ausentes/null → mantém custom
 *    com null/null (estado "aberto", já tratado pelo filtro).
 *  - dateRange === "custom" com par inconsistente (De > Até) → descarta as
 *    datas (vira null/null) para evitar restaurar um filtro quebrado num
 *    recarregamento. O usuário verá "custom" sem datas e poderá redefinir.
 *
 * Retorna `true` se algum valor foi corrigido — usado para reescrever o
 * payload sanitizado no storage e evitar reincidência do estado corrompido.
 */
export const sanitizeCustomRange = (
  dateRange: DateRange,
  customFrom: string | null,
  customTo: string | null,
): { customFrom: string | null; customTo: string | null; corrected: boolean } => {
  if (dateRange !== "custom") {
    return { customFrom, customTo, corrected: false };
  }
  const from = parseLocalDate(customFrom);
  const to = parseLocalDate(customTo);
  if (from && to && from.getTime() > to.getTime()) {
    return { customFrom: null, customTo: null, corrected: true };
  }
  return { customFrom, customTo, corrected: false };
};

const loadFilters = (): PersistedFilters => {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FILTERS;
    const parsed = JSON.parse(raw) as Partial<PersistedFilters>;
    const dateRange = VALID_RANGES.includes(parsed.dateRange as DateRange)
      ? (parsed.dateRange as DateRange)
      : DEFAULT_FILTERS.dateRange;
    const rawFrom = isValidDateString(parsed.customFrom) ? parsed.customFrom : null;
    const rawTo = isValidDateString(parsed.customTo) ? parsed.customTo : null;
    const fromCorrupt = parsed.customFrom != null && rawFrom === null;
    const toCorrupt = parsed.customTo != null && rawTo === null;
    const { customFrom, customTo, corrected } = sanitizeCustomRange(dateRange, rawFrom, rawTo);
    const sanitized: PersistedFilters = {
      category: VALID_CATEGORIES.includes(parsed.category as Category)
        ? (parsed.category as Category)
        : DEFAULT_FILTERS.category,
      unreadOnly: typeof parsed.unreadOnly === "boolean" ? parsed.unreadOnly : DEFAULT_FILTERS.unreadOnly,
      dateRange,
      customFrom,
      customTo,
      query: sanitizeQuery(parsed.query),
      sort: VALID_SORTS.includes(parsed.sort as SortOrder)
        ? (parsed.sort as SortOrder)
        : DEFAULT_FILTERS.sort,
      audit: typeof parsed.audit === "boolean" ? parsed.audit : DEFAULT_FILTERS.audit,
    };
    // Se detectamos corrupção (datas inválidas individualmente OU par
    // inconsistente De > Até), reescrevemos o payload limpo no storage para
    // evitar reincidência em recarregamentos futuros.
    if (fromCorrupt || toCorrupt || corrected) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      } catch {
        // ignore storage errors (quota, private mode)
      }
    }
    return sanitized;
  } catch {
    // JSON inválido / envelope corrompido → remove a entry e volta para os defaults.
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return DEFAULT_FILTERS;
  }
};

const readFiltersFromParams = (
  params: URLSearchParams,
  fallback: PersistedFilters,
): PersistedFilters => {
  const catParam = params.get("cat");
  const statusParam = params.get("status");
  const rangeParam = params.get("range");
  const fromParam = params.get("from");
  const toParam = params.get("to");
  const queryParam = params.get("q");
  const sortParam = params.get("sort");
  const auditParam = params.get("audit");

  const category = VALID_CATEGORIES.includes(catParam as Category)
    ? (catParam as Category)
    : fallback.category;
  const unreadOnly = statusParam === "unread" ? true : statusParam === "all" ? false : fallback.unreadOnly;
  const dateRange = VALID_RANGES.includes(rangeParam as DateRange)
    ? (rangeParam as DateRange)
    : fallback.dateRange;
  const customFrom =
    dateRange === "custom"
      ? (isValidDateString(fromParam) ? fromParam : fallback.customFrom)
      : fallback.customFrom;
  const customTo =
    dateRange === "custom"
      ? (isValidDateString(toParam) ? toParam : fallback.customTo)
      : fallback.customTo;
  const query = queryParam !== null ? sanitizeQuery(queryParam) : fallback.query;
  const sort = VALID_SORTS.includes(sortParam as SortOrder)
    ? (sortParam as SortOrder)
    : fallback.sort;
  const audit = auditParam === "1" ? true : auditParam === "0" ? false : fallback.audit;

  return { category, unreadOnly, dateRange, customFrom, customTo, query, sort, audit };
};

export const matchesDateRange = (
  n: AppNotification,
  range: DateRange,
  customFrom: string | null,
  customTo: string | null,
) => {
  if (range === "all") return true;
  const ts = new Date(n.created_at).getTime();
  if (range === "custom") {
    const from = parseLocalDate(customFrom);
    const to = parseLocalDate(customTo);
    // Recorte inclusivo no fuso LOCAL: `from` cobre a partir das 00:00:00.000
    // e `to` cobre até 23:59:59.999, evitando excluir itens do mesmo dia que
    // foram criados após a meia-noite ou perto da virada do dia seguinte.
    if (from) {
      const start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 0, 0, 0, 0).getTime();
      if (ts < start) return false;
    }
    if (to) {
      const end = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999).getTime();
      if (ts > end) return false;
    }
    return true;
  }
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return ts >= cutoff;
};


const iconForType = (type: string) => {
  if (type.startsWith("feedback")) return MessageSquare;
  if (type.startsWith("oneonone") || type.includes("1:1") || type.startsWith("one_on_one")) return Calendar;
  if (type.startsWith("evaluation")) return ClipboardCheck;
  if (type.startsWith("training")) return GraduationCap;
  if (type.startsWith("objective")) return Target;
  return Bell;
};

const categoryOf = (type: string): Category => {
  if (type.startsWith("feedback")) return "feedback";
  if (type.startsWith("oneonone") || type.startsWith("one_on_one") || type.includes("1:1")) return "oneonone";
  if (type.startsWith("evaluation")) return "evaluation";
  return "other";
};

const matchesQuery = (n: AppNotification, q: string) => {
  if (!q) return true;
  return `${n.title} ${n.message ?? ""}`.toLowerCase().includes(q);
};

export default function Notificacoes() {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const { hasRole } = useAuth();
  const canViewHistory = hasRole("admin") || hasRole("gestor");
  const { notifications, unreadCount, loading, markAsRead, markAsUnread, markAllAsRead } = useNotifications({ limit: 200 });
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = useMemo(
    () => readFiltersFromParams(searchParams, loadFilters()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [category, setCategory] = useState<Category>(initial.category);
  const [query, setQuery] = useState(initial.query);
  const [unreadOnly, setUnreadOnly] = useState(initial.unreadOnly);
  const [dateRange, setDateRange] = useState<DateRange>(initial.dateRange);
  const [customFrom, setCustomFrom] = useState<string | null>(initial.customFrom);
  const [customTo, setCustomTo] = useState<string | null>(initial.customTo);
  const [sort, setSort] = useState<SortOrder>(initial.sort);
  const [audit, setAudit] = useState<boolean>(initial.audit);

  const lastSyncedQueryRef = useRef<string | null>(null);

  // Validação do intervalo personalizado: quando ambas as datas estão definidas
  // e De > Até, marcamos como inválido. Nesse estado:
  //   - bloqueamos a propagação de from/to para URL e localStorage;
  //   - ignoramos o recorte de data ao filtrar a lista (UI estável);
  //   - exibimos uma mensagem de erro PERSISTENTE ao lado dos seletores.
  // Não invertemos automaticamente — o usuário deve corrigir explicitamente.
  const isCustomRangeInvalid = useMemo(() => {
    if (dateRange !== "custom") return false;
    const from = parseLocalDate(customFrom);
    const to = parseLocalDate(customTo);
    return !!(from && to && from.getTime() > to.getTime());
  }, [dateRange, customFrom, customTo]);

  // Persistência local: quando o intervalo custom está inválido (De > Até),
  // gravamos `null` em from/to para evitar restaurar um estado quebrado num
  // recarregamento. O componente volta a aceitar novas datas válidas após
  // a correção do usuário.
  const persistedFrom = isCustomRangeInvalid ? null : customFrom;
  const persistedTo = isCustomRangeInvalid ? null : customTo;
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const payload: PersistedFilters = {
        category, unreadOnly, dateRange,
        customFrom: persistedFrom, customTo: persistedTo,
        query, sort, audit,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors (quota, private mode)
    }
  }, [category, unreadOnly, dateRange, persistedFrom, persistedTo, query, sort, audit]);

  // Debounce ligeiro do termo de busca para refletir na URL sem poluir histórico
  // a cada tecla; o estado em memória continua reagindo imediatamente.
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Sync state → URL. Use push for "meaningful" filter changes (categoria,
  // unreadOnly, dateRange) para que voltar/avançar do navegador restaure o
  // estado anterior. Mudanças na busca (debounced), datas customizadas e
  // ordenação continuam usando replace para não poluir o histórico.
  const prevPushKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (category !== "all") next.set("cat", category); else next.delete("cat");
    if (unreadOnly) next.set("status", "unread"); else next.delete("status");
    if (dateRange !== "all") next.set("range", dateRange); else next.delete("range");
    if (dateRange === "custom" && persistedFrom) next.set("from", persistedFrom); else next.delete("from");
    if (dateRange === "custom" && persistedTo) next.set("to", persistedTo); else next.delete("to");
    const trimmedQuery = debouncedQuery.trim();
    if (trimmedQuery) next.set("q", trimmedQuery); else next.delete("q");
    if (sort !== DEFAULT_FILTERS.sort) next.set("sort", sort); else next.delete("sort");
    if (audit) next.set("audit", "1"); else next.delete("audit");
    const nextStr = next.toString();
    if (nextStr === searchParams.toString()) return;
    if (nextStr === lastSyncedQueryRef.current) return;
    lastSyncedQueryRef.current = nextStr;
    const pushKey = `${category}|${unreadOnly ? 1 : 0}|${dateRange}`;
    const isMeaningfulChange = prevPushKeyRef.current !== null && prevPushKeyRef.current !== pushKey;
    prevPushKeyRef.current = pushKey;
    setSearchParams(next, { replace: !isMeaningfulChange });
  }, [category, unreadOnly, dateRange, persistedFrom, persistedTo, debouncedQuery, sort, audit, searchParams, setSearchParams]);

  // Sync URL → state (back/forward do navegador). Quando o usuário navega no
  // histórico, `searchParams` muda mas não veio das nossas escritas (o ref
  // guarda o último valor escrito). Re-hidratamos os filtros a partir da URL.
  useEffect(() => {
    const currentStr = searchParams.toString();
    if (currentStr === lastSyncedQueryRef.current) return;
    const fromUrl = readFiltersFromParams(searchParams, {
      category, unreadOnly, dateRange, customFrom, customTo, query, sort, audit,
    });
    if (fromUrl.category !== category) setCategory(fromUrl.category);
    if (fromUrl.unreadOnly !== unreadOnly) setUnreadOnly(fromUrl.unreadOnly);
    if (fromUrl.dateRange !== dateRange) setDateRange(fromUrl.dateRange);
    if (fromUrl.customFrom !== customFrom) setCustomFrom(fromUrl.customFrom);
    if (fromUrl.customTo !== customTo) setCustomTo(fromUrl.customTo);
    if (fromUrl.query !== query) setQuery(fromUrl.query);
    if (fromUrl.sort !== sort) setSort(fromUrl.sort);
    if (fromUrl.audit !== audit) setAudit(fromUrl.audit);
    lastSyncedQueryRef.current = currentStr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const normalizedQuery = query.trim().toLowerCase();

  // Anuncia o erro de intervalo inválido uma única vez por transição
  // válido → inválido (a mensagem visível persiste até a correção).
  const wasInvalidRef = useRef(false);
  useEffect(() => {
    if (isCustomRangeInvalid && !wasInvalidRef.current) {
      announce("Intervalo de datas inválido: a data inicial é posterior à final");
    }
    wasInvalidRef.current = isCustomRangeInvalid;
  }, [isCustomRangeInvalid, announce]);

  // Quando o intervalo está inválido, ignoramos o recorte de data ao filtrar:
  // tratamos como `all` para `from`/`to`, mantendo a lista estável até o usuário
  // corrigir as datas.
  const effectiveFrom = isCustomRangeInvalid ? null : customFrom;
  const effectiveTo = isCustomRangeInvalid ? null : customTo;

  // Category counts: apply unreadOnly + search + dateRange, ignore category
  const categoryCounts = useMemo(() => {
    const base = notifications.filter((n) => {
      if (unreadOnly && n.read) return false;
      if (!matchesDateRange(n, dateRange, effectiveFrom, effectiveTo)) return false;
      return matchesQuery(n, normalizedQuery);
    });
    return {
      all: base.length,
      feedback: base.filter((n) => categoryOf(n.type) === "feedback").length,
      oneonone: base.filter((n) => categoryOf(n.type) === "oneonone").length,
      evaluation: base.filter((n) => categoryOf(n.type) === "evaluation").length,
      other: base.filter((n) => categoryOf(n.type) === "other").length,
    };
  }, [notifications, unreadOnly, normalizedQuery, dateRange, effectiveFrom, effectiveTo]);

  // Contagem dentro do período (e demais filtros exceto categoria), respeitando
  // busca e "Apenas não lidas". Mostrada ao lado do seletor de período.
  const rangeCount = useMemo(
    () => notifications.filter(
      (n) =>
        (!unreadOnly || !n.read)
        && matchesDateRange(n, dateRange, effectiveFrom, effectiveTo)
        && matchesQuery(n, normalizedQuery),
    ).length,
    [notifications, unreadOnly, dateRange, effectiveFrom, effectiveTo, normalizedQuery],
  );

  const unreadCountInScope = useMemo(
    () => notifications.filter(
      (n) => !n.read
        && (category === "all" || categoryOf(n.type) === category)
        && matchesDateRange(n, dateRange, effectiveFrom, effectiveTo)
        && matchesQuery(n, normalizedQuery),
    ).length,
    [notifications, category, normalizedQuery, dateRange, effectiveFrom, effectiveTo],
  );

  const filtered = useMemo(() => {
    const list = notifications.filter((n) => {
      if (category !== "all" && categoryOf(n.type) !== category) return false;
      if (unreadOnly && n.read) return false;
      if (!matchesDateRange(n, dateRange, effectiveFrom, effectiveTo)) return false;
      if (!matchesQuery(n, normalizedQuery)) return false;
      return true;
    });
    // Ordenação aplicada após o filtro; backend já retorna por created_at desc,
    // então `newest` é a ordem natural; `oldest` apenas inverte.
    return sort === "oldest" ? [...list].reverse() : list;
  }, [notifications, category, unreadOnly, normalizedQuery, dateRange, effectiveFrom, effectiveTo, sort]);

  const handleClick = async (n: AppNotification) => {
    if (!n.read) await markAsRead(n.id);
    if (n.link) navigate(n.link);
  };

  const handleToggleRead = async (event: MouseEvent<HTMLButtonElement>, n: AppNotification) => {
    event.stopPropagation();
    if (n.read) {
      await markAsUnread(n.id);
      announce("Notificação marcada como não lida");
    } else {
      await markAsRead(n.id);
      announce("Notificação marcada como lida");
    }
  };

  const visibleUnread = useMemo(() => filtered.filter((n) => !n.read), [filtered]);
  const hasFiltersActive =
    category !== "all" || unreadOnly || dateRange !== "all" || normalizedQuery.length > 0;

  // Resumo curto e legível dos filtros ativos para mostrar no topo da página.
  // Reflete categoria, "Apenas não lidas", intervalo (incluindo datas custom)
  // e termo de busca — itens default são omitidos para reduzir ruído.
  const activeFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (unreadOnly) parts.push("Não lidas");
    if (category !== "all") {
      const label =
        category === "feedback" ? "Feedback"
        : category === "oneonone" ? "1:1"
        : category === "evaluation" ? "Avaliação"
        : "Outras";
      parts.push(label);
    }
    if (dateRange !== "all") {
      const rangeLabel =
        dateRange === "7d" ? "últimos 7 dias"
        : dateRange === "30d" ? "últimos 30 dias"
        : dateRange === "90d" ? "últimos 90 dias"
        : `${customFrom ?? "—"} → ${customTo ?? "—"}`;
      parts.push(rangeLabel);
    }
    if (normalizedQuery.length > 0) parts.push(`busca: "${query.trim()}"`);
    return parts.join(" + ");
  }, [unreadOnly, category, dateRange, effectiveFrom, effectiveTo, normalizedQuery, query]);

  const handleMarkVisibleAsRead = async () => {
    if (visibleUnread.length === 0) return;
    const ids = visibleUnread.map((n) => n.id);
    await Promise.all(ids.map((id) => markAsRead(id)));
    announce(
      visibleUnread.length === 1
        ? "1 notificação marcada como lida"
        : `${visibleUnread.length} notificações marcadas como lidas`,
    );
  };

  const renderCountBadge = (count: number) => {
    if (loading) {
      return (
        <Skeleton
          className="ml-1.5 h-5 w-6 rounded-full"
          aria-hidden="true"
          data-testid="unread-badge-skeleton"
        />
      );
    }
    return count > 0 ? (
      <Badge
        variant="secondary"
        className="ml-1.5 h-5 min-w-5 px-1.5 text-[10px] tabular-nums"
        aria-hidden="true"
      >
        {count}
      </Badge>
    ) : null;
  };

  const unreadOnlyDescId = "unread-only-description";
  const unreadOnlyCountText = loading
    ? "Carregando notificações…"
    : unreadOnly
      ? unreadCountInScope === 0
        ? "Nenhuma notificação não lida no escopo atual"
        : `${unreadCountInScope} ${unreadCountInScope === 1 ? "notificação não lida" : "notificações não lidas"} no escopo atual`
      : "Filtro desativado — mostrando todas as notificações";

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Notificações</h1>
            {loading ? (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Skeleton className="h-4 w-24" aria-hidden="true" />
                <span className="sr-only">Carregando notificações…</span>
              </span>
            ) : (
              <p className="text-sm text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} não lida(s)` : "Tudo em dia"}
              </p>
            )}
            {!loading && hasFiltersActive && (
              <p
                className="mt-1 text-xs text-muted-foreground"
                aria-live="polite"
                data-testid="active-filters-summary"
              >
                <span className="font-medium text-foreground">Escopo ativo:</span>{" "}
                {activeFiltersSummary}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {canViewHistory && (
              <Button asChild variant="outline" size="sm">
                <Link to="/notificacoes/historico" aria-label="Ver histórico global de notificações enviadas">
                  <History className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Histórico
                </Link>
              </Button>
            )}
            <Button
              variant={audit ? "secondary" : "ghost"}
              size="sm"
              onClick={() => {
                const next = !audit;
                setAudit(next);
                announce(next ? "Modo de auditoria ativado" : "Modo de auditoria desativado");
              }}
              aria-pressed={audit}
              aria-label="Alternar modo de auditoria de filtros"
            >
              <ScanSearch className="h-4 w-4 mr-2" aria-hidden="true" />
              Auditoria
            </Button>
            {hasFiltersActive && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCategory(DEFAULT_FILTERS.category);
                  setUnreadOnly(DEFAULT_FILTERS.unreadOnly);
                  setDateRange(DEFAULT_FILTERS.dateRange);
                  setCustomFrom(DEFAULT_FILTERS.customFrom);
                  setCustomTo(DEFAULT_FILTERS.customTo);
                  setQuery(DEFAULT_FILTERS.query);
                  setSort(DEFAULT_FILTERS.sort);
                  // Atualiza localStorage imediatamente para refletir o reset,
                  // sem aguardar o efeito de persistência rodar no próximo tick.
                  try {
                    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_FILTERS));
                  } catch {
                    // ignore
                  }
                  announce("Filtros limpos");
                }}
                aria-label="Limpar todos os filtros"
              >
                Limpar filtros
              </Button>
            )}
            {hasFiltersActive && visibleUnread.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkVisibleAsRead}
                aria-label={`Marcar ${visibleUnread.length} ${visibleUnread.length === 1 ? "notificação visível" : "notificações visíveis"} como lida(s)`}
              >
                <CheckCheck className="h-4 w-4 mr-2" />
                Marcar visíveis ({visibleUnread.length})
              </Button>
            )}
            {unreadCount > 0 && (
              <Button
                variant={hasFiltersActive ? "ghost" : "outline"}
                size="sm"
                onClick={async () => {
                  await markAllAsRead();
                  announce(
                    unreadCount === 1
                      ? "1 notificação marcada como lida"
                      : `${unreadCount} notificações marcadas como lidas`,
                  );
                }}
              >
                <CheckCheck className="h-4 w-4 mr-2" /> Marcar todas como lidas
              </Button>
            )}
          </div>
        </div>

        <Card className="p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por título ou mensagem..."
                className="pl-9"
                aria-label="Buscar notificações"
              />
            </div>
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              {/* Período + status agrupados para se manterem alinhados juntos
                  mesmo em larguras menores (sm/md). */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 shrink-0">
                  <NativeSelect
                    value={dateRange}
                    onValueChange={(v) => setDateRange(v as DateRange)}
                    aria-label="Filtrar por período"
                    triggerClassName="h-9 w-[180px]"
                    options={[
                      { value: "all", label: "Todo período" },
                      { value: "7d", label: "Últimos 7 dias" },
                      { value: "30d", label: "Últimos 30 dias" },
                      { value: "90d", label: "Últimos 90 dias" },
                      { value: "custom", label: "Personalizado" },
                    ]}
                  />
                  {loading ? (
                    <Skeleton className="h-5 w-8 rounded-full" aria-hidden="true" />
                  ) : (
                    <Badge
                      variant="secondary"
                      className="h-5 min-w-5 px-1.5 text-[10px] tabular-nums"
                      aria-label={
                        unreadOnly
                          ? `${rangeCount} ${rangeCount === 1 ? "notificação não lida" : "notificações não lidas"} no período`
                          : `${rangeCount} ${rangeCount === 1 ? "notificação" : "notificações"} no período`
                      }
                    >
                      {rangeCount}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    id="unread-only"
                    checked={unreadOnly}
                    onCheckedChange={setUnreadOnly}
                    aria-label="Apenas não lidas"
                    aria-describedby={unreadOnlyDescId}
                  />
                  <Label htmlFor="unread-only" className="text-sm cursor-pointer flex items-center">
                    Apenas não lidas
                    {unreadOnly && renderCountBadge(unreadCountInScope)}
                  </Label>
                  {unreadOnly && !loading && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
                          aria-label="Sobre a contagem"
                        >
                          <Info className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs text-xs">
                        A contagem considera os filtros atuais (busca, categoria e período).
                      </TooltipContent>
                    </Tooltip>
                  )}
                  <span id={unreadOnlyDescId} className="sr-only" aria-live="polite">
                    {unreadOnlyCountText}
                  </span>
                </div>
              </div>
              <NativeSelect
                value={sort}
                onValueChange={(v) => setSort(v as SortOrder)}
                aria-label="Ordenar notificações"
                triggerClassName="h-9 w-[160px]"
                options={[
                  { value: "newest", label: "Mais recentes" },
                  { value: "oldest", label: "Mais antigas" },
                ]}
              />
              {dateRange === "custom" && (
                <div className="flex items-center gap-2 flex-wrap">
                  <div
                    className="flex items-center gap-1 flex-wrap"
                    role="group"
                    aria-label="Atalhos de intervalo"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        const today = toLocalDateString(new Date());
                        setCustomFrom(today);
                        setCustomTo(today);
                        announce("Intervalo definido para hoje");
                      }}
                    >
                      Hoje
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        const end = new Date();
                        const start = new Date();
                        start.setDate(start.getDate() - 29); // inclui hoje = 30 dias
                        setCustomFrom(toLocalDateString(start));
                        setCustomTo(toLocalDateString(end));
                        announce("Intervalo definido para os últimos 30 dias");
                      }}
                    >
                      Últimos 30 dias
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        const now = new Date();
                        const start = new Date(now.getFullYear(), now.getMonth(), 1);
                        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                        setCustomFrom(toLocalDateString(start));
                        setCustomTo(toLocalDateString(end));
                        announce("Intervalo definido para este mês");
                      }}
                    >
                      Este mês
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        const now = new Date();
                        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                        const end = new Date(now.getFullYear(), now.getMonth(), 0);
                        setCustomFrom(toLocalDateString(start));
                        setCustomTo(toLocalDateString(end));
                        announce("Intervalo definido para o mês passado");
                      }}
                    >
                      Mês passado
                    </Button>
                  </div>
                  <DatePicker
                    value={parseLocalDate(customFrom) ?? undefined}
                    onChange={(d) => setCustomFrom(d ? toLocalDateString(d) : null)}
                    placeholder="De"
                    aria-label="Data inicial"
                    aria-invalid={isCustomRangeInvalid || undefined}
                    aria-describedby={isCustomRangeInvalid ? "custom-range-error" : undefined}
                    className="h-9 w-[170px]"
                  />
                  <span className="text-sm text-muted-foreground" aria-hidden="true">→</span>
                  <DatePicker
                    value={parseLocalDate(customTo) ?? undefined}
                    onChange={(d) => setCustomTo(d ? toLocalDateString(d) : null)}
                    placeholder="Até"
                    aria-label="Data final"
                    aria-invalid={isCustomRangeInvalid || undefined}
                    aria-describedby={isCustomRangeInvalid ? "custom-range-error" : undefined}
                    className="h-9 w-[170px]"
                  />
                  {(customFrom || customTo) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        setCustomFrom(null);
                        setCustomTo(null);
                        // Reseta o guard do anúncio de "intervalo inválido"
                        // para que, se o usuário voltar a configurar um par
                        // inválido depois, a mensagem seja anunciada novamente
                        // (e não fique "presa" pela transição anterior).
                        wasInvalidRef.current = false;
                        announce("Datas do intervalo personalizado limpas");
                      }}
                    >
                      Limpar
                    </Button>
                  )}
                  {(customFrom || customTo) && !isCustomRangeInvalid && (
                    <span
                      className="text-sm text-muted-foreground basis-full sm:basis-auto"
                      aria-live="polite"
                      data-testid="custom-range-summary"
                    >
                      {customFrom && customTo
                        ? `De ${formatLocalDateBR(customFrom)} até ${formatLocalDateBR(customTo)}`
                        : customFrom
                          ? `A partir de ${formatLocalDateBR(customFrom)}`
                          : `Até ${formatLocalDateBR(customTo)}`}
                    </span>
                  )}
                  {isCustomRangeInvalid && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        const prevFrom = customFrom;
                        const prevTo = customTo;
                        setCustomFrom(prevTo);
                        setCustomTo(prevFrom);
                        announce("Datas invertidas: De e Até foram trocados");
                      }}
                      aria-label="Inverter datas: trocar De e Até"
                      data-testid="custom-range-swap"
                    >
                      Inverter datas
                    </Button>
                  )}
                  {isCustomRangeInvalid && (
                    <p
                      id="custom-range-error"
                      role="alert"
                      data-testid="custom-range-error"
                      className="text-sm font-medium text-destructive basis-full sm:basis-auto"
                    >
                      Intervalo inválido: a data inicial ({formatLocalDateBR(customFrom)}) é posterior à final ({formatLocalDateBR(customTo)}). Ajuste para aplicar o filtro ou use “Inverter datas”.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <Tabs value={category} onValueChange={(v) => setCategory(v as Category)}>
            <TabsList>
              <TabsTrigger value="all" aria-label={`Todas as categorias — ${categoryCounts.all} notificações`}>
                Todas {renderCountBadge(categoryCounts.all)}
              </TabsTrigger>
              <TabsTrigger value="feedback" aria-label={`Feedback — ${categoryCounts.feedback} notificações`}>
                Feedback {renderCountBadge(categoryCounts.feedback)}
              </TabsTrigger>
              <TabsTrigger value="oneonone" aria-label={`1:1 — ${categoryCounts.oneonone} notificações`}>
                1:1 {renderCountBadge(categoryCounts.oneonone)}
              </TabsTrigger>
              <TabsTrigger value="evaluation" aria-label={`Avaliação — ${categoryCounts.evaluation} notificações`}>
                Avaliação {renderCountBadge(categoryCounts.evaluation)}
              </TabsTrigger>
              <TabsTrigger value="other" aria-label={`Outras — ${categoryCounts.other} notificações`}>
                Outras {renderCountBadge(categoryCounts.other)}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {audit && (
            <div
              className="rounded-md border border-dashed border-border bg-muted/40 p-3 text-xs"
              role="region"
              aria-label="Modo de auditoria — critérios ativos"
              data-testid="audit-panel"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  Critérios ativos
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {filtered.length} de {notifications.length} {notifications.length === 1 ? "item" : "itens"}
                  {" · "}
                  {rangeCount} no período
                  {" · "}
                  {unreadCountInScope} não lidas no escopo
                </span>
              </div>
              <ul className="flex flex-wrap gap-1.5" aria-label="Lista de critérios">
                <li>
                  <Badge variant="outline" className="font-normal">
                    <span className="text-muted-foreground mr-1">busca:</span>
                    <span className="text-foreground">{normalizedQuery ? `"${query.trim()}"` : "—"}</span>
                  </Badge>
                </li>
                <li>
                  <Badge variant="outline" className="font-normal">
                    <span className="text-muted-foreground mr-1">categoria:</span>
                    <span className="text-foreground">
                      {category === "all"
                        ? "todas"
                        : category === "oneonone"
                          ? "1:1"
                          : category}
                    </span>
                  </Badge>
                </li>
                <li>
                  <Badge variant="outline" className="font-normal">
                    <span className="text-muted-foreground mr-1">apenas não lidas:</span>
                    <span className="text-foreground">{unreadOnly ? "sim" : "não"}</span>
                  </Badge>
                </li>
                <li>
                  <Badge variant="outline" className="font-normal">
                    <span className="text-muted-foreground mr-1">intervalo:</span>
                    <span className="text-foreground">
                      {dateRange === "all"
                        ? "todo período"
                        : dateRange === "custom"
                          ? `${customFrom ?? "—"} → ${customTo ?? "—"}`
                          : dateRange === "7d"
                            ? "últimos 7 dias"
                            : dateRange === "30d"
                              ? "últimos 30 dias"
                              : "últimos 90 dias"}
                    </span>
                  </Badge>
                </li>
                <li>
                  <Badge variant="outline" className="font-normal">
                    <span className="text-muted-foreground mr-1">ordenação:</span>
                    <span className="text-foreground">
                      {sort === "newest" ? "mais recentes" : "mais antigas"}
                    </span>
                  </Badge>
                </li>
              </ul>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            unreadOnly && notifications.length > 0 ? (
              <EmptyState
                icon={MailOpen}
                title="Nenhuma notificação não lida"
                description="Você está em dia com as não lidas no escopo atual. Limpe o filtro para ver todas."
                cta="Limpar filtro 'Apenas não lidas'"
                onAction={() => {
                  setUnreadOnly(false);
                  announce("Filtro 'Apenas não lidas' removido");
                }}
              />
            ) : (
              <EmptyState
                icon={Bell}
                title={notifications.length === 0 ? "Tudo em dia ✨" : "Nenhuma notificação encontrada"}
                description={
                  notifications.length === 0
                    ? "Você verá aqui novos feedbacks, avaliações e atualizações."
                    : "Tente ajustar os filtros ou a busca."
                }
              />
            )
          ) : (
            <ul className="divide-y">
              {filtered.map((n) => {
                const Icon = iconForType(n.type);
                return (
                  <li key={n.id} className="group flex items-stretch">
                    <button
                      onClick={() => handleClick(n)}
                      className={cn(
                        "min-w-0 flex-1 text-left px-4 py-4 flex gap-3 hover:bg-muted/60 transition-colors",
                        !n.read && "bg-primary/5",
                      )}
                    >
                      <div
                        className={cn(
                          "h-10 w-10 rounded-full flex items-center justify-center shrink-0",
                          !n.read ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-tight">{n.title}</p>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant="outline" className="text-[10px] capitalize">
                              {categoryOf(n.type) === "oneonone" ? "1:1" : categoryOf(n.type)}
                            </Badge>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Não lida" />}
                          </div>
                        </div>
                        {n.message && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{n.message}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ptBR })}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => handleToggleRead(event, n)}
                      className="flex w-14 shrink-0 items-start justify-center px-3 py-4 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus:bg-muted/60 focus:text-foreground"
                      aria-label={n.read ? "Marcar como não lida" : "Marcar como lida"}
                    >
                      {n.read ? <Mail className="h-4 w-4" aria-hidden="true" /> : <MailOpen className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </AppLayout>
  );
}
