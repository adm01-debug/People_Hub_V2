import { forwardRef, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, MessageSquare, Calendar, ClipboardCheck, GraduationCap, Target, CheckCheck, Mail, MailOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useNotifications, type AppNotification } from "@/hooks/useNotifications";
import { useAnnounce } from "@/hooks/useAnnounce";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { HEADER_TOOLTIPS } from "@/components/layout/header-tooltips";

const iconForType = (type: string) => {
  switch (type) {
    case "feedback":
      return MessageSquare;
    case "one_on_one":
      return Calendar;
    case "evaluation":
      return ClipboardCheck;
    case "training":
      return GraduationCap;
    case "objective":
      return Target;
    default:
      return Bell;
  }
};

const BellTrigger = forwardRef<HTMLButtonElement, { unreadCount: number } & React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ unreadCount, ...props }, ref) => {
    const copy = HEADER_TOOLTIPS.notifications(unreadCount);
    return (
      <Button
        ref={ref}
        variant="ghost"
        size="icon"
        className="relative"
        aria-label={copy.ariaLabel}
        {...props}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <Badge
            className="absolute -top-1 -right-1 h-5 min-w-5 px-1 flex items-center justify-center text-overline bg-destructive"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        )}
      </Button>
    );
  },
);
BellTrigger.displayName = "BellTrigger";

export function NotificationsBell() {
  const navigate = useNavigate();
  const announce = useAnnounce();
  const { notifications, unreadCount, markAsRead, markAsUnread, markAllAsRead } = useNotifications();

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

  const bellCopy = HEADER_TOOLTIPS.notifications(unreadCount);

  return (
    <Popover>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <BellTrigger unreadCount={unreadCount} />
          </PopoverTrigger>
        </TooltipTrigger>
        {/* aria-hidden: tooltip é decorativo; SR já lê o aria-label do botão. */}
        <TooltipContent side="bottom" aria-hidden="true">
          <p className="font-medium">{bellCopy.title}</p>
          <p className="text-xs text-muted-foreground">{bellCopy.description}</p>
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h4 className="font-semibold text-sm">Notificações</h4>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} não lida(s)` : "Tudo em dia"}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => markAllAsRead()} className="text-xs h-8">
              <CheckCheck className="h-3.5 w-3.5 mr-1" /> Marcar todas
            </Button>
          )}
        </div>
        <Separator />
        <ScrollArea className="h-[400px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="h-16 w-16 rounded-full bg-primary/5 flex items-center justify-center mb-4 animate-pulse">
                <Bell className="h-8 w-8 text-primary/40" />
              </div>
              <p className="text-sm font-semibold text-foreground">Tudo em dia ✨</p>
              <p className="text-xs text-muted-foreground mt-2 max-w-[200px] leading-relaxed">
                Você receberá notificações sobre novos feedbacks, metas e eventos aqui.
              </p>
            </div>
          ) : (
            <div className="py-1">
              {notifications.map((n) => {
                const Icon = iconForType(n.type);
                return (
                  <div
                    key={n.id}
                    className={cn(
                      "group flex w-full items-stretch hover:bg-muted/60 transition-colors",
                      !n.read && "bg-primary/5",
                    )}
                  >
                    <button
                      onClick={() => handleClick(n)}
                      className="flex min-w-0 flex-1 gap-3 px-4 py-3 text-left"
                    >
                      <div
                        className={cn(
                          "h-9 w-9 rounded-full flex items-center justify-center shrink-0",
                          !n.read ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-tight">{n.title}</p>
                          {!n.read && <span className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />}
                        </div>
                        {n.message && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                        )}
                        <p className="text-overline text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ptBR })}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => handleToggleRead(event, n)}
                      className="flex w-11 shrink-0 items-start justify-center px-2 py-3 text-muted-foreground transition-opacity hover:text-foreground focus:text-foreground md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
                      aria-label={n.read ? "Marcar como não lida" : "Marcar como lida"}
                    >
                      {n.read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
        <Separator />
        <div className="p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-center text-xs"
            onClick={() => navigate("/notificacoes")}
          >
            Ver todas
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
