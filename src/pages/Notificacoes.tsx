import { type MouseEvent, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card } from "@/components/ui/card";
import { useNotifications, type AppNotification } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useAnnounce } from "@/hooks/useAnnounce";
import { matchesDateRange } from "@/pages/notificacoes/filters";
import { categoryOf, matchesQuery } from "@/pages/notificacoes/helpers";
import { useNotificacoesFilters } from "@/pages/notificacoes/useNotificacoesFilters";
import { NotificacoesHeader } from "@/pages/notificacoes/components/NotificacoesHeader";
import { NotificacoesFiltersBar } from "@/pages/notificacoes/components/NotificacoesFiltersBar";
import { CategoryTabs } from "@/pages/notificacoes/components/CategoryTabs";
import { AuditPanel } from "@/pages/notificacoes/components/AuditPanel";
import { NotificationsList } from "@/pages/notificacoes/components/NotificationsList";
import type { Category } from "@/pages/notificacoes/types";

/**
 * Página de Notificações — orquestrador enxuto.
 *
 * Estado + persistência: `useNotificacoesFilters`.
 * Camada pura: `@/pages/notificacoes/{filters,helpers,persistence,types}`.
 * UI: `@/pages/notificacoes/components/*`.
 */
export default function Notificacoes() {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const { hasRole } = useAuth();
  const canViewHistory = hasRole("admin") || hasRole("gestor");
  const { notifications, unreadCount, loading, markAsRead, markAsUnread, markAllAsRead } =
    useNotifications({ limit: 200 });

  const f = useNotificacoesFilters();

  // Anuncia o erro de intervalo inválido uma única vez por transição válido → inválido
  useEffect(() => {
    if (f.isCustomRangeInvalid && !f.wasInvalidRef.current) {
      announce("Intervalo de datas inválido: a data inicial é posterior à final");
    }
    f.wasInvalidRef.current = f.isCustomRangeInvalid;
  }, [f.isCustomRangeInvalid, f.wasInvalidRef, announce]);

  // Contagens por categoria: aplicam unreadOnly + busca + período, ignoram categoria
  const categoryCounts = useMemo<Record<Category, number>>(() => {
    const base = notifications.filter((n) => {
      if (f.unreadOnly && n.read) return false;
      if (!matchesDateRange(n, f.dateRange, f.effectiveFrom, f.effectiveTo)) return false;
      return matchesQuery(n, f.normalizedQuery);
    });
    return {
      all: base.length,
      feedback: base.filter((n) => categoryOf(n.type) === "feedback").length,
      oneonone: base.filter((n) => categoryOf(n.type) === "oneonone").length,
      evaluation: base.filter((n) => categoryOf(n.type) === "evaluation").length,
      other: base.filter((n) => categoryOf(n.type) === "other").length,
    };
  }, [notifications, f.unreadOnly, f.normalizedQuery, f.dateRange, f.effectiveFrom, f.effectiveTo]);

  const rangeCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          (!f.unreadOnly || !n.read) &&
          matchesDateRange(n, f.dateRange, f.effectiveFrom, f.effectiveTo) &&
          matchesQuery(n, f.normalizedQuery),
      ).length,
    [notifications, f.unreadOnly, f.dateRange, f.effectiveFrom, f.effectiveTo, f.normalizedQuery],
  );

  const unreadCountInScope = useMemo(
    () =>
      notifications.filter(
        (n) =>
          !n.read &&
          (f.category === "all" || categoryOf(n.type) === f.category) &&
          matchesDateRange(n, f.dateRange, f.effectiveFrom, f.effectiveTo) &&
          matchesQuery(n, f.normalizedQuery),
      ).length,
    [notifications, f.category, f.normalizedQuery, f.dateRange, f.effectiveFrom, f.effectiveTo],
  );

  const filtered = useMemo(() => {
    const list = notifications.filter((n) => {
      if (f.category !== "all" && categoryOf(n.type) !== f.category) return false;
      if (f.unreadOnly && n.read) return false;
      if (!matchesDateRange(n, f.dateRange, f.effectiveFrom, f.effectiveTo)) return false;
      if (!matchesQuery(n, f.normalizedQuery)) return false;
      return true;
    });
    return f.sort === "oldest" ? [...list].reverse() : list;
  }, [
    notifications,
    f.category,
    f.unreadOnly,
    f.normalizedQuery,
    f.dateRange,
    f.effectiveFrom,
    f.effectiveTo,
    f.sort,
  ]);

  const visibleUnread = useMemo(() => filtered.filter((n) => !n.read), [filtered]);

  const activeFiltersSummary = useMemo(() => {
    const parts: string[] = [];
    if (f.unreadOnly) parts.push("Não lidas");
    if (f.category !== "all") {
      parts.push(
        f.category === "feedback"
          ? "Feedback"
          : f.category === "oneonone"
            ? "1:1"
            : f.category === "evaluation"
              ? "Avaliação"
              : "Outras",
      );
    }
    if (f.dateRange !== "all") {
      parts.push(
        f.dateRange === "7d"
          ? "últimos 7 dias"
          : f.dateRange === "30d"
            ? "últimos 30 dias"
            : f.dateRange === "90d"
              ? "últimos 90 dias"
              : `${f.customFrom ?? "—"} → ${f.customTo ?? "—"}`,
      );
    }
    if (f.normalizedQuery.length > 0) parts.push(`busca: "${f.query.trim()}"`);
    return parts.join(" + ");
  }, [f.unreadOnly, f.category, f.dateRange, f.customFrom, f.customTo, f.normalizedQuery, f.query]);

  const handleItemClick = async (n: AppNotification) => {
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

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    announce(
      unreadCount === 1
        ? "1 notificação marcada como lida"
        : `${unreadCount} notificações marcadas como lidas`,
    );
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <NotificacoesHeader
          loading={loading}
          unreadCount={unreadCount}
          hasFiltersActive={f.hasFiltersActive}
          activeFiltersSummary={activeFiltersSummary}
          visibleUnreadCount={visibleUnread.length}
          audit={f.audit}
          canViewHistory={canViewHistory}
          onToggleAudit={() => {
            const next = !f.audit;
            f.setAudit(next);
            announce(next ? "Modo de auditoria ativado" : "Modo de auditoria desativado");
          }}
          onResetFilters={() => {
            f.resetAll();
            announce("Filtros limpos");
          }}
          onMarkVisibleAsRead={handleMarkVisibleAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
        />

        <Card className="p-4 space-y-4">
          <NotificacoesFiltersBar
            query={f.query}
            setQuery={f.setQuery}
            dateRange={f.dateRange}
            setDateRange={f.setDateRange}
            sort={f.sort}
            setSort={f.setSort}
            unreadOnly={f.unreadOnly}
            setUnreadOnly={f.setUnreadOnly}
            customFrom={f.customFrom}
            customTo={f.customTo}
            setCustomFrom={f.setCustomFrom}
            setCustomTo={f.setCustomTo}
            isCustomRangeInvalid={f.isCustomRangeInvalid}
            wasInvalidRef={f.wasInvalidRef}
            loading={loading}
            rangeCount={rangeCount}
            unreadCountInScope={unreadCountInScope}
            announce={announce}
          />

          <CategoryTabs
            category={f.category}
            setCategory={f.setCategory}
            categoryCounts={categoryCounts}
            loading={loading}
          />

          {f.audit && (
            <AuditPanel
              filteredCount={filtered.length}
              totalCount={notifications.length}
              rangeCount={rangeCount}
              unreadCountInScope={unreadCountInScope}
              normalizedQuery={f.normalizedQuery}
              query={f.query}
              category={f.category}
              unreadOnly={f.unreadOnly}
              dateRange={f.dateRange}
              customFrom={f.customFrom}
              customTo={f.customTo}
              sort={f.sort}
            />
          )}
        </Card>

        <Card className="overflow-hidden">
          <NotificationsList
            loading={loading}
            filtered={filtered}
            totalCount={notifications.length}
            unreadOnly={f.unreadOnly}
            onDisableUnreadOnly={() => {
              f.setUnreadOnly(false);
              announce("Filtro 'Apenas não lidas' removido");
            }}
            onItemClick={handleItemClick}
            onToggleRead={handleToggleRead}
          />
        </Card>
      </div>
    </AppLayout>
  );
}
