import { type MouseEvent } from "react";
import { Bell, Mail, MailOpen } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/hooks/useNotifications";
import { categoryOf, iconForType } from "../helpers";

interface Props {
  loading: boolean;
  filtered: AppNotification[];
  totalCount: number;
  unreadOnly: boolean;
  onDisableUnreadOnly: () => void;
  onItemClick: (n: AppNotification) => void;
  onToggleRead: (event: MouseEvent<HTMLButtonElement>, n: AppNotification) => void;
}

export function NotificationsList({
  loading,
  filtered,
  totalCount,
  unreadOnly,
  onDisableUnreadOnly,
  onItemClick,
  onToggleRead,
}: Props) {
  if (loading) {
    return (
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
    );
  }

  if (filtered.length === 0) {
    if (unreadOnly && totalCount > 0) {
      return (
        <EmptyState
          icon={MailOpen}
          title="Nenhuma notificação não lida"
          description="Você está em dia com as não lidas no escopo atual. Limpe o filtro para ver todas."
          cta="Limpar filtro 'Apenas não lidas'"
          onAction={onDisableUnreadOnly}
        />
      );
    }
    return (
      <EmptyState
        icon={Bell}
        title={totalCount === 0 ? "Tudo em dia ✨" : "Nenhuma notificação encontrada"}
        description={
          totalCount === 0
            ? "Você verá aqui novos feedbacks, avaliações e atualizações."
            : "Tente ajustar os filtros ou a busca."
        }
      />
    );
  }

  return (
    <ul className="divide-y">
      {filtered.map((n) => (
        <NotificationItem key={n.id} n={n} onItemClick={onItemClick} onToggleRead={onToggleRead} />
      ))}
    </ul>
  );
}

function NotificationItem({
  n,
  onItemClick,
  onToggleRead,
}: {
  n: AppNotification;
  onItemClick: (n: AppNotification) => void;
  onToggleRead: (event: MouseEvent<HTMLButtonElement>, n: AppNotification) => void;
}) {
  const Icon = iconForType(n.type);
  const cat = categoryOf(n.type);
  return (
    <li className="group flex items-stretch">
      <button
        onClick={() => onItemClick(n)}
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
              <Badge variant="outline" className="text-overline capitalize">
                {cat === "oneonone" ? "1:1" : cat}
              </Badge>
              {!n.read && (
                <span className="h-2 w-2 rounded-full bg-primary" aria-label="Não lida" />
              )}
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
        onClick={(event) => onToggleRead(event, n)}
        className="flex w-14 shrink-0 items-start justify-center px-3 py-4 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus:bg-muted/60 focus:text-foreground"
        aria-label={n.read ? "Marcar como não lida" : "Marcar como lida"}
      >
        {n.read ? (
          <Mail className="h-4 w-4" aria-hidden="true" />
        ) : (
          <MailOpen className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </li>
  );
}
