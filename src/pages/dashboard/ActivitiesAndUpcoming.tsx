import { Activity, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState as SharedEmptyState } from "@/components/ui/empty-state";
import { ActivityList } from "@/components/dashboard/ActivityList";
import type { RecentActivity, UpcomingItem } from "@/hooks/useDashboard";
import { UPCOMING_ICONS } from "./constants";

/**
 * Última linha do Dashboard: histórico de atividades e próximas ações.
 * Renderiza skeletons durante `loading`, empty state quando não há próximos,
 * e cartões navegáveis para cada item da agenda.
 */
export function ActivitiesAndUpcoming({
  loading,
  activities,
  upcoming,
}: {
  loading: boolean;
  activities: RecentActivity[];
  upcoming: UpcomingItem[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-5 w-5 text-primary" />
            Atividades recentes
          </CardTitle>
          <CardDescription>O que aconteceu por aqui</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ActivityList loading={loading} activities={activities} />
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpen className="h-5 w-5 text-primary" />
            Próximas ações
          </CardTitle>
          <CardDescription>O que precisa da sua atenção</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <UpcomingSkeleton />
          ) : upcoming.length === 0 ? (
            <SharedEmptyState
              icon={BookOpen}
              title="Tudo em dia!"
              illustration="book"
              className="py-10"
            />
          ) : (
            upcoming.map((u) => {
              const Icon = UPCOMING_ICONS[u.kind];
              return (
                <Link
                  key={u.id}
                  to={u.link}
                  aria-label={`${u.title}. ${u.description}`}
                  className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/40 hover:border-primary/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="p-2 rounded-md bg-warning-light shrink-0">
                    <Icon className="h-4 w-4 text-warning" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{u.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.description}</p>
                  </div>
                  {u.at && (
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(u.at), "dd/MM HH:mm", { locale: ptBR })}
                    </span>
                  )}
                </Link>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function UpcomingSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
          <Skeleton className="h-8 w-8 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
