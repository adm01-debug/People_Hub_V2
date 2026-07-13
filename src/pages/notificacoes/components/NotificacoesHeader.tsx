import { Link } from "react-router-dom";
import { CheckCheck, History, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  loading: boolean;
  unreadCount: number;
  hasFiltersActive: boolean;
  activeFiltersSummary: string;
  visibleUnreadCount: number;
  audit: boolean;
  canViewHistory: boolean;
  onToggleAudit: () => void;
  onResetFilters: () => void;
  onMarkVisibleAsRead: () => void;
  onMarkAllAsRead: () => void;
}

export function NotificacoesHeader({
  loading,
  unreadCount,
  hasFiltersActive,
  activeFiltersSummary,
  visibleUnreadCount,
  audit,
  canViewHistory,
  onToggleAudit,
  onResetFilters,
  onMarkVisibleAsRead,
  onMarkAllAsRead,
}: Props) {
  return (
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
            <Link
              to="/notificacoes/historico"
              aria-label="Ver histórico global de notificações enviadas"
            >
              <History className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Histórico
            </Link>
          </Button>
        )}
        <Button
          variant={audit ? "secondary" : "ghost"}
          size="sm"
          onClick={onToggleAudit}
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
            onClick={onResetFilters}
            aria-label="Limpar todos os filtros"
          >
            Limpar filtros
          </Button>
        )}
        {hasFiltersActive && visibleUnreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={onMarkVisibleAsRead}
            aria-label={`Marcar ${visibleUnreadCount} ${visibleUnreadCount === 1 ? "notificação visível" : "notificações visíveis"} como lida(s)`}
          >
            <CheckCheck className="h-4 w-4 mr-2" />
            Marcar visíveis ({visibleUnreadCount})
          </Button>
        )}
        {unreadCount > 0 && (
          <Button variant={hasFiltersActive ? "ghost" : "outline"} size="sm" onClick={onMarkAllAsRead}>
            <CheckCheck className="h-4 w-4 mr-2" /> Marcar todas como lidas
          </Button>
        )}
      </div>
    </div>
  );
}
