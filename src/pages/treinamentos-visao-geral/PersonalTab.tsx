import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, GraduationCap, Play } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { formatLocalDateBR } from "@/lib/dates";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import { bucketMeta, type AlertBucket } from "./types";

type Item = { training: TrainingWithEnrollment; bucket: AlertBucket | null };

export function PersonalTab({
  loading,
  myItems,
  myAlerts,
}: {
  loading: boolean;
  myItems: Item[];
  myAlerts: Item[];
}) {
  return (
    <div className="mt-4 space-y-4">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            Meus alertas de prazo
          </CardTitle>
          <CardDescription>
            Cursos em andamento com prazo vencido, vencendo hoje ou nos próximos 7 dias.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : myAlerts.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Tudo em dia"
              description="Você não tem cursos com prazo crítico. 🎉"
            />
          ) : (
            <ul className="divide-y">
              {myAlerts.map(({ training: t, bucket }) => (
                <li
                  key={t.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <Link to={`/treinamentos?id=${t.id}`} className="font-medium hover:underline">
                      {t.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Prazo: {formatLocalDateBR(t.due_date)} · Progresso:{" "}
                      {t.enrollment?.progress ?? 0}%
                    </p>
                    <Progress value={t.enrollment?.progress ?? 0} className="mt-1.5 h-1" />
                  </div>
                  {bucket && (
                    <Badge variant={bucketMeta[bucket].variant}>{bucketMeta[bucket].label}</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Play className="h-4 w-4 text-primary" />
            Cursos em andamento
          </CardTitle>
          <CardDescription>Continue de onde parou.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : myItems.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Nenhum curso em andamento"
              description="Acesse o catálogo para se matricular em um curso."
            />
          ) : (
            <ul className="divide-y">
              {myItems.map(({ training: t }) => (
                <li key={t.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1">
                    <Link to={`/treinamentos?id=${t.id}`} className="font-medium hover:underline">
                      {t.title}
                    </Link>
                    <Progress value={t.enrollment?.progress ?? 0} className="mt-1.5 h-1" />
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {t.enrollment?.progress ?? 0}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
