import { Link } from "react-router-dom";
import { Bell, GraduationCap, Mail, MailOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { extractTrainingId } from "./helpers";
import type { HistoryRow, ProfileLite } from "./types";

type TrainingLite = { id: string; title: string };

type Props = {
  loading: boolean;
  rows: HistoryRow[];
  filtered: HistoryRow[];
  profiles: Map<string, ProfileLite>;
  trainings: TrainingLite[];
};

export function HistoricoList({ loading, rows, filtered, profiles, trainings }: Props) {
  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {loading
            ? "Carregando..."
            : `${filtered.length} de ${rows.length} notificaç${rows.length === 1 ? "ão" : "ões"}`}
        </CardTitle>
        <CardDescription>Limitado às 500 notificações mais recentes.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Nenhuma notificação"
            description={
              rows.length === 0
                ? "Ainda não há notificações registradas."
                : "Nenhum resultado para os filtros selecionados."
            }
          />
        ) : (
          <ul className="divide-y">
            {filtered.map((r) => {
              const profile = profiles.get(r.user_id);
              const tid = extractTrainingId(r.link);
              const training = tid ? trainings.find((t) => t.id === tid) : undefined;
              return (
                <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {r.read ? (
                        <MailOpen className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Lida" />
                      ) : (
                        <Mail className="h-4 w-4 shrink-0 text-primary" aria-label="Não lida" />
                      )}
                      <span className="font-medium">{r.title}</span>
                      <Badge variant="outline" className="text-overline">{r.type}</Badge>
                      {training && (
                        <Badge variant="secondary" className="gap-1 text-overline">
                          <GraduationCap className="h-3 w-3" />
                          {training.title}
                        </Badge>
                      )}
                    </div>
                    {r.message && (
                      <p className="mt-1 text-sm text-muted-foreground">{r.message}</p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      Para{" "}
                      <span className="font-medium text-foreground">
                        {profile?.full_name ?? "—"}
                      </span>
                      {profile?.email && <span> · {profile.email}</span>}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-1 sm:items-end">
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: ptBR })}
                    </span>
                    {r.link && (
                      <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs">
                        <Link to={r.link}>Abrir destino</Link>
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
